package com.travvy.domain;

public enum Role {
    TRAVELER, AGENCY, RENTAL, ADMIN;

    /** Tour agencies (and admins) manage packages. */
    public boolean isPartner() { return this == AGENCY || this == ADMIN; }

    /** Vehicle rental shops (and admins) manage shops and vehicles. */
    public boolean isRentalPartner() { return this == RENTAL || this == ADMIN; }
}
