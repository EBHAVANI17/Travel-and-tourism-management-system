package com.travvy.domain;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String fullName;
    private String username;
    private String email;
    private String phone;
    private String passwordHash;
    @Enumerated(EnumType.STRING)
    private Role role;
    private String companyName;
    @Column(insertable = false, updatable = false)
    private Instant createdAt;

    protected User() {}

    public User(String fullName, String username, String email, String phone, String passwordHash, Role role, String companyName) {
        this.fullName = fullName;
        this.username = username;
        this.email = email;
        this.phone = phone;
        this.passwordHash = passwordHash;
        this.role = role;
        this.companyName = companyName;
    }

    public Long getId() { return id; }
    public void updateContact(String fullName, String phone) { this.fullName = fullName; this.phone = phone; }
    public String getFullName() { return fullName; }
    public String getUsername() { return username; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String hash) { this.passwordHash = hash; }
    public Role getRole() { return role; }
    public String getCompanyName() { return companyName; }
    public Instant getCreatedAt() { return createdAt; }
    public String displayName() { return companyName != null ? companyName : fullName; }
}
