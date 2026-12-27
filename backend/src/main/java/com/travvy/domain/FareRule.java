package com.travvy.domain;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

/** How one way of travelling is priced and when it is suggested, per city. Admin-editable. */
@Entity
@Table(name = "fare_rules")
public class FareRule {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String city;
    @Enumerated(EnumType.STRING)
    private TravelMode mode;
    private String label;
    private BigDecimal baseFare = BigDecimal.ZERO;
    private BigDecimal baseKm = BigDecimal.ZERO;
    private BigDecimal perKm = BigDecimal.ZERO;
    private BigDecimal maxFare;
    private BigDecimal avgKmh;
    private BigDecimal minKm = BigDecimal.ZERO;
    private BigDecimal maxKm;
    private int seats = 1;
    private boolean perDay;
    private String notes;
    private boolean active = true;
    private Instant updatedAt = Instant.now();

    protected FareRule() {}

    /** For tests and new cities. */
    public FareRule(String city, TravelMode mode, String label, double baseFare, double baseKm, double perKm,
                    Double maxFare, double avgKmh, double minKm, Double maxKm, int seats, boolean perDay) {
        this.city = city; this.mode = mode; this.label = label;
        this.baseFare = BigDecimal.valueOf(baseFare); this.baseKm = BigDecimal.valueOf(baseKm); this.perKm = BigDecimal.valueOf(perKm);
        this.maxFare = maxFare == null ? null : BigDecimal.valueOf(maxFare);
        this.avgKmh = BigDecimal.valueOf(avgKmh); this.minKm = BigDecimal.valueOf(minKm);
        this.maxKm = maxKm == null ? null : BigDecimal.valueOf(maxKm);
        this.seats = seats; this.perDay = perDay;
    }

    @PreUpdate
    void touch() { updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public String getCity() { return city; }
    public TravelMode getMode() { return mode; }
    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }
    public BigDecimal getBaseFare() { return baseFare; }
    public void setBaseFare(BigDecimal v) { this.baseFare = v; }
    public BigDecimal getBaseKm() { return baseKm; }
    public void setBaseKm(BigDecimal v) { this.baseKm = v; }
    public BigDecimal getPerKm() { return perKm; }
    public void setPerKm(BigDecimal v) { this.perKm = v; }
    public BigDecimal getMaxFare() { return maxFare; }
    public void setMaxFare(BigDecimal v) { this.maxFare = v; }
    public BigDecimal getAvgKmh() { return avgKmh; }
    public void setAvgKmh(BigDecimal v) { this.avgKmh = v; }
    public BigDecimal getMinKm() { return minKm; }
    public void setMinKm(BigDecimal v) { this.minKm = v; }
    public BigDecimal getMaxKm() { return maxKm; }
    public void setMaxKm(BigDecimal v) { this.maxKm = v; }
    public int getSeats() { return seats; }
    public void setSeats(int seats) { this.seats = seats; }
    public boolean isPerDay() { return perDay; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public Instant getUpdatedAt() { return updatedAt; }
}
