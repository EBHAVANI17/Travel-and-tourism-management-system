package com.travvy.payout;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.travvy.booking.BookingKind;
import com.travvy.domain.User;
import com.travvy.notify.Notifier;
import com.travvy.payment.PaymentService;
import com.travvy.payout.PayoutDto.*;
import com.travvy.repo.UserRepository;
import com.travvy.security.AuthUser;
import com.travvy.web.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Pays partners what travellers paid online, less Travvy's fee. Money is due once the partner has marked the booking
 * completed and the trip, stay or rental ended some days ago. An admin groups what is due into one payout per partner,
 * sends it from the company's bank, and records the bank's reference here. Travvy never moves the money by itself.
 */
@Service
public class PayoutService {
    private static final Logger log = LoggerFactory.getLogger(PayoutService.class);
    private static final TypeReference<LinkedHashMap<String, String>> DETAILS = new TypeReference<>() {};

    /** Every paid booking with its partner and where its money stands. Demo payments count only while the demo checkout is on. */
    private static final String LINES = """
            WITH e AS (
              SELECT p.id, p.booking_kind, p.booking_id, p.amount_paise, p.payout_hold, p.paid_at,
                     COALESCE(i.commission_paise, round(p.amount_paise * p.commission_bp / 10000.0)::bigint) AS commission,
                     COALESCE(tp.agency_id, rs.owner_id, h.owner_id) AS partner_id,
                     COALESCE(b.status, vb.status, sb.status) AS booking_status,
                     COALESCE(tp.name, v.model || ', ' || rs.name, r.name || ', ' || h.name) AS item,
                     COALESCE((b.travel_date + tp.duration_days)::timestamp AT TIME ZONE 'Asia/Kolkata', vb.end_at,
                              (sb.check_out + h.check_out) AT TIME ZONE COALESCE(h.time_zone, 'Asia/Kolkata')) AS ends_at,
                     o.id AS payout_id, o.status AS payout_status
              FROM payments p
              LEFT JOIN bookings b ON p.booking_kind = 'PACKAGE' AND b.id = p.booking_id
              LEFT JOIN tour_packages tp ON tp.id = b.package_id
              LEFT JOIN vehicle_bookings vb ON p.booking_kind = 'RENTAL' AND vb.id = p.booking_id
              LEFT JOIN vehicles v ON v.id = vb.vehicle_id
              LEFT JOIN rental_shops rs ON rs.id = v.shop_id
              LEFT JOIN stay_bookings sb ON p.booking_kind = 'STAY' AND sb.id = p.booking_id
              LEFT JOIN rooms r ON r.id = sb.room_id
              LEFT JOIN hotels h ON h.id = r.hotel_id
              LEFT JOIN payout_items i ON i.payment_id = p.id AND NOT i.released
              LEFT JOIN payouts o ON o.id = i.payout_id
              WHERE p.status = 'PAID' AND (p.provider <> 'DEMO' OR ?)
            ), l AS (
              SELECT e.*, e.ends_at + make_interval(days => ?) AS due_at,
                     CASE WHEN payout_status = 'PAID' THEN 'PAID_OUT'
                          WHEN payout_status = 'CREATED' THEN 'SENDING'
                          WHEN payout_hold THEN 'ON_HOLD'
                          WHEN booking_status = 'COMPLETED' AND ends_at + make_interval(days => ?) <= now() THEN 'READY'
                          WHEN booking_status = 'COMPLETED' THEN 'WAITING'
                          WHEN ends_at <= now() THEN 'TO_COMPLETE'
                          ELSE 'UPCOMING' END AS state
              FROM e JOIN users u ON u.id = e.partner_id AND u.role <> 'ADMIN'
            )
            SELECT l.* FROM l WHERE\s""";

    private static final String PAYOUTS = """
            SELECT o.*, COALESCE(u.company_name, u.full_name) AS partner_name,
                   (SELECT COUNT(*) FROM payout_items i WHERE i.payout_id = o.id) AS bookings
            FROM payouts o JOIN users u ON u.id = o.partner_id WHERE\s""";

