package com.travvy.domain;

import jakarta.persistence.*;

import java.time.Instant;
import java.time.LocalTime;

@Entity
@Table(name = "hotels")
public class Hotel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id")
    private User owner;
    @Enumerated(EnumType.STRING)
    private HotelKind kind;
    private String city;
    private String name;
    private Integer stars;
    private double lat;
    private double lng;
    private String address;
    private String phone;
    private LocalTime checkIn = LocalTime.NOON;
    private LocalTime checkOut = LocalTime.of(11, 0);
    private String amenities;
    private String houseRules;
    private String description;
    private String imageUrl;
    private String timeZone;
    private boolean verified;
    private boolean active = true;
    @Column(insertable = false, updatable = false)
    private Instant createdAt;

    protected Hotel() {}

    public Hotel(User owner) { this.owner = owner; }

    public Long getId() { return id; }
    public User getOwner() { return owner; }
    public HotelKind getKind() { return kind; }
    public void setKind(HotelKind kind) { this.kind = kind; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Integer getStars() { return stars; }
    public void setStars(Integer stars) { this.stars = stars; }
    public double getLat() { return lat; }
    public void setLat(double lat) { this.lat = lat; }
    public double getLng() { return lng; }
    public void setLng(double lng) { this.lng = lng; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public LocalTime getCheckIn() { return checkIn; }
    public void setCheckIn(LocalTime checkIn) { this.checkIn = checkIn; }
    public LocalTime getCheckOut() { return checkOut; }
    public void setCheckOut(LocalTime checkOut) { this.checkOut = checkOut; }
    public String getAmenities() { return amenities; }
    public void setAmenities(String amenities) { this.amenities = amenities; }
    public String getHouseRules() { return houseRules; }
    public void setHouseRules(String houseRules) { this.houseRules = houseRules; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    /** The place's own local time. */
    public java.time.ZoneId zone() { return java.time.ZoneId.of(timeZone == null ? "Asia/Kolkata" : timeZone); }
    public void setTimeZone(java.time.ZoneId z) { this.timeZone = z.getId(); }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public Instant getCreatedAt() { return createdAt; }
}
