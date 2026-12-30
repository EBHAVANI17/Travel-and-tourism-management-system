package com.travvy.explore;

import com.travvy.explore.ExploreDto.*;
import java.util.List;
import org.springframework.web.bind.annotation.*;

/**
 * Public Explore nearby API. The traveller's position arrives as query parameters, is used for this
 * request only and is never stored or logged.
 */
@RestController
@RequestMapping("/api/explore")
public class ExploreController {
    private final ExploreService explore;

    private final LivePlaces live;
    private final Directions directions;

    public ExploreController(ExploreService explore, LivePlaces live, Directions directions) {
        this.explore = explore;
        this.live = live;
        this.directions = directions;
    }

    @GetMapping("/meta")
    public Meta meta() { return explore.meta(); }

    @GetMapping("/nearby")
    public NearbyResult nearby(@RequestParam(required = false) Double lat, @RequestParam(required = false) Double lng,
                               @RequestParam(required = false) Double radiusKm, @RequestParam(required = false) String category,
                               @RequestParam(required = false) String q, @RequestParam(required = false) Integer people,
                               @RequestParam(required = false) Integer limit) {
        var query = new ExploreService.Query(lat, lng, radiusKm, category, q, people, limit);
        return explore.nearby(query, live.prepare(lat, lng));
    }

    @GetMapping("/search")
    public List<Spot> search(@RequestParam(required = false) String q) { return explore.search(q); }

    @GetMapping("/route")
    public TravelAdvisor.Plan route(@RequestParam(required = false) Double fromLat, @RequestParam(required = false) Double fromLng,
                                    @RequestParam(required = false) Double toLat, @RequestParam(required = false) Double toLng,
                                    @RequestParam(required = false) Integer people) {
        return explore.route(fromLat, fromLng, toLat, toLng, people);
    }

    /** The street route and its turns, for the directions page. */
    @GetMapping("/directions")
    public Directions.Route directions(@RequestParam(required = false) Double fromLat, @RequestParam(required = false) Double fromLng,
                                       @RequestParam(required = false) Double toLat, @RequestParam(required = false) Double toLng,
                                       @RequestParam(defaultValue = "CAR") String mode) {
        return directions.route(fromLat, fromLng, toLat, toLng, mode);
    }

    @GetMapping("/places/{id}")
    public PlaceDetail place(@PathVariable long id, @RequestParam(required = false) Double lat,
                             @RequestParam(required = false) Double lng, @RequestParam(required = false) Integer people) {
        return explore.detail(id, lat, lng, people);
    }
}
