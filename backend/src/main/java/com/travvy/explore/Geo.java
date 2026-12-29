package com.travvy.explore;

/** Small geo helpers (WGS84, spherical earth). */
public final class Geo {
    private Geo() {}

    static final double EARTH_KM = 6371.0088;

    /** Great-circle distance in km. */
    public static double km(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1), dLng = Math.toRadians(lng2 - lng1);
        double a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(a)));
    }

    /** Roads are never straight: estimated road distance from a straight-line one (city detour factor). */
    public static double roadKm(double straightKm) {
        if (straightKm > 50) return 70 + (straightKm - 50) * 1.2; // highways between cities are straighter
        return straightKm * (straightKm < 1 ? 1.25 : 1.4);
    }

    /** Degrees of latitude / longitude that cover {@code km} around {@code lat} (for box pre-filters). */
    public static double latDeg(double km) { return km / 111.32; }
    public static double lngDeg(double km, double lat) { return km / (111.32 * Math.max(0.01, Math.cos(Math.toRadians(lat)))); }

    public static double round(double v, int places) {
        double f = Math.pow(10, places);
        return Math.round(v * f) / f;
    }
}
