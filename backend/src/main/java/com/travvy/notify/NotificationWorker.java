package com.travvy.notify;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Sends due messages from the outbox. Scheduled by {@link com.travvy.config.Workers}; tests call {@link #runOnce()}. */
@Component
public class NotificationWorker {
    private static final Logger log = LoggerFactory.getLogger(NotificationWorker.class);
    private final NotificationRepository repo;
    private final Senders senders;

    public NotificationWorker(NotificationRepository repo, Senders senders) {
        this.repo = repo;
        this.senders = senders;
    }

    /** @return how many messages were handled */
    @Transactional
    public int runOnce() {
        var due = repo.lockDue(25);
        for (Notification n : due) {
            try {
                senders.send(n);
                n.sent();
            } catch (Exception e) {
                n.failed(e.getClass().getSimpleName() + ": " + e.getMessage());
                log.warn("Notification {} ({}) failed, attempt {}: {}", n.getId(), n.getChannel(), n.getAttempts(), n.getLastError());
            }
        }
        return due.size();
    }
}
