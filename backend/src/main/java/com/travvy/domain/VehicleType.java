package com.travvy.domain;

public enum VehicleType {
    SCOOTER("Scooter"), MOTORBIKE("Motorbike"), CAR("Self-drive car"), CAR_WITH_DRIVER("Car with driver");

    private final String label;
    VehicleType(String label) { this.label = label; }
    public String label() { return label; }
}
