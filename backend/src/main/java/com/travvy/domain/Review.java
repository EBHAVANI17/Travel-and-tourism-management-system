package com.travvy.domain;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "reviews")
public class Review {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "package_id")
    private TourPackage tourPackage;
    private int rating;
    private String comment;
    @Column(insertable = false, updatable = false)
    private Instant createdAt;

    protected Review() {}

    public Review(User user, TourPackage p, int rating, String comment) {
        this.user = user;
        this.tourPackage = p;
        this.rating = rating;
        this.comment = comment;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public TourPackage getTourPackage() { return tourPackage; }
    public int getRating() { return rating; }
    public String getComment() { return comment; }
    public Instant getCreatedAt() { return createdAt; }
}
