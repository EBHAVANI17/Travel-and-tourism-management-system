package com.travvy.rental;

import com.travvy.rental.RentalDto.*;
import com.travvy.security.AuthUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** Console for vehicle rental partners. Every call is limited to the partner's own shops. */
@RestController
@RequestMapping("/api/rental-partner")
public class RentalPartnerController {
    private final RentalService rentals;

    public RentalPartnerController(RentalService rentals) { this.rentals = rentals; }

    @GetMapping("/dashboard")
    public Dashboard dashboard(@AuthenticationPrincipal AuthUser u) { return rentals.dashboard(u); }

    @GetMapping("/shops/{id}")
    public PartnerShop shop(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return rentals.partnerShop(u, id); }

    @PostMapping("/shops")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> createShop(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody ShopForm f) {
        return Map.of("id", rentals.createShop(u, f));
    }

    @PutMapping("/shops/{id}")
    public Map<String, Long> updateShop(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody ShopForm f) {
        rentals.updateShop(u, id, f);
        return Map.of("id", id);
    }

    @PostMapping("/shops/{id}/toggle")
    public Map<String, Boolean> toggleShop(@AuthenticationPrincipal AuthUser u, @PathVariable long id) {
        return Map.of("active", rentals.toggleShop(u, id));
    }

    @GetMapping("/vehicles/{id}")
    public PartnerVehicle vehicle(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return rentals.vehicle(u, id); }

    @PostMapping("/shops/{id}/vehicles")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> createVehicle(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody VehicleForm f) {
        return Map.of("id", rentals.createVehicle(u, id, f));
    }

    @PutMapping("/vehicles/{id}")
    public Map<String, Long> updateVehicle(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody VehicleForm f) {
        rentals.updateVehicle(u, id, f);
        return Map.of("id", id);
    }

    @PostMapping("/vehicles/{id}/toggle")
    public Map<String, Boolean> toggleVehicle(@AuthenticationPrincipal AuthUser u, @PathVariable long id) {
        return Map.of("active", rentals.toggleVehicle(u, id));
    }

    @PutMapping("/bookings/{id}/status")
    public RentalBookingView status(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody StatusRequest r) {
        return rentals.setStatus(u, id, r.status());
    }
}
