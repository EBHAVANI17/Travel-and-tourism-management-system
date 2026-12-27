package com.travvy.stay;

import com.travvy.stay.StayDto.AdminHotel;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Admin: review hotels and homestays and mark them verified. (Path is ADMIN-only in SecurityConfig.) */
@RestController
@RequestMapping("/api/admin/stays")
public class AdminStayController {
    private final StayService stays;

    public AdminStayController(StayService stays) { this.stays = stays; }

    @GetMapping("/hotels")
    public List<AdminHotel> hotels() { return stays.adminHotels(); }

    @PostMapping("/hotels/{id}/verify")
    public Map<String, Boolean> verify(@PathVariable long id) { return Map.of("verified", stays.toggleVerified(id)); }
}
