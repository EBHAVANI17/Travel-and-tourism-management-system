package com.travvy.domain;

public enum HotelKind {
    HOTEL("Hotel"), HOMESTAY("Homestay"), HOSTEL("Hostel"), RESORT("Resort");

    private final String label;
    HotelKind(String label) { this.label = label; }
    public String label() { return label; }
}
