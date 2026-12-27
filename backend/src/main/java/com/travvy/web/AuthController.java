package com.travvy.web;

import com.travvy.domain.User;
import com.travvy.security.AuthUser;
import com.travvy.security.JwtService;
import com.travvy.service.AuthService;
import com.travvy.web.Dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;
    private final JwtService jwt;

    public AuthController(AuthService auth, JwtService jwt) {
        this.auth = auth;
        this.jwt = jwt;
    }

    private ResponseEntity<UserView> signedIn(User u) {
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, jwt.cookie(jwt.issue(u)).toString()).body(UserView.of(u));
    }

    @PostMapping("/register")
    public ResponseEntity<UserView> register(@Valid @RequestBody RegisterRequest r) { return signedIn(auth.register(r)); }

    @PostMapping("/login")
    public ResponseEntity<UserView> login(@Valid @RequestBody LoginRequest r) { return signedIn(auth.login(r)); }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, jwt.clearCookie().toString()).build();
    }

    /** Current user, or 204 when signed out (so the frontend can check without an error). */
    @GetMapping("/me")
    public ResponseEntity<UserView> me(@AuthenticationPrincipal AuthUser u) {
        return u == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(UserView.of(auth.get(u.id())));
    }
}
