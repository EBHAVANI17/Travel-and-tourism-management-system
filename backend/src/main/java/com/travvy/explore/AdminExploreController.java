package com.travvy.explore;

import com.travvy.domain.FareRule;
import com.travvy.domain.Place;
import com.travvy.explore.ExploreDto.*;
import com.travvy.repo.FareRuleRepository;
import com.travvy.repo.PlaceRepository;
import com.travvy.web.ApiException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Admin curation of places and fare rules (ADMIN role only, see SecurityConfig). */
@RestController
@RequestMapping("/api/admin")
@Transactional
public class AdminExploreController {
    private final PlaceRepository places;
    private final FareRuleRepository fares;

    public AdminExploreController(PlaceRepository places, FareRuleRepository fares) {
        this.places = places;
        this.fares = fares;
    }

    @GetMapping("/places")
    public List<AdminPlace> places() { return places.findBySourceOrderByCityAscNameAsc("TRAVVY").stream().map(AdminPlace::of).toList(); }

    @GetMapping("/places/{id}")
    public PlaceForm place(@PathVariable long id) { return PlaceForm.of(find(id)); }

    @PostMapping("/places")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> create(@Valid @RequestBody PlaceForm f) {
        Place p = new Place();
        apply(p, f);
        return Map.of("id", places.save(p).getId());
    }

    @PutMapping("/places/{id}")
    public Map<String, Long> update(@PathVariable long id, @Valid @RequestBody PlaceForm f) {
        Place p = find(id);
        apply(p, f);
        return Map.of("id", p.getId());
    }

    @PostMapping("/places/{id}/toggle")
    public Map<String, Boolean> toggle(@PathVariable long id) {
        Place p = find(id);
        p.setActive(!p.isActive());
        return Map.of("active", p.isActive());
    }

    @GetMapping("/fares")
    public List<FareView> fares() { return fares.findAllByOrderByCityAscIdAsc().stream().map(FareView::of).toList(); }

    @PutMapping("/fares/{id}")
    public FareView updateFare(@PathVariable long id, @Valid @RequestBody FareForm f) {
        FareRule r = fares.findById(id).orElseThrow(ApiException::notFound);
        if (f.maxKm() != null && f.maxKm().compareTo(f.minKm()) <= 0) throw ApiException.bad("Maximum distance must be more than the minimum.");
        r.setLabel(f.label().trim());
        r.setBaseFare(f.baseFare()); r.setBaseKm(f.baseKm()); r.setPerKm(f.perKm()); r.setMaxFare(f.maxFare());
        r.setAvgKmh(f.avgKmh()); r.setMinKm(f.minKm()); r.setMaxKm(f.maxKm()); r.setSeats(f.seats());
        r.setNotes(blank(f.notes())); r.setActive(f.active());
        fares.flush();
        return FareView.of(r);
    }

    private Place find(long id) { return places.findById(id).orElseThrow(ApiException::notFound); }

    private static void apply(Place p, PlaceForm f) {
        p.setCity(f.city().trim()); p.setName(f.name().trim()); p.setCategory(f.category()); p.setSummary(f.summary().trim());
        p.setDescription(blank(f.description())); p.setLat(f.lat()); p.setLng(f.lng()); p.setAddress(blank(f.address()));
        p.setOpenHours(blank(f.openHours())); p.setEntryFee(blank(f.entryFee())); p.setTips(blank(f.tips()));
        p.setVisitMins(f.visitMins()); p.setStartPoint(f.startPoint());
        if (f.active() != null) p.setActive(f.active());
    }

    private static String blank(String s) { return s == null || s.isBlank() ? null : s.trim(); }
}
