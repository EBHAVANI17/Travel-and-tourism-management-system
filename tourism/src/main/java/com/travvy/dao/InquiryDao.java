package com.travvy.dao;

import com.travvy.config.Db;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;

public class InquiryDao {
    public void create(String name, String email, String message) throws SQLException {
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement("INSERT INTO inquiries (full_name, email, message) VALUES (?,?,?)")) {
            ps.setString(1, name);
            ps.setString(2, email);
            ps.setString(3, message);
            ps.executeUpdate();
        }
    }
}
