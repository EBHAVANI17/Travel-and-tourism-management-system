package com.travvy.dao;

import com.travvy.config.Db;
import com.travvy.model.User;
import org.mindrot.jbcrypt.BCrypt;

import java.sql.*;
import java.util.Optional;

public class UserDao {

    /** Thrown when username or email is already taken. */
    public static class DuplicateException extends Exception {
        public DuplicateException(String msg) { super(msg); }
    }

    private static User map(ResultSet rs) throws SQLException {
        return new User(rs.getInt("user_id"), rs.getString("full_name"), rs.getString("username"),
                rs.getString("email"), rs.getString("phone"), User.Role.valueOf(rs.getString("role")),
                rs.getString("company_name"));
    }

    public User create(String fullName, String username, String email, String phone, String password,
                       User.Role role, String companyName) throws SQLException, DuplicateException {
        try (Connection c = Db.connection()) {
            try (PreparedStatement ps = c.prepareStatement(
                    "SELECT username, email FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)")) {
                ps.setString(1, username);
                ps.setString(2, email);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next()) {
                        throw new DuplicateException(rs.getString("username").equalsIgnoreCase(username)
                                ? "That username is already taken." : "An account with that email already exists.");
                    }
                }
            }
            try (PreparedStatement ps = c.prepareStatement(
                    "INSERT INTO users (full_name, username, email, phone, password_hash, role, company_name) VALUES (?,?,?,?,?,?,?)",
                    Statement.RETURN_GENERATED_KEYS)) {
                ps.setString(1, fullName);
                ps.setString(2, username);
                ps.setString(3, email);
                ps.setString(4, phone);
                ps.setString(5, BCrypt.hashpw(password, BCrypt.gensalt(12)));
                ps.setString(6, role.name());
                ps.setString(7, companyName);
                ps.executeUpdate();
                try (ResultSet keys = ps.getGeneratedKeys()) {
                    keys.next();
                    return new User(keys.getInt(1), fullName, username, email, phone, role, companyName);
                }
            }
        }
    }

    /** Login by username or email. */
    public Optional<User> authenticate(String login, String password) throws SQLException {
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement(
                     "SELECT * FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)")) {
            ps.setString(1, login);
            ps.setString(2, login);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next() && BCrypt.checkpw(password, rs.getString("password_hash"))) {
                    return Optional.of(map(rs));
                }
            }
        }
        return Optional.empty();
    }

    public void ensureAdmin(String email, String password) throws SQLException {
        try (Connection c = Db.connection();
             PreparedStatement ps = c.prepareStatement("SELECT 1 FROM users WHERE LOWER(email) = LOWER(?)")) {
            ps.setString(1, email);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return;
            }
        }
        try {
            create("Administrator", "admin_" + Math.abs(email.hashCode() % 10000), email, null, password, User.Role.ADMIN, null);
        } catch (DuplicateException ignored) {
            // already exists
        }
    }
}
