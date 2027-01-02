package com.travvy.ops;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Deletes data we promised (in the privacy policy) not to keep: email/SMS logs after 180 days,
 * contact-form messages and quiet conversations with agencies after 2 years. Messages still waiting to be sent are never removed.
 */
@Component
public class RetentionJob {
    private static final Logger log = LoggerFactory.getLogger(RetentionJob.class);
    private final JdbcTemplate jdbc;

    public RetentionJob(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    /** @return rows removed */
    @Transactional
    public int runOnce() {
        int messages = jdbc.update("DELETE FROM notifications WHERE status IN ('SENT','FAILED') AND created_at < now() - interval '180 days'");
        int inquiries = jdbc.update("DELETE FROM inquiries WHERE created_at < now() - interval '2 years'");
        int chats = jdbc.update("DELETE FROM chats WHERE last_at < now() - interval '2 years'");
        if (messages + inquiries + chats > 0) log.info("Retention: removed {} old messages, {} old contact-form notes and {} old conversations", messages, inquiries, chats);
        return messages + inquiries + chats;
    }
}
