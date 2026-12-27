package com.travvy.domain;

import jakarta.persistence.*;

import java.math.BigDecimal;

@Entity
@Table(name = "rooms")
public class Room {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "hotel_id")
    private Hotel hotel;
    private String name;
    private String beds;
    private int capacity;
    private BigDecimal pricePerNight;
    private BigDecimal weekendPrice;
    private boolean breakfastIncluded;
    private int totalRooms = 1;
    private boolean active = true;

    protected Room() {}

    public Room(Hotel hotel) { this.hotel = hotel; }

    public Long getId() { return id; }
    public Hotel getHotel() { return hotel; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getBeds() { return beds; }
    public void setBeds(String beds) { this.beds = beds; }
    public int getCapacity() { return capacity; }
    public void setCapacity(int capacity) { this.capacity = capacity; }
    public BigDecimal getPricePerNight() { return pricePerNight; }
    public void setPricePerNight(BigDecimal pricePerNight) { this.pricePerNight = pricePerNight; }
    public BigDecimal getWeekendPrice() { return weekendPrice; }
    public void setWeekendPrice(BigDecimal weekendPrice) { this.weekendPrice = weekendPrice; }
    public boolean isBreakfastIncluded() { return breakfastIncluded; }
    public void setBreakfastIncluded(boolean breakfastIncluded) { this.breakfastIncluded = breakfastIncluded; }
    public int getTotalRooms() { return totalRooms; }
    public void setTotalRooms(int totalRooms) { this.totalRooms = totalRooms; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
