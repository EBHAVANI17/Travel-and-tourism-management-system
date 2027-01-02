package com.travvy.notify;

import com.travvy.booking.BookingKind;
import com.travvy.booking.BookingSummary;
import com.travvy.domain.BookingStatus;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

/**
 * Writes the messages for booking events into the outbox, inside the caller's transaction: if the booking
 * change rolls back, so do its messages, and nothing is lost if the mail server is down.
 */
@Service
public class Notifier {
    private final NotificationRepository repo;
    private final NotifyProperties props;
    private final MeterRegistry metrics;

    public Notifier(NotificationRepository repo, NotifyProperties props, MeterRegistry metrics) {
        this.repo = repo;
        this.props = props;
        this.metrics = metrics;
    }

    // ------------------------------------------------------------------ events

    public void requested(BookingSummary b) {
        metrics.counter("travvy.bookings.requested", "kind", b.kind().name()).increment();
        email(b.travellerEmail(), "We've sent your " + b.title() + " request (" + b.reference() + ")",
                hi(b.travellerName()) + "your request is with " + b.partnerName() + ". They'll confirm it soon, usually within a few hours.\n\n"
                        + details(b) + "\nYou can pay online now, or pay " + b.partnerName() + " directly" + extra(b) + ". "
                        + "Cancel free from your booking page while it's still upcoming:\n" + travellerLink(b) + "\n" + SIGN);
        email(b.partnerEmail(), "New booking request " + b.reference() + " from " + b.travellerName(),
                "Hello " + b.partnerName() + ",\n\n" + b.travellerName() + " has requested a booking.\n\n" + details(b)
                        + "Guest phone: " + b.travellerPhone() + "\n\nPlease confirm or decline it in your Travvy console:\n" + partnerLink(b) + "\n" + SIGN);
        sms(b.partnerPhone(), "Travvy: new request " + b.reference() + " from " + b.travellerName() + ", " + b.when() + ". Please confirm in your console.");
    }

    /** A partner moved the booking on. */
    public void statusChanged(BookingSummary b, BookingStatus to, boolean refundQueued) {
        switch (to) {
            case CONFIRMED -> {
                email(b.travellerEmail(), "Confirmed: your " + b.title() + " " + b.reference(),
                        hi(b.travellerName()) + b.partnerName() + " has confirmed your booking.\n\n" + details(b)
                                + "\nContact them on " + (b.partnerPhone() == null ? "the number on your booking page" : b.partnerPhone())
                                + " if your plans change.\n" + travellerLink(b) + "\n" + SIGN);
                sms(b.travellerPhone(), "Travvy: " + b.partnerName() + " confirmed " + b.reference() + ", " + b.when() + ".");
            }
            case CANCELLED -> {
                String refund = refundQueued ? " Your online payment of ₹" + BookingSummary.plain(b.amount()) + " is being refunded to the same account." : "";
                email(b.travellerEmail(), "Cancelled: your " + b.title() + " " + b.reference(),
                        hi(b.travellerName()) + "sorry, " + b.partnerName() + " couldn't take your booking and has cancelled it.\n\n"
                                + details(b) + "\n" + refund.trim() + (refund.isEmpty() ? "" : "\n\n") + "Find another option on Travvy:\n"
                                + props.publicUrl() + section(b) + "\n" + SIGN);
                sms(b.travellerPhone(), "Travvy: " + b.reference() + " was cancelled by " + b.partnerName() + "." + refund);
            }
            case COMPLETED -> email(b.travellerEmail(), "Thanks for travelling with Travvy",
                    hi(b.travellerName()) + "we hope you enjoyed your " + b.title() + " with " + b.partnerName() + ".\n"
                            + (b.kind() == BookingKind.PACKAGE ? "Tell other travellers how it went:\n" + travellerLink(b) + "\n" : "") + SIGN);
            default -> { }
        }
    }

    public void cancelledByTraveller(BookingSummary b, boolean refundQueued) {
        email(b.travellerEmail(), "You cancelled " + b.reference(),
                hi(b.travellerName()) + "your " + b.title() + " is cancelled.\n\n" + details(b)
                        + (refundQueued ? "\nYour online payment of ₹" + BookingSummary.plain(b.amount()) + " is being refunded to the same account. "
                        + "Banks usually take 5-7 working days.\n" : "") + "\n" + SIGN);
        email(b.partnerEmail(), "Cancelled by the guest: " + b.reference(),
                "Hello " + b.partnerName() + ",\n\n" + b.travellerName() + " has cancelled this booking.\n\n" + details(b) + "\n" + partnerLink(b) + "\n" + SIGN);
        sms(b.partnerPhone(), "Travvy: " + b.travellerName() + " cancelled " + b.reference() + " (" + b.when() + ").");
    }

