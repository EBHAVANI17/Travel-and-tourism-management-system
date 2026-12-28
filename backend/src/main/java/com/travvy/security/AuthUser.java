package com.travvy.security;

import com.travvy.domain.Role;

/** The signed-in user, taken from the session token. */
public record AuthUser(long id, Role role, String name, java.time.Instant issuedAt) {
    public AuthUser(long id, Role role, String name) { this(id, role, name, null); }
    public boolean isAdmin() { return role == Role.ADMIN; }
    public boolean isPartner() { return role.isPartner(); }
}
