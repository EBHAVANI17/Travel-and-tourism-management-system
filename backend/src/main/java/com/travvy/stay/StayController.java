package com.travvy.stay;

import com.travvy.security.AuthUser;
import com.travvy.stay.StayDto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Public stay search plus the signed-in traveller's stay bookings. */
@RestController
@RequestMapping("/api/stays")
public class StayController {
    private final StayService stays;

    public StayController(StayService stays) { this.stays = stays; }

    @GetMapping("/nearby")
    public NearbyStays nearby(@RequestParam(required = false) Double lat, @RequestParam(required = false) Double lng,
                              @RequestParam(required = false) Double radiusKm, @RequestParam(required = false) String kind,
                              @RequestParam(required = false) Integer guests, @RequestParam(required = false) String checkIn,
                              @RequestParam(required = false) String checkOut) {
        return stays.nearby(lat, lng, radiusKm, kind, guests, checkIn, checkOut);
    }

    /** Verified stays with a photo, from anywhere, newest first. */
    @GetMapping("/featured")
    public java.util.List<HotelCard> featured(@RequestParam(defaultValue = "6") int limit) { return stays.featured(limit); }

    @GetMapping("/hotels/{id}")
    public HotelCard hotel(@PathVariable long id, @RequestParam(required = false) String checkIn,
                           @RequestParam(required = false) String checkOut, @RequestParam(required = false) Integer guests) {
        return stays.hotel(id, checkIn, checkOut, guests);
    }

    @GetMapping("/rooms/{id}/quote")
    public QuoteView quote(@PathVariable long id, @RequestParam(required = false) String checkIn,
                           @RequestParam(required = false) String checkOut, @RequestParam(required = false) Integer rooms) {
        return stays.quote(id, checkIn, checkOut, rooms);
    }

    @PostMapping("/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    public StayBookingView book(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody BookRequest r) { return stays.book(u, r); }

    @GetMapping("/bookings")
    public List<StayBookingView> mine(@AuthenticationPrincipal AuthUser u) { return stays.mine(u); }

    @GetMapping("/bookings/{id}")
    public StayBookingView get(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return stays.get(u, id); }

    @PostMapping("/bookings/{id}/cancel")
    public StayBookingView cancel(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return stays.cancel(u, id); }
}
