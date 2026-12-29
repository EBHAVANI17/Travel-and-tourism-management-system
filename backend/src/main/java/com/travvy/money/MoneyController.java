package com.travvy.money;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@RestController
public class MoneyController {
    private final FxRates fx;

    public MoneyController(FxRates fx) { this.fx = fx; }

    /** Rates for showing prices in another currency. Empty when none are recent enough. */
    @GetMapping("/api/meta/currencies")
    public ResponseEntity<FxRates.Rates> currencies() {
        FxRates.Rates r = fx.latest();
        return ResponseEntity.ok().cacheControl(r.rates().isEmpty() ? CacheControl.noStore() : CacheControl.maxAge(Duration.ofHours(1)).cachePublic()).body(r);
    }
}
