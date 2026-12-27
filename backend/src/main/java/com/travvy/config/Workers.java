package com.travvy.config;

import com.travvy.notify.NotificationWorker;
import com.travvy.payment.PaymentService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/** Background jobs: send queued messages and refunds. Off in tests (travvy.workers.enabled=false), which run them by hand. */
@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "travvy.workers.enabled", havingValue = "true", matchIfMissing = true)
public class Workers {
    private static final Logger log = LoggerFactory.getLogger(Workers.class);
    private final NotificationWorker notifications;
    private final PaymentService payments;

    public Workers(NotificationWorker notifications, PaymentService payments) {
        this.notifications = notifications;
        this.payments = payments;
    }

    @Scheduled(fixedDelayString = "${travvy.workers.notify-ms:10000}", initialDelay = 5000)
    public void sendNotifications() {
        try { notifications.runOnce(); } catch (Exception e) { log.warn("Notification run failed: {}", e.getMessage()); }
    }

    @Scheduled(fixedDelayString = "${travvy.workers.refund-ms:30000}", initialDelay = 10000)
    public void sendRefunds() {
        try { payments.processRefunds(); } catch (Exception e) { log.warn("Refund run failed: {}", e.getMessage()); }
    }
}
