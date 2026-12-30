package com.travvy.domain;

import jakarta.persistence.*;

import java.time.Instant;

/** A point of interest travellers can find in Explore nearby. */
@Entity
@Table(name = "places")
public class Place {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String city;
    private String name;
    @Enumerated(EnumType.STRING)
    private PlaceCategory category;
    private String summary;
    private String description;
    private double lat;
    private double lng;
    private String address;
    private String openHours;
    private String entryFee;
    private String tips;
    private Integer visitMins;
    private boolean startPoint;
    /** two-letter country code */
    private String country;
    /** TRAVVY: added by us. OSM: looked up from OpenStreetMap. */
    private String source = "TRAVVY";
    private String osmRef;
    private String website;
    private String phone;
    private boolean active = true;
    private Instant updatedAt = Instant.now();

    public Place() {}

    @PreUpdate
    void touch() { updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public PlaceCategory getCategory() { return category; }
    public void setCategory(PlaceCategory category) { this.category = category; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public double getLat() { return lat; }
    public void setLat(double lat) { this.lat = lat; }
    public double getLng() { return lng; }
    public void setLng(double lng) { this.lng = lng; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getOpenHours() { return openHours; }
    public void setOpenHours(String openHours) { this.openHours = openHours; }
    public String getEntryFee() { return entryFee; }
    public void setEntryFee(String entryFee) { this.entryFee = entryFee; }
    public String getTips() { return tips; }
    public void setTips(String tips) { this.tips = tips; }
    public Integer getVisitMins() { return visitMins; }
    public void setVisitMins(Integer visitMins) { this.visitMins = visitMins; }
    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getOsmRef() { return osmRef; }
    public void setOsmRef(String osmRef) { this.osmRef = osmRef; }
    public String getWebsite() { return website; }
    public void setWebsite(String website) { this.website = website; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public boolean isStartPoint() { return startPoint; }
    public void setStartPoint(boolean startPoint) { this.startPoint = startPoint; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
