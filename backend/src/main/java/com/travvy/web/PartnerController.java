package com.travvy.web;

import com.travvy.security.AuthUser;
import com.travvy.service.PartnerService;
import com.travvy.web.Dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/partner")
public class PartnerController {
    private final PartnerService partner;

    public PartnerController(PartnerService partner) { this.partner = partner; }

    @GetMapping("/dashboard")
    public Dashboard dashboard(@AuthenticationPrincipal AuthUser u) { return partner.dashboard(u); }

    @GetMapping("/packages/{id}")
    public PackageForm form(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return partner.form(u, id); }

    @PostMapping("/packages")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> create(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody PackageForm f) {
        return Map.of("id", partner.create(u, f));
    }

    @PutMapping("/packages/{id}")
    public Map<String, Long> update(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody PackageForm f) {
        partner.update(u, id, f);
        return Map.of("id", id);
    }

    @PostMapping("/packages/{id}/toggle")
    public Map<String, Boolean> toggle(@AuthenticationPrincipal AuthUser u, @PathVariable long id) {
        return Map.of("active", partner.toggle(u, id));
    }

    @PostMapping("/bookings/{id}/status")
    public BookingView status(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody StatusRequest r) {
        return partner.setStatus(u, id, r.status());
    }
}
