package com.travvy.agency;

import com.travvy.agency.AgencyDto.*;
import com.travvy.notify.Notifier;
import com.travvy.web.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Messages between a traveller and an agency. Only the two of them can read a conversation. */
@Service
public class ChatService {
    /** New agencies one person can write to in a day; keeps spam out without getting in a planner's way. */
    static final int NEW_CHATS_PER_DAY = 20;

    private final JdbcTemplate jdbc;
    private final AgencyService agencies;
    private final Notifier notifier;

    public ChatService(JdbcTemplate jdbc, AgencyService agencies, Notifier notifier) {
        this.jdbc = jdbc;
        this.agencies = agencies;
        this.notifier = notifier;
    }

    private record Pair(long userId, long agencyId) {
        long other(long me) { return me == userId ? agencyId : userId; }
    }

    private Pair pair(long chat, long me) {
        return jdbc.query("SELECT user_id, agency_id FROM chats WHERE id = ? AND ? IN (user_id, agency_id)",
                (rs, i) -> new Pair(rs.getLong(1), rs.getLong(2)), chat, me).stream().findFirst().orElseThrow(ApiException::notFound);
    }

    /** Writes to an agency; one conversation per traveller and agency. Returns its id. */
    @Transactional
    public long write(long me, long agency, NewMessage m) {
        agencies.name(agency);
        if (me == agency) throw ApiException.bad("This is your own agency.");
        Long id = jdbc.queryForList("SELECT id FROM chats WHERE user_id = ? AND agency_id = ?", Long.class, me, agency).stream().findFirst().orElse(null);
        if (id == null) {
            Integer today = jdbc.queryForObject("SELECT COUNT(*) FROM chats WHERE user_id = ? AND created_at > now() - interval '1 day'", Integer.class, me);
            if (today != null && today >= NEW_CHATS_PER_DAY)
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "You've written to many agencies today. Please wait for their replies first.");
            // two taps at once end up in the same conversation
            id = jdbc.queryForObject("INSERT INTO chats (user_id, agency_id) VALUES (?, ?) ON CONFLICT (user_id, agency_id) DO UPDATE SET last_at = now() RETURNING id", Long.class, me, agency);
        }
        send(id, me, m);
        return id;
    }

    @Transactional
    public void send(long chat, long me, NewMessage m) {
        Pair p = pair(chat, me);
        if (m.packageId() != null && jdbc.queryForObject("SELECT COUNT(*) FROM tour_packages WHERE id = ? AND agency_id = ?", Integer.class, m.packageId(), p.agencyId()) == 0)
            throw ApiException.bad("That trip belongs to another agency.");
        // one email per batch of unread messages, not one per line
        boolean first = jdbc.queryForObject("SELECT COUNT(*) FROM chat_messages WHERE chat_id = ? AND sender_id = ? AND read_at IS NULL", Integer.class, chat, me) == 0;
        jdbc.update("INSERT INTO chat_messages (chat_id, sender_id, package_id, body) VALUES (?, ?, ?, ?)", chat, me, m.packageId(), m.message().trim());
        jdbc.update("UPDATE chats SET last_at = now() WHERE id = ?", chat);
        if (first) notifier.newMessage(chat, jdbc.queryForObject("SELECT email FROM users WHERE id = ?", String.class, p.other(me)), nameOf(p.other(me)), nameOf(me));
    }

    private String nameOf(long user) { return jdbc.queryForObject("SELECT COALESCE(company_name, full_name) FROM users WHERE id = ?", String.class, user); }

    @Transactional(readOnly = true)
    public List<ChatCard> mine(long me) {
        return jdbc.query("""
                SELECT c.id, COALESCE(o.company_name, o.full_name) AS name, CASE WHEN c.user_id = ? THEN c.agency_id END AS agency,
                       l.body, l.sender_id, l.created_at,
                       (SELECT COUNT(*) FROM chat_messages m WHERE m.chat_id = c.id AND m.sender_id <> ? AND m.read_at IS NULL) AS unread
                FROM chats c
                JOIN users o ON o.id = CASE WHEN c.user_id = ? THEN c.agency_id ELSE c.user_id END
                JOIN LATERAL (SELECT body, sender_id, created_at FROM chat_messages WHERE chat_id = c.id ORDER BY id DESC LIMIT 1) l ON TRUE
                WHERE ? IN (c.user_id, c.agency_id) ORDER BY c.last_at DESC LIMIT 200""",
                (rs, i) -> new ChatCard(rs.getLong("id"), rs.getString("name"), rs.getObject("agency", Long.class), rs.getString("body"),
                        rs.getLong("sender_id") == me, rs.getTimestamp("created_at").toInstant(), rs.getInt("unread")), me, me, me, me);
    }

    /** The latest 200 lines, oldest first. Opening a conversation marks what the other person wrote as read. */
    @Transactional
    public Chat open(long chat, long me) {
        Pair p = pair(chat, me);
        jdbc.update("UPDATE chat_messages SET read_at = now() WHERE chat_id = ? AND sender_id <> ? AND read_at IS NULL", chat, me);
        List<ChatLine> lines = jdbc.query("""
                SELECT * FROM (SELECT m.id, m.sender_id, m.body, m.package_id, p.name, m.created_at FROM chat_messages m
                    LEFT JOIN tour_packages p ON p.id = m.package_id WHERE m.chat_id = ? ORDER BY m.id DESC LIMIT 200) x ORDER BY id""",
                (rs, i) -> new ChatLine(rs.getLong("id"), rs.getLong("sender_id") == me, rs.getString("body"), rs.getObject("package_id", Long.class),
                        rs.getString("name"), rs.getTimestamp("created_at").toInstant()), chat);
        return new Chat(chat, nameOf(p.other(me)), me == p.userId() ? p.agencyId() : null, lines);
    }

    @Transactional(readOnly = true)
    public int unread(long me) {
        return jdbc.queryForObject("""
                SELECT COUNT(*) FROM chat_messages m JOIN chats c ON c.id = m.chat_id
                WHERE ? IN (c.user_id, c.agency_id) AND m.sender_id <> ? AND m.read_at IS NULL""", Integer.class, me, me);
    }
}
