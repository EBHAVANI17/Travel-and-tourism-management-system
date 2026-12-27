package com.travvy.web;

import com.travvy.security.AuthUser;
import com.travvy.service.BookingService;
import com.travvy.web.Dto.BookingRequest;
import com.travvy.web.Dto.BookingView;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
    private final BookingService bookings;

    public BookingController(BookingService bookings) { this.bookings = bookings; }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BookingView create(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody BookingRequest r) { return bookings.create(u, r); }

    @GetMapping
    public List<BookingView> mine(@AuthenticationPrincipal AuthUser u) { return bookings.mine(u); }

    @GetMapping("/{id}")
    public BookingView get(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return bookings.get(u, id); }

    @PostMapping("/{id}/cancel")
    public BookingView cancel(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return bookings.cancel(u, id); }
}
