package com.travvy.stay;

import com.travvy.security.AuthUser;
import com.travvy.stay.StayDto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** Console for hotel, homestay and hostel partners. Every call is limited to the partner's own properties. */
@RestController
@RequestMapping("/api/hotel-partner")
public class HotelPartnerController {
    private final StayService stays;

    public HotelPartnerController(StayService stays) { this.stays = stays; }

    @GetMapping("/dashboard")
    public Dashboard dashboard(@AuthenticationPrincipal AuthUser u) { return stays.dashboard(u); }

    @GetMapping("/hotels/{id}")
    public PartnerHotel hotel(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return stays.partnerHotel(u, id); }

    @PostMapping("/hotels")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> createHotel(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody HotelForm f) {
        return Map.of("id", stays.createHotel(u, f));
    }

    @PutMapping("/hotels/{id}")
    public Map<String, Long> updateHotel(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody HotelForm f) {
        stays.updateHotel(u, id, f);
        return Map.of("id", id);
    }

    @PostMapping("/hotels/{id}/toggle")
    public Map<String, Boolean> toggleHotel(@AuthenticationPrincipal AuthUser u, @PathVariable long id) {
        return Map.of("active", stays.toggleHotel(u, id));
    }

    @GetMapping("/rooms/{id}")
    public PartnerRoom room(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return stays.room(u, id); }

    @PostMapping("/hotels/{id}/rooms")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> createRoom(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody RoomForm f) {
        return Map.of("id", stays.createRoom(u, id, f));
    }

    @PutMapping("/rooms/{id}")
    public Map<String, Long> updateRoom(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody RoomForm f) {
        stays.updateRoom(u, id, f);
        return Map.of("id", id);
    }

    @PostMapping("/rooms/{id}/toggle")
    public Map<String, Boolean> toggleRoom(@AuthenticationPrincipal AuthUser u, @PathVariable long id) {
        return Map.of("active", stays.toggleRoom(u, id));
    }

    @PutMapping("/bookings/{id}/status")
    public StayBookingView status(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody StatusRequest r) {
        return stays.setStatus(u, id, r.status());
    }
}