    public void paid(BookingSummary b, long paise, String paymentId) {
        metrics.counter("travvy.payments.paid", "kind", b.kind().name()).increment();
        metrics.counter("travvy.payments.paid_paise", "kind", b.kind().name()).increment(paise);
        String amount = rupees(paise);
        email(b.travellerEmail(), "Payment received: ₹" + amount + " for " + b.reference(),
                hi(b.travellerName()) + "we've received your payment.\n\nAmount: ₹" + amount + "\nPayment ID: " + paymentId + "\n" + details(b)
                        + (b.payAtPartner() != null ? "\nStill to pay at the shop: " + b.payAtPartner() + ".\n" : "")
                        + "\nIf the booking is cancelled, you get this amount back automatically.\n" + travellerLink(b) + "\n" + SIGN);
        email(b.partnerEmail(), "Paid online: " + b.reference(),
                "Hello " + b.partnerName() + ",\n\n" + b.travellerName() + " has paid ₹" + amount + " online for " + b.reference()
                        + ". Don't collect this amount again.\n\n" + details(b) + "\n" + partnerLink(b) + "\n" + SIGN);
    }

    /** A refund was sent to the payment provider. */
    public void refunded(BookingSummary b, long paise, String refundId) {
        metrics.counter("travvy.payments.refunded", "kind", b.kind().name()).increment();
        email(b.travellerEmail(), "Refund on its way: ₹" + rupees(paise) + " for " + b.reference(),
                hi(b.travellerName()) + "we've refunded ₹" + rupees(paise) + " for " + b.reference() + " to the account you paid with.\n"
                        + "Refund ID: " + refundId + "\nBanks usually take 5-7 working days to show it.\n\n" + SIGN);
    }

    // ------------------------------------------------------------------ messages

    /** The text itself stays on Travvy. */
    public void newMessage(long chatId, String to, String name, String from) {
        email(to, "New message from " + from, "Hello " + name + ",\n\n" + from + " has written to you on Travvy. Read it and reply here:\n"
                + props.publicUrl() + "/messages/" + chatId + "\n" + SIGN);
    }

    // ------------------------------------------------------------------ payouts to partners

    public void payoutAccountChanged(String to, String name, String masked) {
        email(to, "Your payout account was changed",
                hi(name) + "from now on we'll send your money to: " + masked + ".\n\nIf you didn't change this, tell us straight away: "
                        + "sign out all devices from your account page, change your password with our support team, and we'll stop any payout.\n"
                        + props.publicUrl() + "/account\n" + SIGN);
    }

    public void payoutSent(String to, String name, long netPaise, int bookings, String masked, String reference) {
        metrics.counter("travvy.payouts.sent_paise").increment(netPaise);
        email(to, "We've sent you ₹" + rupees(netPaise),
                hi(name) + "₹" + rupees(netPaise) + " for " + bookings + (bookings == 1 ? " booking" : " bookings") + " is on its way to " + masked
                        + ".\nBank reference: " + reference + "\n\nThe full statement is in your console:\n" + props.publicUrl() + "/payouts\n" + SIGN);
    }

    // ------------------------------------------------------------------ helpers

    private static final String SIGN = "\nTeam Travvy";

    private void email(String to, String subject, String body) {
        // deleted accounts get a placeholder address under the reserved .invalid domain: never mail it
        if (to != null && !to.isBlank() && !to.trim().endsWith(".invalid")) repo.save(new Notification(Notification.Channel.EMAIL, to.trim(), subject, body));
    }

    private void sms(String phone, String body) {
        String to = phone(phone);
        if (to != null) repo.save(new Notification(Notification.Channel.SMS, to, null, body));
    }

    /** Indian numbers to E.164: 98765 43210 / 098765 43210 / +91 98765 43210 -> +919876543210. Anything unclear is skipped. */
    public static String phone(String raw) {
        if (raw == null) return null;
        String d = raw.replaceAll("[\\s\\-()]", "");
        if (d.matches("\\+[1-9]\\d{7,14}")) return d;
        if (d.matches("[6-9]\\d{9}")) return "+91" + d;
        if (d.matches("0[6-9]\\d{9}")) return "+91" + d.substring(1);
        if (d.matches("91[6-9]\\d{9}")) return "+" + d;
        return null;
    }

    private static String hi(String name) { return "Hi " + name.split(" ")[0] + ",\n\n"; }

    private static String details(BookingSummary b) {
        return "Booking: " + b.reference() + "\nWhat: " + b.item() + "\nWith: " + b.partnerName() + "\nWhen: " + b.when()
                + "\nTotal: ₹" + BookingSummary.plain(b.amount()) + "\n";
    }

    private static String extra(BookingSummary b) {
        return b.kind() == BookingKind.STAY ? " at check-in" : b.kind() == BookingKind.RENTAL ? " at pick-up" : "";
    }

    private static String rupees(long paise) { return BookingSummary.plain(BigDecimal.valueOf(paise, 2)); }

    private static String section(BookingSummary b) {
        return switch (b.kind()) { case PACKAGE -> "/packages"; case RENTAL -> "/rentals"; case STAY -> "/stays"; };
    }

    private String travellerLink(BookingSummary b) {
        return props.publicUrl() + switch (b.kind()) {
            case PACKAGE -> "/trips/" + b.id();
            case RENTAL -> "/rentals/bookings/" + b.id();
            case STAY -> "/stays/bookings/" + b.id();
        };
    }

    private String partnerLink(BookingSummary b) {
        return props.publicUrl() + switch (b.kind()) { case PACKAGE -> "/partner"; case RENTAL -> "/rental-partner"; case STAY -> "/hotel-partner"; };
    }
}
