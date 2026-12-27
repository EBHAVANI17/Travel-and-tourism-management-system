package com.travvy.domain;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "bookings")
public class Booking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "package_id")
    private TourPackage tourPackage;
    private LocalDate travelDate;
    private int travelers;
    private BigDecimal totalAmount;
    private String contactPhone;
    private String specialRequests;
    @Enumerated(EnumType.STRING)
    private BookingStatus status = BookingStatus.PENDING;
    @Column(insertable = false, updatable = false)
    private Instant createdAt;

    protected Booking() {}

    public Booking(User user, TourPackage p, LocalDate travelDate, int travelers, String phone, String requests) {
        this.user = user;
        this.tourPackage = p;
        this.travelDate = travelDate;
        this.travelers = travelers;
        this.totalAmount = p.getPrice().multiply(BigDecimal.valueOf(travelers));
        this.contactPhone = phone;
        this.specialRequests = requests;
    }

    public boolean isCancellable(LocalDate today) {
        return (status == BookingStatus.PENDING || status == BookingStatus.CONFIRMED) && travelDate.isAfter(today);
    }

    public String reference() { return String.format("TRV-%06d", id); }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public TourPackage getTourPackage() { return tourPackage; }
    public LocalDate getTravelDate() { return travelDate; }
    public int getTravelers() { return travelers; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public String getContactPhone() { return contactPhone; }
    public String getSpecialRequests() { return specialRequests; }
    public BookingStatus getStatus() { return status; }
    public void setStatus(BookingStatus s) { status = s; }
    public Instant getCreatedAt() { return createdAt; }
}
