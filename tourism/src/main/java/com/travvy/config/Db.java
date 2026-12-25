package com.travvy.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;

import javax.sql.DataSource;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.stream.Collectors;

/** Connection pool configured only from environment variables - no credentials in source code. */
public final class Db {
    private static volatile HikariDataSource dataSource;

    private Db() {}

    public static synchronized void init() {
        if (dataSource != null) return;
        HikariConfig cfg = new HikariConfig();
        cfg.setJdbcUrl(Env.get("DB_URL", "jdbc:mysql://localhost:3306/travel_management?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"));
        cfg.setUsername(Env.get("DB_USER", "travvy"));
        cfg.setPassword(Env.get("DB_PASSWORD", ""));
        cfg.setMaximumPoolSize(Integer.parseInt(Env.get("DB_POOL_SIZE", "10")));
        cfg.setPoolName("travvy-pool");
        dataSource = new HikariDataSource(cfg);
    }

    /** For tests: use an existing DataSource. */
    public static synchronized void use(HikariDataSource ds) {
        dataSource = ds;
    }

    public static DataSource get() {
        if (dataSource == null) init();
        return dataSource;
    }

    public static Connection connection() throws SQLException {
        return get().getConnection();
    }

    public static synchronized void close() {
        if (dataSource != null) {
            dataSource.close();
            dataSource = null;
        }
    }

    /** Runs a classpath SQL script; statements are separated by a semicolon at the end of a line. */
    public static void runScript(String resource) throws Exception {
        try (InputStream in = Db.class.getClassLoader().getResourceAsStream(resource)) {
            if (in == null) throw new IllegalStateException("Missing SQL resource " + resource);
            String sql = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))
                    .lines().filter(l -> !l.trim().startsWith("--")).collect(Collectors.joining("\n"));
            try (Connection c = connection(); Statement st = c.createStatement()) {
                for (String stmt : sql.split(";\\s*\\n")) {
                    String s = stmt.trim();
                    if (s.endsWith(";")) s = s.substring(0, s.length() - 1);
                    if (!s.isEmpty()) st.execute(s);
                }
            }
        }
    }
}
