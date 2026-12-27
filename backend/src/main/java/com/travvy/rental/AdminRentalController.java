package com.travvy.rental;

import com.travvy.rental.RentalDto.AdminShop;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Admin: review rental shops and mark them verified. (Path is ADMIN-only in SecurityConfig.) */
@RestController
@RequestMapping("/api/admin/rentals")
public class AdminRentalController {
    private final RentalService rentals;

    public AdminRentalController(RentalService rentals) { this.rentals = rentals; }

    @GetMapping("/shops")
    public List<AdminShop> shops() { return rentals.adminShops(); }

    @PostMapping("/shops/{id}/verify")
    public Map<String, Boolean> verify(@PathVariable long id) { return Map.of("verified", rentals.toggleVerified(id)); }
}
