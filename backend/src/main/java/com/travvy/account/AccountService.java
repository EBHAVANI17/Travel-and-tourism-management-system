package com.travvy.account;

import com.travvy.domain.Role;
import com.travvy.domain.User;
import com.travvy.notify.Notifier;
import com.travvy.repo.UserRepository;
import com.travvy.security.SessionGuard;
import com.travvy.web.ApiException;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * A traveller's rights over their own data (India's DPDP Act 2023): get a copy of it, and erase it.
 * Erasing keeps booking and payment records, which tax and consumer law require us to keep,
 * but removes everything that identifies the person.
 */
@Service
public class AccountService {
    private static final Logger log = LoggerFactory.getLogger(AccountService.class);
    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final SessionGuard guard;

    public AccountService(JdbcTemplate jdbc, UserRepository users, PasswordEncoder encoder, SessionGuard guard) {
        this.jdbc = jdbc;
        this.users = users;
        this.encoder = encoder;
        this.guard = guard;
    }

    /** Name and phone only: the email and username identify the account. */
    @Transactional
    public User updateProfile(long userId, String fullName, String phone) {
        User u = users.findById(userId).orElseThrow(ApiException::notFound);
        u.updateContact(fullName.trim(), phone == null || phone.isBlank() ? null : phone.trim());
        return u;
    }

    private static final String IST_TODAY = "(now() AT TIME ZONE 'Asia/Kolkata')::date";

    /** Everything Travvy holds about the user, as plain data. */
    @Transactional(readOnly = true)
    public Map<String, Object> export(long userId) {
        User u = users.findById(userId).orElseThrow(ApiException::notFound);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("exportedAt", Instant.now().toString());
        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("fullName", u.getFullName());
        profile.put("username", u.getUsername());
        profile.put("email", u.getEmail());
        profile.put("phone", u.getPhone());
        profile.put("accountType", u.getRole().name());
        profile.put("companyName", u.getCompanyName());
        profile.put("createdAt", String.valueOf(u.getCreatedAt()));
        out.put("profile", profile);
        out.put("packageBookings", jdbc.queryForList("""
                SELECT b.id, p.name AS package, b.travel_date, b.travelers, b.total_amount, b.contact_phone, b.special_requests, b.status, b.created_at
                FROM bookings b JOIN tour_packages p ON p.id = b.package_id WHERE b.user_id = ? ORDER BY b.id""", userId));
        out.put("stayBookings", jdbc.queryForList("""
                SELECT s.id, h.name AS property, r.name AS room, s.check_in, s.check_out, s.rooms, s.guests, s.total_amount, s.contact_phone, s.notes, s.status, s.created_at
                FROM stay_bookings s JOIN rooms r ON r.id = s.room_id JOIN hotels h ON h.id = r.hotel_id WHERE s.user_id = ? ORDER BY s.id""", userId));
        out.put("rentalBookings", jdbc.queryForList("""
                SELECT v.id, x.model AS vehicle, sh.name AS shop, v.start_at, v.end_at, v.units, v.total_amount, v.deposit, v.contact_phone, v.notes, v.status, v.created_at
                FROM vehicle_bookings v JOIN vehicles x ON x.id = v.vehicle_id JOIN rental_shops sh ON sh.id = x.shop_id WHERE v.user_id = ? ORDER BY v.id""", userId));
        out.put("reviews", jdbc.queryForList("""
                SELECT r.id, p.name AS package, r.rating, r.comment, r.created_at
                FROM reviews r JOIN tour_packages p ON p.id = r.package_id WHERE r.user_id = ? ORDER BY r.id""", userId));
        out.put("payments", jdbc.queryForList("""
                SELECT booking_kind, booking_id, amount_paise, currency, provider, payment_id, refund_id, status, created_at, paid_at, refunded_at
                FROM payments WHERE user_id = ? AND status <> 'CREATED' ORDER BY id""", userId));
        out.put("payoutAccount", jdbc.queryForList("SELECT method, holder, masked, updated_at FROM payout_accounts WHERE user_id = ?", userId));
        out.put("payouts", jdbc.queryForList("""
                SELECT id, status, gross_paise, commission_paise, net_paise, masked, reference, created_at, closed_at
                FROM payouts WHERE partner_id = ? ORDER BY id""", userId));
        out.put("messages", jdbc.queryForList("""
                SELECT channel, recipient, subject, status, created_at, sent_at FROM notifications
                WHERE lower(recipient) = lower(?) OR recipient = ? ORDER BY id""", u.getEmail(), String.valueOf(Notifier.phone(u.getPhone()))));
        out.put("agencyPage", jdbc.queryForList("SELECT * FROM agencies WHERE user_id = ?", userId));
        out.put("chats", jdbc.queryForList("""
                SELECT c.id AS chat, COALESCE(o.company_name, o.full_name) AS with, m.sender_id = ? AS mine, m.body, m.created_at
                FROM chats c JOIN chat_messages m ON m.chat_id = c.id JOIN users o ON o.id = CASE WHEN c.user_id = ? THEN c.agency_id ELSE c.user_id END
                WHERE ? IN (c.user_id, c.agency_id) ORDER BY m.id""", userId, userId, userId));
        out.put("contactMessages", jdbc.queryForList(
                "SELECT full_name, email, message, created_at FROM inquiries WHERE lower(email) = lower(?) ORDER BY id", u.getEmail()));
        return out;
    }

