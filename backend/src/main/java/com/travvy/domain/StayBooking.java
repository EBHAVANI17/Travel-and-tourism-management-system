package com.travvy.domain;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "stay_bookings")
public class StayBooking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id")
    private Room room;
    private LocalDate checkIn;
    private LocalDate checkOut;
    private int rooms;
    private int guests;
    private BigDecimal totalAmount;
    private String contactPhone;
    private String notes;
    @Enumerated(EnumType.STRING)
    private BookingStatus status = BookingStatus.PENDING;
    @Column(insertable = false, updatable = false)
    private Instant createdAt;

    protected StayBooking() {}

    public StayBooking(User user, Room room, LocalDate checkIn, LocalDate checkOut, int rooms, int guests,
                       BigDecimal totalAmount, String contactPhone, String notes) {
        this.user = user;
        this.room = room;
        this.checkIn = checkIn;
        this.checkOut = checkOut;
        this.rooms = rooms;
        this.guests = guests;
        this.totalAmount = totalAmount;
        this.contactPhone = contactPhone;
        this.notes = notes;
    }

    public String reference() { return "TRV-H" + String.format("%06d", id); }

    /** Free cancellation online until the check-in day. */
    public boolean isCancellable(LocalDate today) {
        return (status == BookingStatus.PENDING || status == BookingStatus.CONFIRMED) && today.isBefore(checkIn);
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public Room getRoom() { return room; }
    public LocalDate getCheckIn() { return checkIn; }
    public LocalDate getCheckOut() { return checkOut; }
    public int getRooms() { return rooms; }
    public int getGuests() { return guests; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public String getContactPhone() { return contactPhone; }
    public String getNotes() { return notes; }
    public BookingStatus getStatus() { return status; }
    public void setStatus(BookingStatus status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
}
