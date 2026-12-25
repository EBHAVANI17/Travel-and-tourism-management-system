package com.travvy;

import com.travvy.config.Db;
import com.travvy.dao.BookingDao;
import com.travvy.dao.PackageDao;
import com.travvy.dao.UserDao;
import com.travvy.model.User;
import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

/** Runs the real schema + seed on in-memory H2 (MySQL mode) and exercises the DAOs. */
class DaoIntegrationTest {
    @BeforeAll
    static void setUp() throws Exception {
        HikariConfig cfg = new HikariConfig();
        cfg.setJdbcUrl("jdbc:h2:mem:test;MODE=MySQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE");
        cfg.setUsername("sa");
        Db.use(new HikariDataSource(cfg));
        Db.runScript("db/01-schema.sql");
        Db.runScript("db/02-seed.sql");
    }

    @AfterAll
    static void tearDown() { Db.close(); }

    @Test
    void loginUsesBcrypt() throws Exception {
        UserDao users = new UserDao();
        assertTrue(users.authenticate("asha", "Demo@1234").isPresent());
        assertTrue(users.authenticate("ASHA@travvy.example", "Demo@1234").isPresent());
        assertTrue(users.authenticate("asha", "wrong").isEmpty());
    }

    @Test
    void registerRejectsDuplicates() throws Exception {
        UserDao users = new UserDao();
        users.create("New Person", "newbie", "new@example.com", null, "Secret123", User.Role.TRAVELER, null);
        assertThrows(UserDao.DuplicateException.class,
                () -> users.create("Other", "NEWBIE", "other@example.com", null, "Secret123", User.Role.TRAVELER, null));
    }

    @Test
    void searchAndBook() throws Exception {
        PackageDao packages = new PackageDao();
        var heritage = packages.search(new PackageDao.Filter(null, "Heritage", null, null, "price_asc"));
        assertFalse(heritage.isEmpty());
        assertTrue(heritage.stream().allMatch(p -> p.category.equals("Heritage")));
        var cheap = packages.search(new PackageDao.Filter(null, null, new BigDecimal("10000"), null, null));
        assertTrue(cheap.stream().allMatch(p -> p.price.compareTo(new BigDecimal("10000")) <= 0));

        BookingDao bookings = new BookingDao();
        int id = bookings.create(3, 2, LocalDate.now().plusDays(30), 2, new BigDecimal("54998"), "9000000003", null);
        assertEquals("PENDING", bookings.find(id).orElseThrow().status);
        assertTrue(bookings.hasBooked(3, 2));
        bookings.setStatus(id, "CANCELLED");
        assertFalse(bookings.hasBooked(3, 2));
        assertThrows(IllegalArgumentException.class, () -> bookings.setStatus(id, "BOGUS"));
    }
}
