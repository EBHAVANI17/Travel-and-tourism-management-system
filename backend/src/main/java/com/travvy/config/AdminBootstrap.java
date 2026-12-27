package com.travvy.config;

import com.travvy.domain.Role;
import com.travvy.domain.User;
import com.travvy.repo.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD if that account does not exist yet. */
@Component
public class AdminBootstrap implements ApplicationRunner {
    private static final Logger LOG = LoggerFactory.getLogger(AdminBootstrap.class);
    private final TravvyProperties props;
    private final UserRepository users;
    private final PasswordEncoder encoder;

    public AdminBootstrap(TravvyProperties props, UserRepository users, PasswordEncoder encoder) {
        this.props = props;
        this.users = users;
        this.encoder = encoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        String email = props.adminEmail(), password = props.adminPassword();
        if (email == null || email.isBlank() || password == null || password.isBlank()) return;
        if (users.existsByEmailIgnoreCase(email)) return;
        String username = "admin_" + Integer.toHexString(email.toLowerCase().hashCode() & 0xfffff);
        users.save(new User("Administrator", username, email.toLowerCase(), null, encoder.encode(password), Role.ADMIN, null));
        LOG.info("Created admin account {}", email);
    }
}
