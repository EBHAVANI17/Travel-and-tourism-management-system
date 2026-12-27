package com.travvy.domain;

public enum Role {
    TRAVELER, AGENCY, RENTAL, HOTEL, ADMIN;

    /** Tour agencies (and admins) manage packages. */
    public boolean isPartner() { return this == AGENCY || this == ADMIN; }

    /** Vehicle rental shops (and admins) manage shops and vehicles. */
    public boolean isRentalPartner() { return this == RENTAL || this == ADMIN; }

    /** Hotels, homestays and hostels (and admins) manage properties and rooms. */
    public boolean isHotelPartner() { return this == HOTEL || this == ADMIN; }
}
