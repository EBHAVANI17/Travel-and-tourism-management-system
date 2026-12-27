package com.travvy.notify;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Where messages go. Without SMTP settings (spring.mail.host) emails are only logged; without Twilio
 * credentials SMS are only logged. {@code publicUrl} is the web address used in links.
 */
@ConfigurationProperties(prefix = "travvy.notify")
public record NotifyProperties(String publicUrl, String mailFrom, String twilioAccountSid, String twilioAuthToken, String twilioFrom) {
    public NotifyProperties {
        publicUrl = publicUrl == null || publicUrl.isBlank() ? "http://localhost:3000" : publicUrl.replaceAll("/+$", "");
        mailFrom = mailFrom == null || mailFrom.isBlank() ? "Travvy <no-reply@travvy.local>" : mailFrom;
    }

    public boolean twilioConfigured() {
        return notBlank(twilioAccountSid) && notBlank(twilioAuthToken) && notBlank(twilioFrom);
    }

    private static boolean notBlank(String s) { return s != null && !s.isBlank(); }
}
