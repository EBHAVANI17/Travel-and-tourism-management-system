package com.travvy.dao;

import com.travvy.config.Db;
import com.travvy.model.TourPackage;

import java.math.BigDecimal;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class PackageDao {

    private static final String SELECT =
            "SELECT p.*, u.company_name, u.full_name AS agency_person, " +
            "COALESCE((SELECT AVG(r.rating) FROM reviews r WHERE r.package_id = p.package_id), 0) AS avg_rating, " +
            "(SELECT COUNT(*) FROM reviews r WHERE r.package_id = p.package_id) AS review_count " +
            "FROM packages p JOIN users u ON u.user_id = p.agency_id ";

    /** Search filters from the packages page. Any field may be null. */
    public record Filter(String query, String category, BigDecimal maxPrice, Integer maxDays, String sort) {
        public String getQuery() { return query; }
        public String getCategory() { return category; }
        public BigDecimal getMaxPrice() { return maxPrice; }
        public Integer getMaxDays() { return maxDays; }
        public String getSort() { return sort; }
    }

    static TourPackage map(ResultSet rs) throws SQLException {
        TourPackage p = new TourPackage();
        p.id = rs.getInt("package_id");
        p.agencyId = rs.getInt("agency_id");
        String company = rs.getString("company_name");
        p.agencyName = company != null ? company : rs.getString("agency_person");
        p.name = rs.getString("package_name");
        p.location = rs.getString("location");
        p.category = rs.getString("category");
        p.summary = rs.getString("summary");
        p.description = rs.getString("description");
        p.itinerary = rs.getString("itinerary");
        p.inclusions = rs.getString("inclusions");
        p.exclusions = rs.getString("exclusions");
        p.travelTips = rs.getString("travel_tips");
        p.bestSeason = rs.getString("best_season");
        p.price = rs.getBigDecimal("price");
        p.duration = rs.getInt("duration");
        p.maxGroup = rs.getInt("max_group");
        p.availableFrom = rs.getDate("available_from").toLocalDate();
        p.availableTo = rs.getDate("available_to").toLocalDate();
        p.image = rs.getString("image");
        p.featured = rs.getBoolean("featured");
        p.active = rs.getBoolean("active");
        p.avgRating = rs.getDouble("avg_rating");
        p.reviewCount = rs.getInt("review_count");
        return p;
    }

    private List<TourPackage> list(String sql, Object... params) throws SQLException {
        try (Connection c = Db.connection(); PreparedStatement ps = c.prepareStatement(sql)) {
            for (int i = 0; i < params.length; i++) ps.setObject(i + 1, params[i]);
            List<TourPackage> out = new ArrayList<>();
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) out.add(map(rs));
            }
            return out;
        }
    }

    public List<TourPackage> featured(int limit) throws SQLException {
        return list(SELECT + "WHERE p.active = TRUE ORDER BY p.featured DESC, p.created_at DESC LIMIT " + Math.max(1, limit));
    }

    public List<TourPackage> search(Filter f) throws SQLException {
        StringBuilder sql = new StringBuilder(SELECT).append("WHERE p.active = TRUE ");
        List<Object> params = new ArrayList<>();
        if (f.query() != null && !f.query().isBlank()) {
            sql.append("AND (LOWER(p.package_name) LIKE ? OR LOWER(p.location) LIKE ? OR LOWER(p.summary) LIKE ?) ");
            String like = "%" + f.query().toLowerCase().trim() + "%";
            params.add(like); params.add(like); params.add(like);
        }
        if (f.category() != null && !f.category().isBlank()) {
            sql.append("AND p.category = ? ");
            params.add(f.category());
        }
        if (f.maxPrice() != null) {
            sql.append("AND p.price <= ? ");
            params.add(f.maxPrice());
        }
        if (f.maxDays() != null) {
            sql.append("AND p.duration <= ? ");
            params.add(f.maxDays());
        }
        String order = switch (f.sort() == null ? "" : f.sort()) {
            case "price_asc" -> "p.price ASC";
            case "price_desc" -> "p.price DESC";
            case "rating" -> "avg_rating DESC, review_count DESC";
            case "duration" -> "p.duration ASC";
            default -> "p.featured DESC, p.created_at DESC";
        };
        sql.append("ORDER BY ").append(order);
        return list(sql.toString(), params.toArray());
    }

    public List<String> categories() throws SQLException {
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement("SELECT DISTINCT category FROM packages WHERE active = TRUE ORDER BY category");
             ResultSet rs = ps.executeQuery()) {
            List<String> out = new ArrayList<>();
            while (rs.next()) out.add(rs.getString(1));
            return out;
        }
    }

    public Optional<TourPackage> find(int id) throws SQLException {
        List<TourPackage> r = list(SELECT + "WHERE p.package_id = ?", id);
        return r.isEmpty() ? Optional.empty() : Optional.of(r.get(0));
    }

    /** Packages managed by an agency; admins (agencyId = null) see all. */
    public List<TourPackage> byAgency(Integer agencyId) throws SQLException {
        return agencyId == null
                ? list(SELECT + "ORDER BY p.created_at DESC")
                : list(SELECT + "WHERE p.agency_id = ? ORDER BY p.created_at DESC", agencyId);
    }

    private static final String COLS = "package_name, location, category, summary, description, itinerary, inclusions, " +
            "exclusions, travel_tips, best_season, price, duration, max_group, available_from, available_to, image, featured";

    private static void bind(PreparedStatement ps, TourPackage p) throws SQLException {
        ps.setString(1, p.name);
        ps.setString(2, p.location);
        ps.setString(3, p.category);
        ps.setString(4, p.summary);
        ps.setString(5, p.description);
        ps.setString(6, p.itinerary);
        ps.setString(7, p.inclusions);
        ps.setString(8, p.exclusions);
        ps.setString(9, p.travelTips);
        ps.setString(10, p.bestSeason);
        ps.setBigDecimal(11, p.price);
        ps.setInt(12, p.duration);
        ps.setInt(13, p.maxGroup);
        ps.setDate(14, Date.valueOf(p.availableFrom));
        ps.setDate(15, Date.valueOf(p.availableTo));
        ps.setString(16, p.image);
        ps.setBoolean(17, p.featured);
    }

    public int create(TourPackage p) throws SQLException {
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement(
                     "INSERT INTO packages (" + COLS + ", agency_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                     Statement.RETURN_GENERATED_KEYS)) {
            bind(ps, p);
            ps.setInt(18, p.agencyId);
            ps.executeUpdate();
            try (ResultSet k = ps.getGeneratedKeys()) {
                k.next();
                return k.getInt(1);
            }
        }
    }

    public void update(TourPackage p) throws SQLException {
        String set = String.join(" = ?, ", COLS.split(",\\s*")) + " = ?";
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement("UPDATE packages SET " + set + " WHERE package_id = ?")) {
            bind(ps, p);
            ps.setInt(18, p.id);
            ps.executeUpdate();
        }
    }

    public void setActive(int id, boolean active) throws SQLException {
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement("UPDATE packages SET active = ? WHERE package_id = ?")) {
            ps.setBoolean(1, active);
            ps.setInt(2, id);
            ps.executeUpdate();
        }
    }

    public record Stats(int packages, int destinations, int travelers, int reviews) {
        public int getPackages() { return packages; }
        public int getDestinations() { return destinations; }
        public int getTravelers() { return travelers; }
        public int getReviews() { return reviews; }
    }

    public Stats stats() throws SQLException {
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement(
                     "SELECT (SELECT COUNT(*) FROM packages WHERE active = TRUE), " +
                     "(SELECT COUNT(DISTINCT location) FROM packages WHERE active = TRUE), " +
                     "(SELECT COALESCE(SUM(travelers),0) FROM bookings WHERE status <> 'CANCELLED'), " +
                     "(SELECT COUNT(*) FROM reviews)");
             ResultSet rs = ps.executeQuery()) {
            rs.next();
            return new Stats(rs.getInt(1), rs.getInt(2), rs.getInt(3), rs.getInt(4));
        }
    }
}
