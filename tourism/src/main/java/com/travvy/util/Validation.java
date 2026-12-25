package com.travvy.util;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.regex.Pattern;

/** Small input-validation helpers shared by the servlets. */
public final class Validation {
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Pattern USERNAME = Pattern.compile("^[A-Za-z0-9_.]{3,30}$");
    private static final Pattern PHONE = Pattern.compile("^\\+?[0-9 \\-]{7,20}$");

    private Validation() {}

    public static String clean(String s) { return s == null ? "" : s.trim(); }
    public static boolean blank(String s) { return s == null || s.isBlank(); }
    public static boolean email(String s) { return s != null && s.length() <= 160 && EMAIL.matcher(s).matches(); }
    public static boolean username(String s) { return s != null && USERNAME.matcher(s).matches(); }
    public static boolean phone(String s) { return s != null && PHONE.matcher(s).matches(); }

    /** At least 8 chars with a letter and a digit. */
    public static boolean strongPassword(String s) {
        return s != null && s.length() >= 8 && s.length() <= 72
                && s.chars().anyMatch(Character::isLetter) && s.chars().anyMatch(Character::isDigit);
    }

    public static Integer toInt(String s) {
        try { return s == null || s.isBlank() ? null : Integer.valueOf(s.trim()); }
        catch (NumberFormatException e) { return null; }
    }

    public static BigDecimal toMoney(String s) {
        try { return s == null || s.isBlank() ? null : new BigDecimal(s.trim()); }
        catch (NumberFormatException e) { return null; }
    }

    public static LocalDate toDate(String s) {
        try { return s == null || s.isBlank() ? null : LocalDate.parse(s.trim()); }
        catch (Exception e) { return null; }
    }

    public static String max(String s, int len) {
        s = clean(s);
        return s.length() > len ? s.substring(0, len) : s;
    }
}
