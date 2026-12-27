package com.travvy.notify;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "notifications")
public class Notification {
    public enum Channel { EMAIL, SMS }
    public enum Status { PENDING, SENT, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Enumerated(EnumType.STRING)
    private Channel channel;
    private String recipient;
    private String subject;
    private String body;
    @Enumerated(EnumType.STRING)
    private Status status = Status.PENDING;
    private int attempts;
    private String lastError;
    private Instant nextAttemptAt = Instant.now();
    @Column(insertable = false, updatable = false)
    private Instant createdAt;
    private Instant sentAt;

    protected Notification() {}

    public Notification(Channel channel, String recipient, String subject, String body) {
        this.channel = channel;
        this.recipient = recipient;
        this.subject = subject;
        this.body = body.length() > 2000 ? body.substring(0, 2000) : body;
    }

    public void sent() {
        status = Status.SENT;
        sentAt = Instant.now();
        attempts++;
        lastError = null;
    }

    /** Back off 1 min, 5 min, 30 min, 2 h; give up after 5 tries. */
    public void failed(String error) {
        attempts++;
        lastError = error == null ? "unknown error" : error.length() > 500 ? error.substring(0, 500) : error;
        long[] waits = {60, 300, 1800, 7200};
        if (attempts >= 5) status = Status.FAILED;
        else nextAttemptAt = Instant.now().plusSeconds(waits[attempts - 1]);
    }

    public Long getId() { return id; }
    public Channel getChannel() { return channel; }
    public String getRecipient() { return recipient; }
    public String getSubject() { return subject; }
    public String getBody() { return body; }
    public Status getStatus() { return status; }
    public int getAttempts() { return attempts; }
    public String getLastError() { return lastError; }
}