    /** Erases the account after checking the password. Partners and admins are closed by the support team. */
    @Transactional
    public void delete(long userId, String password) {
        User u = users.findById(userId).orElseThrow(ApiException::notFound);
        if (password == null || !encoder.matches(password, u.getPasswordHash()))
            throw new ApiException(HttpStatus.FORBIDDEN, "That password isn't right.");
        if (u.getRole() != Role.TRAVELER)
            throw new ApiException(HttpStatus.CONFLICT, "Business and admin accounts have listings and bookings attached. Please write to us and we'll close it for you.");
        Integer upcoming = jdbc.queryForObject("""
                SELECT (SELECT COUNT(*) FROM bookings WHERE user_id = ?1 AND status IN ('PENDING','CONFIRMED') AND travel_date >= %1$s)
                     + (SELECT COUNT(*) FROM stay_bookings s JOIN rooms r ON r.id = s.room_id JOIN hotels h ON h.id = r.hotel_id
                          WHERE s.user_id = ?1 AND s.status IN ('PENDING','CONFIRMED') AND s.check_out >= (now() AT TIME ZONE COALESCE(h.time_zone, 'Asia/Kolkata'))::date)
                     + (SELECT COUNT(*) FROM vehicle_bookings WHERE user_id = ?1 AND status IN ('PENDING','CONFIRMED') AND end_at > now())
                """.formatted(IST_TODAY).replace("?1", "?"), Integer.class, userId, userId, userId);
        if (upcoming != null && upcoming > 0)
            throw new ApiException(HttpStatus.CONFLICT, "You have upcoming bookings. Cancel them (or wait until they're over) before deleting your account.");
        Integer refunds = jdbc.queryForObject("SELECT COUNT(*) FROM payments WHERE user_id = ? AND status = 'REFUND_PENDING'", Integer.class, userId);
        if (refunds != null && refunds > 0)
            throw new ApiException(HttpStatus.CONFLICT, "A refund to you is still on its way. Please try again once it has gone through.");

        String email = u.getEmail();
        String phone = Notifier.phone(u.getPhone());
        // messages and contact-form notes about this person
        jdbc.update("DELETE FROM notifications WHERE lower(recipient) = lower(?) OR recipient = ?", email, String.valueOf(phone));
        jdbc.update("DELETE FROM inquiries WHERE lower(email) = lower(?)", email);
        jdbc.update("DELETE FROM chats WHERE user_id = ?", userId);
        // booking records stay (accounts and tax), without contact details or free text
        jdbc.update("UPDATE bookings SET contact_phone = '-', special_requests = NULL WHERE user_id = ?", userId);
        jdbc.update("UPDATE stay_bookings SET contact_phone = '-', notes = NULL WHERE user_id = ?", userId);
        jdbc.update("UPDATE vehicle_bookings SET contact_phone = '-', notes = NULL WHERE user_id = ?", userId);
        // reviews stay, shown as from a former traveller
        jdbc.update("""
                UPDATE users SET full_name = 'Former traveller', username = ?, email = ?, phone = NULL, company_name = NULL,
                       password_hash = '!deleted', deleted_at = now(), sessions_valid_after = now() WHERE id = ?""",
                "deleted-" + userId, "deleted-" + userId + "@deleted.invalid", userId);
        guard.forget(userId);
        log.info("Account {} deleted at the owner's request", userId);
    }

    /** Ends every session of this user (on all devices) issued before now. */
    @Transactional
    public void signOutEverywhere(long userId) {
        jdbc.update("UPDATE users SET sessions_valid_after = ? WHERE id = ?", java.sql.Timestamp.from(Instant.now()), userId);
        guard.forget(userId);
    }

}
