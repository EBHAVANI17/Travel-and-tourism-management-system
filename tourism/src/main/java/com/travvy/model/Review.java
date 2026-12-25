package com.travvy.model;

import java.sql.Timestamp;

public record Review(int id, int userId, String authorName, int packageId, String packageName,
                     int rating, String comment, Timestamp createdAt) {
    public String getAuthorName() { return authorName; }
    public String getPackageName() { return packageName; }
    public int getPackageId() { return packageId; }
    public int getRating() { return rating; }
    public String getComment() { return comment; }
    public Timestamp getCreatedAt() { return createdAt; }
    public String getInitial() { return authorName == null || authorName.isEmpty() ? "?" : authorName.substring(0, 1).toUpperCase(); }
}
