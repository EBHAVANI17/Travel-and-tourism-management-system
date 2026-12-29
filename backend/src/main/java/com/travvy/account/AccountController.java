package com.travvy.account;

import com.travvy.repo.UserRepository;
import com.travvy.security.AuthUser;
import com.travvy.security.JwtService;
import com.travvy.web.ApiException;
import com.travvy.web.Dto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/account")
public class AccountController {
    private final AccountService accounts;
    private final JwtService jwt;
    private final UserRepository users;

    public AccountController(AccountService accounts, JwtService jwt, UserRepository users) {
        this.accounts = accounts;
        this.jwt = jwt;
        this.users = users;
    }

    public record ProfileRequest(
            @NotBlank(message = "Please enter your full name.") @Size(min = 2, max = 120, message = "Please enter your full name.") String fullName,
            @Pattern(regexp = "^$|^\\+?[0-9 \\-]{7,20}$", message = "Please enter a valid phone number.") String phone) {}

    @PutMapping("/profile")
    public Dto.UserView profile(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody ProfileRequest r) {
        return Dto.UserView.of(accounts.updateProfile(u.id(), r.fullName(), r.phone()));
    }

    public record DeleteRequest(String password) {}

    /** Downloads as a JSON file. */
    @GetMapping("/export")
    public ResponseEntity<Map<String, Object>> export(@AuthenticationPrincipal AuthUser u) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"travvy-my-data-" + LocalDate.now() + ".json\"")
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(accounts.export(u.id()));
    }

    @PostMapping("/delete")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal AuthUser u, @RequestBody DeleteRequest r) {
        accounts.delete(u.id(), r.password());
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, jwt.clearCookie().toString()).build();
    }

    /** Signs out every other device; this one gets a fresh session. */
    @PostMapping("/sign-out-everywhere")
    public ResponseEntity<Void> signOutEverywhere(@AuthenticationPrincipal AuthUser u) {
        accounts.signOutEverywhere(u.id());
        var user = users.findById(u.id()).orElseThrow(ApiException::notFound);
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, jwt.cookie(jwt.issue(user)).toString()).build();
    }
}
