package com.travvy.config;

public final class Env {
    private Env() {}

    public static String get(String key, String def) {
        String v = System.getenv(key);
        if (v == null || v.isBlank()) v = System.getProperty(key);
        return (v == null || v.isBlank()) ? def : v;
    }

    public static boolean flag(String key) {
        return Boolean.parseBoolean(get(key, "false"));
    }
}