    private final JdbcTemplate jdbc;
    private final PayoutProperties props;
    private final DetailsCipher cipher;
    private final PaymentService payments;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final Notifier notifier;
    private final ObjectMapper json = new ObjectMapper();

    public PayoutService(JdbcTemplate jdbc, PayoutProperties props, DetailsCipher cipher, PaymentService payments,
                         UserRepository users, PasswordEncoder encoder, Notifier notifier) {
        this.jdbc = jdbc;
        this.props = props;
        this.cipher = cipher;
        this.payments = payments;
        this.users = users;
        this.encoder = encoder;
        this.notifier = notifier;
    }

    // ------------------------------------------------------------------ rows

    private record Row(long partnerId, Line line) {}

    private boolean demo() { return payments.providerName().equals("DEMO"); }

    private List<Row> rows(String where, Object... args) {
        Object[] all = new Object[args.length + 3];
        all[0] = demo();
        all[1] = all[2] = props.holdDays();
        System.arraycopy(args, 0, all, 3, args.length);
        return jdbc.query(LINES + where, (r, n) -> {
            long gross = r.getLong("amount_paise"), fee = r.getLong("commission");
            return new Row(r.getLong("partner_id"), new Line(r.getLong("id"),
                    PayoutDto.reference(BookingKind.valueOf(r.getString("booking_kind")), r.getLong("booking_id")), r.getString("item"),
                    State.valueOf(r.getString("state")), gross, fee, gross - fee, at(r, "paid_at"), at(r, "due_at"), r.getObject("payout_id", Long.class)));
        }, all);
    }

    private static Instant at(ResultSet r, String col) throws SQLException {
        Timestamp t = r.getTimestamp(col);
        return t == null ? null : t.toInstant();
    }

    private static PayoutView payout(ResultSet r) throws SQLException {
        return new PayoutView(r.getLong("id"), r.getString("status"), r.getLong("gross_paise"), r.getLong("commission_paise"), r.getLong("net_paise"),
                r.getString("masked"), r.getString("reference"), r.getInt("bookings"), at(r, "created_at"), at(r, "closed_at"));
    }

    private static final RowMapper<AdminPayout> ADMIN_PAYOUT = (r, n) ->
            new AdminPayout(payout(r), r.getLong("partner_id"), r.getString("partner_name"), r.getString("holder"));

    private AccountView account(long partnerId) {
        return jdbc.query("SELECT method, holder, masked, updated_at FROM payout_accounts WHERE user_id = ?",
                (r, n) -> new AccountView(Method.valueOf(r.getString("method")), r.getString("holder"), r.getString("masked"), at(r, "updated_at")),
                partnerId).stream().findFirst().orElse(null);
    }

    // ------------------------------------------------------------------ partners

    @Transactional(readOnly = true)
    public Mine mine(AuthUser u) {
        Map<State, Long> sums = new EnumMap<>(State.class);
        for (State s : State.values()) sums.put(s, 0L);
        List<Line> lines = rows("partner_id = ? ORDER BY due_at DESC, id DESC", u.id()).stream().map(Row::line).toList();
        for (Line l : lines) sums.merge(l.state(), l.netPaise(), Long::sum);
        List<PayoutView> sent = jdbc.query(PAYOUTS + "o.partner_id = ? AND o.status <> 'CANCELLED' ORDER BY o.id DESC", (r, n) -> payout(r), u.id());
        return new Mine(props.commissionPercent(), props.holdDays(), demo(), account(u.id()), sums, lines, sent);
    }

