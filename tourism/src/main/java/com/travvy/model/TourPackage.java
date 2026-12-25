package com.travvy.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

/** A travel package. Getter methods exist so JSP EL can read the fields. */
public class TourPackage {
    public int id;
    public int agencyId;
    public String agencyName;
    public String name;
    public String location;
    public String category;
    public String summary;
    public String description;
    public String itinerary;
    public String inclusions;
    public String exclusions;
    public String travelTips;
    public String bestSeason;
    public BigDecimal price;
    public int duration;
    public int maxGroup;
    public LocalDate availableFrom;
    public LocalDate availableTo;
    public String image;
    public boolean featured;
    public boolean active;
    public double avgRating;
    public int reviewCount;

    private static List<String> lines(String s) {
        if (s == null || s.isBlank()) return List.of();
        return Arrays.stream(s.split("\\r?\\n")).map(String::trim).filter(l -> !l.isEmpty()).toList();
    }

    public int getId() { return id; }
    public int getAgencyId() { return agencyId; }
    public String getAgencyName() { return agencyName; }
    public String getName() { return name; }
    public String getLocation() { return location; }
    public String getCategory() { return category; }
    public String getSummary() { return summary; }
    public String getDescription() { return description; }
    public String getItinerary() { return itinerary; }
    public String getInclusions() { return inclusions; }
    public String getExclusions() { return exclusions; }
    public String getTravelTips() { return travelTips; }
    public List<String> getItineraryLines() { return lines(itinerary); }
    public List<String> getInclusionLines() { return lines(inclusions); }
    public List<String> getExclusionLines() { return lines(exclusions); }
    public List<String> getTipLines() { return lines(travelTips); }
    public String getBestSeason() { return bestSeason; }
    public BigDecimal getPrice() { return price; }
    public int getDuration() { return duration; }
    public int getNights() { return Math.max(duration - 1, 0); }
    public int getMaxGroup() { return maxGroup; }
    public LocalDate getAvailableFrom() { return availableFrom; }
    public LocalDate getAvailableTo() { return availableTo; }
    public String getImage() { return image; }
    public boolean isFeatured() { return featured; }
    public boolean isActive() { return active; }
    public double getAvgRating() { return avgRating; }
    public String getAvgRatingText() { return reviewCount == 0 ? "New" : String.format("%.1f", avgRating); }
    public int getReviewCount() { return reviewCount; }
}
