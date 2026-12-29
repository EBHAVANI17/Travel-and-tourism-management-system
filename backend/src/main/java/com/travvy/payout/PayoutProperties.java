package com.travvy.payout;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;

/**
 * @param commissionPercent Travvy's fee on online payments, fixed for each booking when it is paid
 * @param holdDays          days between the end of the trip, stay or rental and the money being due
 * @param detailsKey        secret that encrypts partners' bank details; the session secret is used when empty
 */
@ConfigurationProperties(prefix = "travvy.payouts")
public record PayoutProperties(BigDecimal commissionPercent, Integer holdDays, String detailsKey) {
    public PayoutProperties {
        commissionPercent = commissionPercent == null ? BigDecimal.ZERO : commissionPercent;
        holdDays = holdDays == null ? 2 : holdDays;
        if (commissionPercent.signum() < 0 || commissionPercent.compareTo(new BigDecimal(50)) > 0 || commissionPercent.stripTrailingZeros().scale() > 2)
            throw new IllegalArgumentException("COMMISSION_PERCENT must be 0 to 50, with at most 2 decimals");
        if (holdDays < 0 || holdDays > 60) throw new IllegalArgumentException("PAYOUT_HOLD_DAYS must be 0 to 60");
    }

    /** Hundredths of a percent. */
    public int commissionBp() { return commissionPercent.movePointRight(2).intValueExact(); }
}
