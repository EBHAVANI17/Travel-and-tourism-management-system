package com.travvy.model;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDate;

public class Booking {
    public int id;
    public int userId;
    public String customerName;
    public String customerEmail;
    public int packageId;
    public String packageName;
    public String packageImage;
    public String location;
    public int duration;
    public LocalDate travelDate;
    public int travelers;
    public BigDecimal totalAmount;
    public String contactPhone;
    public String specialRequests;
    public String status;
    public Timestamp createdAt;

    public int getId() { return id; }
    public String getReference() { return String.format("TRV-%06d", id); }
    public int getUserId() { return userId; }
    public String getCustomerName() { return customerName; }
    public String getCustomerEmail() { return customerEmail; }
    public int getPackageId() { return packageId; }
    public String getPackageName() { return packageName; }
    public String getPackageImage() { return packageImage; }
    public String getLocation() { return location; }
    public int getDuration() { return duration; }
    public LocalDate getTravelDate() { return travelDate; }
    public LocalDate getReturnDate() { return travelDate == null ? null : travelDate.plusDays(Math.max(duration - 1, 0)); }
    public int getTravelers() { return travelers; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public String getContactPhone() { return contactPhone; }
    public String getSpecialRequests() { return specialRequests; }
    public String getStatus() { return status; }
    public Timestamp getCreatedAt() { return createdAt; }
    public boolean isCancellable() {
        return ("PENDING".equals(status) || "CONFIRMED".equals(status))
                && travelDate != null && travelDate.isAfter(LocalDate.now());
    }
    public boolean isReviewable() {
        return !"CANCELLED".equals(status);
    }
}
