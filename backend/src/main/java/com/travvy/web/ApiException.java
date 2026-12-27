package com.travvy.web;

import org.springframework.http.HttpStatus;

/** An error whose message is safe to show to the user. */
public class ApiException extends RuntimeException {
    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus status() { return status; }

    public static ApiException notFound() { return new ApiException(HttpStatus.NOT_FOUND, "Not found."); }
    public static ApiException bad(String msg) { return new ApiException(HttpStatus.BAD_REQUEST, msg); }
}
