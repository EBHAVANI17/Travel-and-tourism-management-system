package com.travvy.dao;

import com.travvy.config.Db;
import com.travvy.model.Booking;

import java.math.BigDecimal;
import java.sql.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public class BookingDao {
    public static final Set<String> STATUSES = Set.of("PENDING", "CONFIRMED", "CANCELLED", "COMPLETED");

    private static final String SELECT =
            "SELECT b.*, p.package_name, p.image, p.location, p.duration, p.agency_id, u.full_name, u.email " +
            "FROM bookings b JOIN packages p ON p.package_id = b.package_id JOIN users u ON u.user_id = b.user_id ";

    private static Booking map(ResultSet rs) throws SQLException {
        Booking b = new Booking();
        b.id = rs.getInt("booking_id");
        b.userId = rs.getInt("user_id");
        b.customerName = rs.getString("full_name");
        b.customerEmail = rs.getString("email");
        b.packageId = rs.getInt("package_id");
        b.packageName = rs.getString("package_name");
        b.packageImage = rs.getString("image");
        b.location = rs.getString("location");
        b.duration = rs.getInt("duration");
        b.travelDate = rs.getDate("travel_date").toLocalDate();
        b.travelers = rs.getInt("travelers");
        b.totalAmount = rs.getBigDecimal("total_amount");
        b.contactPhone = rs.getString("contact_phone");
        b.specialRequests = rs.getString("special_requests");
        b.status = rs.getString("status");
        b.createdAt = rs.getTimestamp("created_at");
        return b;
    }

    private List<Booking> list(String sql, Object... params) throws SQLException {
        try (Connection c = Db.connection(); PreparedStatement ps = c.prepareStatement(sql)) {
            for (int i = 0; i < params.length; i++) ps.setObject(i + 1, params[i]);
            List<Booking> out = new ArrayList<>();
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) out.add(map(rs));
            }
            return out;
        }
    }

    public int create(int userId, int packageId, LocalDate travelDate, int travelers, BigDecimal total,
                      String phone, String requests) throws SQLException {
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement(
                     "INSERT INTO bookings (user_id, package_id, travel_date, travelers, total_amount, contact_phone, special_requests) " +
                     "VALUES (?,?,?,?,?,?,?)", Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, userId);
            ps.setInt(2, packageId);
            ps.setDate(3, Date.valueOf(travelDate));
            ps.setInt(4, travelers);
            ps.setBigDecimal(5, total);
            ps.setString(6, phone);
            ps.setString(7, requests);
            ps.executeUpdate();
            try (ResultSet k = ps.getGeneratedKeys()) {
                k.next();
                return k.getInt(1);
            }
        }
    }

    public Optional<Booking> find(int id) throws SQLException {
        List<Booking> r = list(SELECT + "WHERE b.booking_id = ?", id);
        return r.isEmpty() ? Optional.empty() : Optional.of(r.get(0));
    }

    /** Agency that owns the booked package, used for access checks. */
    public int agencyOf(int bookingId) throws SQLException {
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement(
                     "SELECT p.agency_id FROM bookings b JOIN packages p ON p.package_id = b.package_id WHERE b.booking_id = ?")) {
            ps.setInt(1, bookingId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getInt(1) : -1;
            }
        }
    }

    public List<Booking> forUser(int userId) throws SQLException {
        return list(SELECT + "WHERE b.user_id = ? ORDER BY b.travel_date DESC", userId);
    }

    /** Bookings for an agency's packages; null agency = all (admin). */
    public List<Booking> forAgency(Integer agencyId) throws SQLException {
        return agencyId == null
                ? list(SELECT + "ORDER BY b.created_at DESC")
                : list(SELECT + "WHERE p.agency_id = ? ORDER BY b.created_at DESC", agencyId);
    }

    public boolean hasBooked(int userId, int packageId) throws SQLException {
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement(
                     "SELECT 1 FROM bookings WHERE user_id = ? AND package_id = ? AND status <> 'CANCELLED'")) {
            ps.setInt(1, userId);
            ps.setInt(2, packageId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    public void setStatus(int bookingId, String status) throws SQLException {
        if (!STATUSES.contains(status)) throw new IllegalArgumentException("Bad status");
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement("UPDATE bookings SET status = ? WHERE booking_id = ?")) {
            ps.setString(1, status);
            ps.setInt(2, bookingId);
            ps.executeUpdate();
        }
    }
}
