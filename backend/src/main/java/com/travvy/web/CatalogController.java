package com.travvy.web;

import com.travvy.domain.Inquiry;
import com.travvy.repo.InquiryRepository;
import com.travvy.security.AuthUser;
import com.travvy.service.CatalogService;
import com.travvy.service.PartnerService;
import com.travvy.web.Dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CatalogController {
    private final CatalogService catalog;
    private final InquiryRepository inquiries;

    public CatalogController(CatalogService catalog, InquiryRepository inquiries) {
        this.catalog = catalog;
        this.inquiries = inquiries;
    }

    @GetMapping("/packages")
    public List<PackageCard> search(@RequestParam(required = false) String q,
                                    @RequestParam(required = false) String from,
                                    @RequestParam(required = false) String category,
                                    @RequestParam(required = false) BigDecimal maxPrice,
                                    @RequestParam(required = false) Integer maxDays,
                                    @RequestParam(required = false) LocalDate date,
                                    @RequestParam(required = false) Integer people,
                                    @RequestParam(required = false) String sort) {
        return catalog.search(new CatalogService.Search(q, from, category, maxPrice, maxDays, date, people, sort));
    }

    @GetMapping("/packages/{id}")
    public PackageDetail detail(@PathVariable long id, @AuthenticationPrincipal AuthUser u) { return catalog.detail(id, u); }

    @PostMapping("/packages/{id}/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewView review(@PathVariable long id, @AuthenticationPrincipal AuthUser u, @Valid @RequestBody ReviewRequest r) {
        return catalog.addReview(id, u, r);
    }

    /** Everything the landing page needs in one call. */
    @GetMapping("/meta/home")
    public Map<String, Object> home() {
        return Map.of("featured", catalog.featured(6), "categories", catalog.categories(),
                "stats", catalog.stats(), "testimonials", catalog.testimonials(12));
    }

    @GetMapping("/meta/categories")
    public Map<String, List<String>> categories() {
        return Map.of("active", catalog.categories(), "all", PartnerService.CATEGORIES);
    }

    @PostMapping("/inquiries")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> inquiry(@Valid @RequestBody InquiryRequest r) {
        inquiries.save(new Inquiry(r.name().trim(), r.email().trim(), r.message().trim()));
        return Map.of("message", "Thanks! A Travvy travel expert will reply within 24 hours.");
    }
}
