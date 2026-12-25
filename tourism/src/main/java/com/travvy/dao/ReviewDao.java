package com.travvy.dao;

import com.travvy.config.Db;
import com.travvy.model.Review;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class ReviewDao {
    private static final String SELECT =
            "SELECT r.*, u.full_name, p.package_name FROM reviews r " +
            "JOIN users u ON u.user_id = r.user_id JOIN packages p ON p.package_id = r.package_id ";

    private List<Review> list(String sql, Object... params) throws SQLException {
        try (Connection c = Db.connection(); PreparedStatement ps = c.prepareStatement(sql)) {
            for (int i = 0; i < params.length; i++) ps.setObject(i + 1, params[i]);
            List<Review> out = new ArrayList<>();
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    out.add(new Review(rs.getInt("review_id"), rs.getInt("user_id"), rs.getString("full_name"),
                            rs.getInt("package_id"), rs.getString("package_name"), rs.getInt("rating"),
                            rs.getString("comment"), rs.getTimestamp("created_at")));
                }
            }
            return out;
        }
    }

    public List<Review> forPackage(int packageId) throws SQLException {
        return list(SELECT + "WHERE r.package_id = ? ORDER BY r.created_at DESC", packageId);
    }

    public List<Review> latest(int limit) throws SQLException {
        return list(SELECT + "WHERE r.rating >= 4 ORDER BY r.created_at DESC LIMIT " + Math.max(1, limit));
    }

    public boolean exists(int userId, int packageId) throws SQLException {
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement("SELECT 1 FROM reviews WHERE user_id = ? AND package_id = ?")) {
            ps.setInt(1, userId);
            ps.setInt(2, packageId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    public void create(int userId, int packageId, int rating, String comment) throws SQLException {
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement(
                     "INSERT INTO reviews (user_id, package_id, rating, comment) VALUES (?,?,?,?)")) {
            ps.setInt(1, userId);
            ps.setInt(2, packageId);
            ps.setInt(3, rating);
            ps.setString(4, comment);
            ps.executeUpdate();
        }
    }
}
