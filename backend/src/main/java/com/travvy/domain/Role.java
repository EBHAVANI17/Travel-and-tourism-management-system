package com.travvy.domain;

public enum Role {
    TRAVELER, AGENCY, ADMIN;

    public boolean isPartner() { return this == AGENCY || this == ADMIN; }
}