    @Transactional
    public AccountView saveAccount(AuthUser u, AccountForm f) {
        User me = users.findById(u.id()).orElseThrow(ApiException::notFound);
        if (!encoder.matches(f.password(), me.getPasswordHash())) throw new ApiException(HttpStatus.FORBIDDEN, "That password isn't right.");
        String sealed;
        try {
            sealed = cipher.encrypt(u.id(), json.writeValueAsString(f.details()));
        } catch (JsonProcessingException e) { throw new IllegalStateException(e); }
        jdbc.update("""
                INSERT INTO payout_accounts (user_id, method, holder, masked, details_enc) VALUES (?, ?, ?, ?, ?)
                ON CONFLICT (user_id) DO UPDATE SET method = excluded.method, holder = excluded.holder, masked = excluded.masked,
                    details_enc = excluded.details_enc, updated_at = now()""", u.id(), f.method().name(), f.holder().trim(), f.masked(), sealed);
        notifier.payoutAccountChanged(me.getEmail(), me.getFullName(), f.masked());
        log.info("Partner {} changed their payout account", u.id());
        return account(u.id());
    }

    /** A partner sees their own payouts, an admin all of them. */
    @Transactional(readOnly = true)
    public PayoutDetail detail(AuthUser u, long id) {
        AdminPayout p = jdbc.query(PAYOUTS + "o.id = ?", ADMIN_PAYOUT, id).stream().findFirst()
                .filter(x -> u.isAdmin() || x.partnerId() == u.id()).orElseThrow(ApiException::notFound);
        return new PayoutDetail(p.payout(), rows("payout_id = ? ORDER BY id", id).stream().map(Row::line).toList());
    }

    // ------------------------------------------------------------------ admin

    @Transactional(readOnly = true)
    public AdminOverview overview() {
        Map<Long, List<Line>> byPartner = rows("state IN ('READY', 'ON_HOLD') ORDER BY due_at, id").stream()
                .collect(Collectors.groupingBy(Row::partnerId, LinkedHashMap::new, Collectors.mapping(Row::line, Collectors.toList())));
        List<PartnerDue> due = new ArrayList<>();
        byPartner.forEach((id, lines) -> {
            User p = users.findById(id).orElseThrow();
            long net = lines.stream().filter(l -> l.state() == State.READY).mapToLong(Line::netPaise).sum();
            due.add(new PartnerDue(id, p.getCompanyName() != null ? p.getCompanyName() : p.getFullName(), p.getEmail(), account(id), net, lines));
        });
        return new AdminOverview(demo(), due, jdbc.query(PAYOUTS + "o.status = 'CREATED' ORDER BY o.id", ADMIN_PAYOUT),
                jdbc.query(PAYOUTS + "o.status <> 'CREATED' ORDER BY o.closed_at DESC LIMIT 50", ADMIN_PAYOUT));
    }

    /** Groups everything due to a partner into one payout. The payments stay locked meanwhile, so none can be cancelled or paid out twice. */
    @Transactional
    public long create(AuthUser admin, long partnerId) {
        jdbc.queryForList("SELECT id FROM users WHERE id = ? FOR UPDATE", partnerId); // one at a time per partner
        AccountView account = account(partnerId);
        if (account == null) throw new ApiException(HttpStatus.CONFLICT, "This partner hasn't said where to send the money yet.");
        String sealed = jdbc.queryForObject("SELECT details_enc FROM payout_accounts WHERE user_id = ?", String.class, partnerId);
        if (cipher.decrypt(partnerId, sealed).isEmpty())
            throw new ApiException(HttpStatus.CONFLICT, "This partner's bank details can't be read any more. Ask them to enter them again.");
        for (Row r : rows("state = 'READY' AND partner_id = ? ORDER BY id", partnerId))
            jdbc.queryForList("SELECT id FROM payments WHERE id = ? FOR UPDATE", r.line().paymentId());
        // read again now that they are locked
        List<Line> lines = rows("state = 'READY' AND partner_id = ? ORDER BY id", partnerId).stream().map(Row::line).toList();
        if (lines.isEmpty()) throw new ApiException(HttpStatus.CONFLICT, "Nothing is due to this partner right now.");
        long gross = lines.stream().mapToLong(Line::grossPaise).sum(), fee = lines.stream().mapToLong(Line::commissionPaise).sum();
        Long id = jdbc.queryForObject("""
                INSERT INTO payouts (partner_id, gross_paise, commission_paise, net_paise, method, holder, masked, details_enc, created_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id""", Long.class,
                partnerId, gross, fee, gross - fee, account.method().name(), account.holder(), account.masked(), sealed, admin.id());
        for (Line l : lines)
            jdbc.update("INSERT INTO payout_items (payout_id, payment_id, gross_paise, commission_paise) VALUES (?, ?, ?, ?)", id, l.paymentId(), l.grossPaise(), l.commissionPaise());
        log.info("Payout {} created for partner {} by admin {}: {} bookings", id, partnerId, admin.id(), lines.size());
        return id;
    }

