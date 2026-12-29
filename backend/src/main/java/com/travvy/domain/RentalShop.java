package com.travvy.domain;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "rental_shops")
public class RentalShop {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id")
    private User owner;
    private String city;
    private String name;
    private double lat;
    private double lng;
    private String address;
    private String phone;
    private String openHours;
    private String description;
    private String timeZone;
    private boolean verified;
    private boolean active = true;
    @Column(insertable = false, updatable = false)
    private Instant createdAt;

    protected RentalShop() {}

    public RentalShop(User owner) { this.owner = owner; }

    public Long getId() { return id; }
    public User getOwner() { return owner; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public double getLat() { return lat; }
    public void setLat(double lat) { this.lat = lat; }
    public double getLng() { return lng; }
    public void setLng(double lng) { this.lng = lng; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getOpenHours() { return openHours; }
    public void setOpenHours(String openHours) { this.openHours = openHours; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    /** The place's own local time. */
    public java.time.ZoneId zone() { return java.time.ZoneId.of(timeZone == null ? "Asia/Kolkata" : timeZone); }
    public void setTimeZone(java.time.ZoneId z) { this.timeZone = z.getId(); }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public Instant getCreatedAt() { return createdAt; }
}
