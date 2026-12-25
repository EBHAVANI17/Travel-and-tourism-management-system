package com.travvy.config;

import com.travvy.dao.UserDao;
import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import jakarta.servlet.annotation.WebListener;

import java.util.logging.Logger;

/**
 * Starts the connection pool. Optional env flags:
 *  DB_INIT=true   create missing tables on startup (DB_SEED=true also loads demo data into an empty database)
 *  ADMIN_EMAIL / ADMIN_PASSWORD   create the first admin account if it does not exist
 */
@WebListener
public class AppLifecycle implements ServletContextListener {
    private static final Logger LOG = Logger.getLogger(AppLifecycle.class.getName());

    @Override
    public void contextInitialized(ServletContextEvent e) {
        Db.init();
        try {
            if (Env.flag("DB_INIT")) {
                Db.runScript("db/01-schema.sql");
                if (Env.flag("DB_SEED") && isEmpty()) Db.runScript("db/02-seed.sql");
                LOG.info("Database schema initialised");
            }
            String adminEmail = Env.get("ADMIN_EMAIL", null);
            String adminPassword = Env.get("ADMIN_PASSWORD", null);
            if (adminEmail != null && adminPassword != null) {
                new UserDao().ensureAdmin(adminEmail, adminPassword);
            }
        } catch (Exception ex) {
            throw new IllegalStateException("Startup failed: " + ex.getMessage(), ex);
        }
    }

    private static boolean isEmpty() throws java.sql.SQLException {
        try (var c = Db.connection(); var st = c.createStatement(); var rs = st.executeQuery("SELECT COUNT(*) FROM users")) {
            rs.next();
            return rs.getInt(1) == 0;
        }
    }

    @Override
    public void contextDestroyed(ServletContextEvent e) {
        Db.close();
    }
}