    /** Full bank details of a payout that still has to be sent. Every look is logged. */
    @Transactional(readOnly = true)
    public Map<String, String> bankDetails(AuthUser admin, long id) {
        Map<String, Object> p = jdbc.queryForList("SELECT partner_id, details_enc FROM payouts WHERE id = ? AND status = 'CREATED'", id)
                .stream().findFirst().orElseThrow(ApiException::notFound);
        long partnerId = ((Number) p.get("partner_id")).longValue();
        String plain = cipher.decrypt(partnerId, (String) p.get("details_enc")).orElseThrow(() -> new ApiException(HttpStatus.CONFLICT,
                "These bank details can't be read any more. Cancel this payout and ask the partner to enter them again."));
        log.info("Admin {} viewed the bank details of payout {}", admin.id(), id);
        try {
            return json.readValue(plain, DETAILS);
        } catch (JsonProcessingException e) { throw new IllegalStateException(e); }
    }

    @Transactional
    public void markSent(AuthUser admin, long id, String reference) {
        close(admin, id, "PAID", reference.trim());
        AdminPayout p = jdbc.query(PAYOUTS + "o.id = ?", ADMIN_PAYOUT, id).get(0);
        User partner = users.findById(p.partnerId()).orElseThrow();
        notifier.payoutSent(partner.getEmail(), partner.getFullName(), p.payout().netPaise(), p.payout().bookings(), p.payout().masked(), p.payout().reference());
    }

    /** Gives up a payout that wasn't sent: its bookings are due again. */
    @Transactional
    public void cancel(AuthUser admin, long id) {
        close(admin, id, "CANCELLED", null);
        jdbc.update("UPDATE payout_items SET released = TRUE WHERE payout_id = ?", id);
    }

    private void close(AuthUser admin, long id, String status, String reference) {
        int n = jdbc.update("""
                UPDATE payouts SET status = ?, reference = ?, closed_by = ?, closed_at = now(), details_enc = NULL
                WHERE id = ? AND status = 'CREATED'""", status, reference, admin.id(), id);
        if (n == 0) throw new ApiException(HttpStatus.CONFLICT, "This payout is already sent or cancelled.");
        log.info("Payout {} marked {} by admin {}", id, status, admin.id());
    }

    /** Keeps one payment out of payouts, or lets it go again. @return true if it is now held */
    @Transactional
    public boolean toggleHold(AuthUser admin, long paymentId) {
        jdbc.queryForList("SELECT id FROM payments WHERE id = ? FOR UPDATE", paymentId);
        Line l = rows("id = ?", paymentId).stream().findFirst().map(Row::line).orElseThrow(ApiException::notFound);
        if (l.payoutId() != null) throw new ApiException(HttpStatus.CONFLICT, "This booking is already in a payout.");
        boolean hold = l.state() != State.ON_HOLD;
        jdbc.update("UPDATE payments SET payout_hold = ? WHERE id = ?", hold, paymentId);
        log.info("Payment {} {} by admin {}", paymentId, hold ? "held back" : "released", admin.id());
        return hold;
    }
}
