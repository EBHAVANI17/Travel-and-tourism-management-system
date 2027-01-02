package com.travvy.domain;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "tour_packages")
public class TourPackage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "agency_id")
    private User agency;

    private String name;
    private String location;
    private String startFrom;
    private String category;
    private String summary;
    private String description;
    private String itinerary;
    private String inclusions;
    private String exclusions;
    private String travelTips;
    private String bestSeason;
    private BigDecimal price;
    private int durationDays;
    private int maxGroup;
    private LocalDate availableFrom;
    private LocalDate availableTo;
    private String imageUrl;
    private Double lat;
    private Double lng;
    private boolean featured;
    private boolean active = true;
    private BigDecimal ratingAvg = BigDecimal.ZERO;
    private int ratingCount;
    @Column(insertable = false, updatable = false)
    private Instant createdAt;

    protected TourPackage() {}

    public TourPackage(User agency) { this.agency = agency; }

    /** Adds one rating to the running average. */
    public void addRating(int rating) {
        BigDecimal total = ratingAvg.multiply(BigDecimal.valueOf(ratingCount)).add(BigDecimal.valueOf(rating));
        ratingCount++;
        ratingAvg = total.divide(BigDecimal.valueOf(ratingCount), 2, RoundingMode.HALF_UP);
    }

    public boolean isAvailableOn(LocalDate d) { return !d.isBefore(availableFrom) && !d.isAfter(availableTo); }

    public Double getLat() { return lat; }
    public Double getLng() { return lng; }
    /** Where the trip goes; both null when the location is not a place we can find. */
    public void setPosition(Double lat, Double lng) { this.lat = lat; this.lng = lng; }

    public Long getId() { return id; }
    public User getAgency() { return agency; }
    public String getName() { return name; }
    public void setName(String v) { name = v; }
    public String getLocation() { return location; }
    public void setLocation(String v) { location = v; }
    /** Where the traveller joins; null when the trip starts where it goes. */
    public String getStartFrom() { return startFrom; }
    public void setStartFrom(String v) { startFrom = v; }
    public String getCategory() { return category; }
    public void setCategory(String v) { category = v; }
    public String getSummary() { return summary; }
    public void setSummary(String v) { summary = v; }
    public String getDescription() { return description; }
    public void setDescription(String v) { description = v; }
    public String getItinerary() { return itinerary; }
    public void setItinerary(String v) { itinerary = v; }
    public String getInclusions() { return inclusions; }
    public void setInclusions(String v) { inclusions = v; }
    public String getExclusions() { return exclusions; }
    public void setExclusions(String v) { exclusions = v; }
    public String getTravelTips() { return travelTips; }
    public void setTravelTips(String v) { travelTips = v; }
    public String getBestSeason() { return bestSeason; }
    public void setBestSeason(String v) { bestSeason = v; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal v) { price = v; }
    public int getDurationDays() { return durationDays; }
    public void setDurationDays(int v) { durationDays = v; }
    public int getMaxGroup() { return maxGroup; }
    public void setMaxGroup(int v) { maxGroup = v; }
    public LocalDate getAvailableFrom() { return availableFrom; }
    public void setAvailableFrom(LocalDate v) { availableFrom = v; }
    public LocalDate getAvailableTo() { return availableTo; }
    public void setAvailableTo(LocalDate v) { availableTo = v; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String v) { imageUrl = v; }
    public boolean isFeatured() { return featured; }
    public void setFeatured(boolean v) { featured = v; }
    public boolean isActive() { return active; }
    public void setActive(boolean v) { active = v; }
    public BigDecimal getRatingAvg() { return ratingAvg; }
    public int getRatingCount() { return ratingCount; }
    public Instant getCreatedAt() { return createdAt; }
}
