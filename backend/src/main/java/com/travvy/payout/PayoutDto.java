package com.travvy.payout;

import com.travvy.booking.BookingKind;
import com.travvy.web.ApiException;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public final class PayoutDto {
    private PayoutDto() {}

    /** UPI ID, Indian bank account (number and IFSC), or a bank account anywhere else (IBAN or number, and SWIFT/BIC). */
    public enum Method { UPI, BANK_IN, BANK_INT }

    /** Where the money from one online payment stands. */
    public enum State { UPCOMING, TO_COMPLETE, WAITING, ON_HOLD, READY, SENDING, PAID_OUT }

    public record AccountForm(@NotNull(message = "Choose how you want to be paid.") Method method,
                              @NotBlank(message = "Enter the account holder's name.") @Size(max = 120, message = "That name is too long.") String holder,
                              String upiId, String accountNumber, String ifsc, String swift,
                              @Size(max = 120, message = "That bank name is too long.") String bank,
                              @NotBlank(message = "Enter your Travvy password to save.") String password) {

        /** Checked and tidied details, by the label an admin sees when sending the money. */
        Map<String, String> details() {
            Map<String, String> d = new LinkedHashMap<>();
            d.put("Name", holder.trim());
            switch (method) {
                case UPI -> {
                    String id = tidy(upiId).toLowerCase(Locale.ROOT);
                    if (!id.matches("[a-z0-9._-]{2,64}@[a-z][a-z0-9]{1,31}")) throw ApiException.bad("Enter a UPI ID such as name@bank.");
                    d.put("UPI ID", id);
                }
                case BANK_IN -> {
                    String no = tidy(accountNumber), code = tidy(ifsc).toUpperCase(Locale.ROOT);
                    if (!no.matches("\\d{6,18}")) throw ApiException.bad("Enter the account number, 6 to 18 digits.");
                    if (!code.matches("[A-Z]{4}0[A-Z0-9]{6}")) throw ApiException.bad("Enter the 11-character IFSC of your branch, such as HDFC0001234.");
                    d.put("Account number", no);
                    d.put("IFSC", code);
                }
                case BANK_INT -> {
                    String no = tidy(accountNumber).toUpperCase(Locale.ROOT), code = tidy(swift).toUpperCase(Locale.ROOT);
                    // two letters and two digits first means an IBAN, whose check digits catch typing mistakes
                    if (no.matches("[A-Z]{2}\\d{2}.*") ? !iban(no) : !no.matches("[A-Z0-9]{4,34}"))
                        throw ApiException.bad("That IBAN or account number doesn't look right. Please check it.");
                    if (!code.matches("[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?")) throw ApiException.bad("Enter your bank's SWIFT/BIC code, 8 or 11 characters.");
                    if (bank == null || bank.isBlank()) throw ApiException.bad("Enter your bank's name.");
                    d.put("IBAN or account number", no);
                    d.put("SWIFT/BIC", code);
                    d.put("Bank", bank.trim());
                }
            }
            return d;
        }

        /** Enough for the partner to recognise the account, not enough to use it. */
        String masked() {
            return switch (method) {
                case UPI -> { String id = tidy(upiId).toLowerCase(Locale.ROOT); yield "UPI " + id.substring(0, 1) + "•••" + id.substring(id.indexOf('@')); }
                case BANK_IN, BANK_INT -> { String no = tidy(accountNumber); yield "Bank account ••••" + no.substring(Math.max(no.length() - 4, 2)); }
            };
        }

        private static String tidy(String s) { return s == null ? "" : s.replaceAll("\\s", ""); }

        static boolean iban(String s) {
            if (!s.matches("[A-Z]{2}\\d{2}[A-Z0-9]{11,30}")) return false;
            StringBuilder n = new StringBuilder();
            for (char c : (s.substring(4) + s.substring(0, 4)).toCharArray()) n.append(Character.getNumericValue(c));
            return new BigInteger(n.toString()).mod(BigInteger.valueOf(97)).intValue() == 1;
        }
    }

    public record AccountView(Method method, String holder, String masked, Instant updatedAt) {}

    /** One online payment, seen as money owed to a partner. */
    public record Line(long paymentId, String reference, String item, State state, long grossPaise, long commissionPaise, long netPaise,
                       Instant paidAt, Instant dueAt, Long payoutId) {}

    public record PayoutView(long id, String status, long grossPaise, long commissionPaise, long netPaise, String masked, String reference,
                             int bookings, Instant createdAt, Instant closedAt) {}

    public record PayoutDetail(PayoutView payout, List<Line> lines) {}

    public record Mine(BigDecimal commissionPercent, int holdDays, boolean demo, AccountView account, Map<State, Long> netPaise,
                       List<Line> lines, List<PayoutView> payouts) {}

    // ---------- admin ----------
    public record PartnerDue(long partnerId, String name, String email, AccountView account, long netPaise, List<Line> lines) {}

    public record AdminPayout(PayoutView payout, long partnerId, String partnerName, String holder) {}

    public record AdminOverview(boolean demo, List<PartnerDue> due, List<AdminPayout> toSend, List<AdminPayout> recent) {}

    public record SentForm(@NotBlank(message = "Enter the bank's reference for the transfer.") @Size(min = 3, max = 60, message = "The reference must be 3 to 60 characters.") String reference) {}

    static String reference(BookingKind k, long id) {
        return switch (k) { case PACKAGE -> "TRV-"; case RENTAL -> "TRV-R"; case STAY -> "TRV-H"; } + String.format("%06d", id);
    }
}
