package com.travvy.rental;

import com.travvy.rental.RentalDto.*;
import com.travvy.security.AuthUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Public rental search plus the signed-in traveller's rental bookings. */
@RestController
@RequestMapping("/api/rentals")
public class RentalController {
    private final RentalService rentals;

    public RentalController(RentalService rentals) { this.rentals = rentals; }

    @GetMapping("/nearby")
    public NearbyShops nearby(@RequestParam(required = false) Double lat, @RequestParam(required = false) Double lng,
                              @RequestParam(required = false) Double radiusKm, @RequestParam(required = false) String type,
                              @RequestParam(required = false) Integer seats, @RequestParam(required = false) String start,
                              @RequestParam(required = false) String end) {
        return rentals.nearby(lat, lng, radiusKm, type, seats, start, end);
    }

    @GetMapping("/featured")
    public List<ShopCard> featured(@RequestParam(defaultValue = "8") int limit) { return rentals.featured(limit); }

    @GetMapping("/shops/{id}")
    public ShopCard shop(@PathVariable long id, @RequestParam(required = false) String start, @RequestParam(required = false) String end) {
        return rentals.shop(id, start, end);
    }

    @GetMapping("/vehicles/{id}/quote")
    public QuoteView quote(@PathVariable long id, @RequestParam(required = false) String start,
                           @RequestParam(required = false) String end, @RequestParam(required = false) Integer units) {
        return rentals.quote(id, start, end, units);
    }

    @PostMapping("/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    public RentalBookingView book(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody BookRequest r) { return rentals.book(u, r); }

    @GetMapping("/bookings")
    public List<RentalBookingView> mine(@AuthenticationPrincipal AuthUser u) { return rentals.mine(u); }

    @GetMapping("/bookings/{id}")
    public RentalBookingView get(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return rentals.get(u, id); }

    @PostMapping("/bookings/{id}/cancel")
    public RentalBookingView cancel(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return rentals.cancel(u, id); }
}
