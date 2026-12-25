package com.travvy.model;

import java.io.Serializable;

public record User(int id, String fullName, String username, String email, String phone,
                   Role role, String companyName) implements Serializable {

    public enum Role { TRAVELER, AGENCY, ADMIN }

    public boolean isAgency() { return role == Role.AGENCY || role == Role.ADMIN; }
    public boolean isAdmin() { return role == Role.ADMIN; }
    public String getFullName() { return fullName; }
    public String getUsername() { return username; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getRole() { return role.name(); }
    public String getCompanyName() { return companyName; }
    public boolean getAgency() { return isAgency(); }
    public boolean getAdmin() { return isAdmin(); }
    public String getFirstName() {
        int i = fullName.indexOf(' ');
        return i > 0 ? fullName.substring(0, i) : fullName;
    }
}
