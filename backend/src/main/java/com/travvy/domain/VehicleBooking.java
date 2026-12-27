package com.travvy.domain;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "vehicle_bookings")
public class VehicleBooking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vehicle_id")
    private Vehicle vehicle;
    private Instant startAt;
    private Instant endAt;
    private int units;
    private BigDecimal totalAmount;
    private BigDecimal deposit;
    private String contactPhone;
    private String notes;
    @Enumerated(EnumType.STRING)
    private BookingStatus status = BookingStatus.PENDING;
    @Column(insertable = false, updatable = false)
    private Instant createdAt;

    protected VehicleBooking() {}

    public VehicleBooking(User user, Vehicle vehicle, Instant startAt, Instant endAt, int units,
                          BigDecimal totalAmount, BigDecimal deposit, String contactPhone, String notes) {
        this.user = user;
        this.vehicle = vehicle;
        this.startAt = startAt;
        this.endAt = endAt;
        this.units = units;
        this.totalAmount = totalAmount;
        this.deposit = deposit;
        this.contactPhone = contactPhone;
        this.notes = notes;
    }

    public String reference() { return "TRV-R" + String.format("%06d", id); }

    /** Travellers can cancel online until the rental starts. */
    public boolean isCancellable(Instant now) {
        return (status == BookingStatus.PENDING || status == BookingStatus.CONFIRMED) && now.isBefore(startAt);
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public Vehicle getVehicle() { return vehicle; }
    public Instant getStartAt() { return startAt; }
    public Instant getEndAt() { return endAt; }
    public int getUnits() { return units; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public BigDecimal getDeposit() { return deposit; }
    public String getContactPhone() { return contactPhone; }
    public String getNotes() { return notes; }
    public BookingStatus getStatus() { return status; }
    public void setStatus(BookingStatus status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
}
