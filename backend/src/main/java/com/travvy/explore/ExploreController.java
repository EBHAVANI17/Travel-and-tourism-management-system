package com.travvy.explore;

import com.travvy.explore.ExploreDto.*;
import org.springframework.web.bind.annotation.*;

/**
 * Public Explore nearby API. The traveller's position arrives as query parameters, is used for this
 * request only and is never stored or logged.
 */
@RestController
@RequestMapping("/api/explore")
public class ExploreController {
    private final ExploreService explore;

    public ExploreController(ExploreService explore) { this.explore = explore; }

    @GetMapping("/meta")
    public Meta meta() { return explore.meta(); }

    @GetMapping("/nearby")
    public NearbyResult nearby(@RequestParam(required = false) Double lat, @RequestParam(required = false) Double lng,
                               @RequestParam(required = false) Double radiusKm, @RequestParam(required = false) String category,
                               @RequestParam(required = false) String q, @RequestParam(required = false) Integer people,
                               @RequestParam(required = false) Integer limit) {
        return explore.nearby(new ExploreService.Query(lat, lng, radiusKm, category, q, people, limit));
    }

    @GetMapping("/places/{id}")
    public PlaceDetail place(@PathVariable long id, @RequestParam(required = false) Double lat,
                             @RequestParam(required = false) Double lng, @RequestParam(required = false) Integer people) {
        return explore.detail(id, lat, lng, people);
    }
}
