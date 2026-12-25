package com.travvy;

import com.travvy.util.Validation;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ValidationTest {
    @Test
    void passwords() {
        assertTrue(Validation.strongPassword("Travel123"));
        assertFalse(Validation.strongPassword("short1"));
        assertFalse(Validation.strongPassword("onlyletters"));
        assertFalse(Validation.strongPassword("12345678"));
    }

    @Test
    void emailsUsernamesPhones() {
        assertTrue(Validation.email("a@b.co"));
        assertFalse(Validation.email("not-an-email"));
        assertTrue(Validation.username("asha_k"));
        assertFalse(Validation.username("a b"));
        assertTrue(Validation.phone("+91 98765 43210"));
        assertFalse(Validation.phone("abc"));
    }

    @Test
    void parsing() {
        assertNull(Validation.toInt("x"));
        assertEquals(5, Validation.toInt(" 5 "));
        assertNull(Validation.toDate("2026-13-40"));
        assertEquals("abc", Validation.max("  abcdef ", 3));
    }
}
