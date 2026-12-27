package com.travvy.notify;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;

/** Delivers one message. Throws when delivery fails so the worker can retry. */
@Component
public class Senders {
    private static final Logger log = LoggerFactory.getLogger(Senders.class);
    private final ObjectProvider<JavaMailSender> mail;
    private final NotifyProperties props;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ObjectMapper json = new ObjectMapper();

    public Senders(ObjectProvider<JavaMailSender> mail, NotifyProperties props) {
        this.mail = mail;
        this.props = props;
    }

    /** The SMTP sender, or null when no host is set (an empty SPRING_MAIL_HOST still creates a sender). */
    private JavaMailSender mailer() {
        JavaMailSender s = mail.getIfAvailable();
        if (s instanceof JavaMailSenderImpl impl && (impl.getHost() == null || impl.getHost().isBlank())) return null;
        return s;
    }

    public String emailMode() { return mailer() != null ? "smtp" : "log"; }

    public String smsMode() { return props.twilioConfigured() ? "twilio" : "log"; }

    public void send(Notification n) throws Exception {
        if (n.getChannel() == Notification.Channel.EMAIL) email(n);
        else sms(n);
    }

    private void email(Notification n) {
        JavaMailSender sender = mailer();
        if (sender == null) {
            log.info("[email not configured] to {}: {}", mask(n.getRecipient()), n.getSubject());
            return;
        }
        SimpleMailMessage m = new SimpleMailMessage();
        String from = props.mailFrom();
        if ((from == null || from.isBlank()) && sender instanceof JavaMailSenderImpl impl) from = impl.getUsername();
        if (from == null || from.isBlank()) throw new IllegalStateException("Set MAIL_FROM to send email");
        m.setFrom(from);
        m.setTo(n.getRecipient());
        m.setSubject(n.getSubject());
        m.setText(n.getBody());
        sender.send(m);
    }

    private void sms(Notification n) throws Exception {
        if (!props.twilioConfigured()) {
            log.info("[sms not configured] to {}: {} characters", mask(n.getRecipient()), n.getBody().length());
            return;
        }
        String form = "To=" + enc(n.getRecipient()) + "&From=" + enc(props.twilioFrom()) + "&Body=" + enc(n.getBody());
        String auth = Base64.getEncoder().encodeToString((props.twilioAccountSid() + ":" + props.twilioAuthToken()).getBytes(StandardCharsets.UTF_8));
        HttpRequest req = HttpRequest.newBuilder(URI.create("https://api.twilio.com/2010-04-01/Accounts/" + props.twilioAccountSid() + "/Messages.json"))
                .timeout(Duration.ofSeconds(20)).header("Authorization", "Basic " + auth)
                .header("Content-Type", "application/x-www-form-urlencoded").POST(HttpRequest.BodyPublishers.ofString(form)).build();
        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() >= 300) {
            JsonNode body = json.readTree(res.body().isBlank() ? "{}" : res.body());
            throw new IllegalStateException("Twilio " + res.statusCode() + ": " + body.path("message").asText("no details"));
        }
    }

    private static String enc(String s) { return URLEncoder.encode(s, StandardCharsets.UTF_8); }

    /** a***@example.com, +91******3210 */
    static String mask(String r) {
        int at = r.indexOf('@');
        if (at > 0) return r.charAt(0) + "***" + r.substring(at);
        return r.length() <= 4 ? "****" : r.substring(0, Math.min(3, r.length() - 4)) + "******" + r.substring(r.length() - 4);
    }
}
