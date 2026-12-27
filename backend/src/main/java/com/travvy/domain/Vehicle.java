package com.travvy.domain;

import jakarta.persistence.*;

import java.math.BigDecimal;

@Entity
@Table(name = "vehicles")
public class Vehicle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "shop_id")
    private RentalShop shop;
    @Enumerated(EnumType.STRING)
    private VehicleType type;
    private String model;
    private int seats;
    private BigDecimal pricePerHour;
    private BigDecimal pricePerDay;
    private BigDecimal deposit = BigDecimal.ZERO;
    private int minHours = 1;
    private boolean licenceRequired = true;
    private String includes;
    private int units = 1;
    private String imageUrl;
    private boolean active = true;

    protected Vehicle() {}

    public Vehicle(RentalShop shop) { this.shop = shop; }

    public Long getId() { return id; }
    public RentalShop getShop() { return shop; }
    public VehicleType getType() { return type; }
    public void setType(VehicleType type) { this.type = type; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public int getSeats() { return seats; }
    public void setSeats(int seats) { this.seats = seats; }
    public BigDecimal getPricePerHour() { return pricePerHour; }
    public void setPricePerHour(BigDecimal pricePerHour) { this.pricePerHour = pricePerHour; }
    public BigDecimal getPricePerDay() { return pricePerDay; }
    public void setPricePerDay(BigDecimal pricePerDay) { this.pricePerDay = pricePerDay; }
    public BigDecimal getDeposit() { return deposit; }
    public void setDeposit(BigDecimal deposit) { this.deposit = deposit; }
    public int getMinHours() { return minHours; }
    public void setMinHours(int minHours) { this.minHours = minHours; }
    public boolean isLicenceRequired() { return licenceRequired; }
    public void setLicenceRequired(boolean licenceRequired) { this.licenceRequired = licenceRequired; }
    public String getIncludes() { return includes; }
    public void setIncludes(String includes) { this.includes = includes; }
    public int getUnits() { return units; }
    public void setUnits(int units) { this.units = units; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
