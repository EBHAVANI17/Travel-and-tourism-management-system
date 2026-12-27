package com.travvy.service;

import com.travvy.domain.Role;
import com.travvy.domain.User;
import com.travvy.repo.UserRepository;
import com.travvy.security.LoginThrottle;
import com.travvy.web.ApiException;
import com.travvy.web.Dto.LoginRequest;
import com.travvy.web.Dto.RegisterRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final LoginThrottle throttle;

    public AuthService(UserRepository users, PasswordEncoder encoder, LoginThrottle throttle) {
        this.users = users;
        this.encoder = encoder;
        this.throttle = throttle;
    }

    @Transactional
    public User register(RegisterRequest r) {
        String pw = r.password();
        if (pw.chars().noneMatch(Character::isLetter) || pw.chars().noneMatch(Character::isDigit))
            throw ApiException.bad("Password needs at least one letter and one number.");
        Role role = r.accountType() == Role.AGENCY ? Role.AGENCY : Role.TRAVELER; // nobody can self-register as admin
        String company = role == Role.AGENCY ? trim(r.companyName()) : null;
        if (role == Role.AGENCY && (company == null || company.length() < 2))
            throw ApiException.bad("Please enter your agency name.");
        String email = r.email().trim().toLowerCase();
        if (users.existsByUsernameIgnoreCase(r.username())) throw new ApiException(HttpStatus.CONFLICT, "That username is already taken.");
        if (users.existsByEmailIgnoreCase(email)) throw new ApiException(HttpStatus.CONFLICT, "An account with that email already exists.");
        String phone = trim(r.phone());
        return users.save(new User(r.fullName().trim(), r.username(), email, phone, encoder.encode(pw), role, company));
    }

    @Transactional(readOnly = true)
    public User login(LoginRequest r) {
        String login = r.login().trim();
        if (throttle.locked(login))
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many failed attempts. Please wait 15 minutes and try again.");
        User u = users.findByLogin(login).filter(x -> encoder.matches(r.password(), x.getPasswordHash())).orElse(null);
        if (u == null) {
            throttle.fail(login);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "That username/email and password don't match.");
        }
        throttle.success(login);
        return u;
    }

    @Transactional(readOnly = true)
    public User get(long id) {
        return users.findById(id).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Please sign in again."));
    }

    static String trim(String s) {
        if (s == null) return null;
        s = s.trim();
        return s.isEmpty() ? null : s;
    }
}
