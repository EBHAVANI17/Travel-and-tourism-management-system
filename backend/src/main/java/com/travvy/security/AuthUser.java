package com.travvy.security;

import com.travvy.domain.Role;

/** The signed-in user, taken from the session token. */
public record AuthUser(long id, Role role, String name) {
    public boolean isAdmin() { return role == Role.ADMIN; }
    public boolean isPartner() { return role.isPartner(); }
}
