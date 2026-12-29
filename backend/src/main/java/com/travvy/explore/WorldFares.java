package com.travvy.explore;

import com.travvy.domain.FareRule;
import com.travvy.domain.TravelMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Rough local travel prices by country, in local currency, for places without their own fare rules.
 * Typical big-city taxi or ride-app prices and a single metro ticket; always shown as estimates.
 * Countries not listed get travel times without prices, rather than a made-up number.
 */
final class WorldFares {
    private WorldFares() {}

    private record Local(String currency, double cabBase, double cabPerKm, double ticket) {}

    private static Local l(String c, double base, double km, double ticket) { return new Local(c, base, km, ticket); }

    private static final Map<String, Local> BY_COUNTRY = Map.ofEntries(
            Map.entry("IN", l("INR", 60, 20, 30)), Map.entry("LK", l("LKR", 120, 110, 50)), Map.entry("NP", l("NPR", 100, 60, 30)),
            Map.entry("BD", l("BDT", 60, 30, 40)), Map.entry("AE", l("AED", 12, 2.3, 5)), Map.entry("QA", l("QAR", 10, 1.9, 2)),
            Map.entry("SA", l("SAR", 10, 2.2, 4)), Map.entry("TR", l("TRY", 60, 40, 30)), Map.entry("EG", l("EGP", 20, 10, 15)),
            Map.entry("JP", l("JPY", 500, 400, 200)), Map.entry("KR", l("KRW", 4800, 1000, 1500)), Map.entry("CN", l("CNY", 13, 2.6, 4)),
            Map.entry("HK", l("HKD", 27, 10, 12)), Map.entry("TW", l("TWD", 85, 25, 25)), Map.entry("SG", l("SGD", 4.5, 1, 2)),
            Map.entry("MY", l("MYR", 5, 1.5, 3)), Map.entry("TH", l("THB", 40, 8, 35)), Map.entry("VN", l("VND", 15000, 14000, 12000)),
            Map.entry("ID", l("IDR", 10000, 5500, 10000)), Map.entry("PH", l("PHP", 50, 16, 25)),
            Map.entry("GB", l("GBP", 4, 2, 3)), Map.entry("IE", l("EUR", 4.5, 1.7, 2.5)), Map.entry("FR", l("EUR", 4, 1.8, 2.5)),
            Map.entry("DE", l("EUR", 4.5, 2.4, 3.5)), Map.entry("IT", l("EUR", 4, 1.6, 2)), Map.entry("ES", l("EUR", 3, 1.4, 2.5)),
            Map.entry("PT", l("EUR", 3.5, 1, 2)), Map.entry("NL", l("EUR", 4, 2.6, 3.5)), Map.entry("BE", l("EUR", 3, 2.3, 2.5)),
            Map.entry("AT", l("EUR", 4.5, 1.8, 3)), Map.entry("GR", l("EUR", 2, 1.1, 1.5)), Map.entry("FI", l("EUR", 6, 1.5, 3.5)),
            Map.entry("CH", l("CHF", 7, 4, 4)), Map.entry("SE", l("SEK", 55, 17, 43)), Map.entry("NO", l("NOK", 100, 20, 45)),
            Map.entry("DK", l("DKK", 45, 17, 24)), Map.entry("PL", l("PLN", 9, 3.5, 5)), Map.entry("CZ", l("CZK", 60, 32, 40)),
            Map.entry("HU", l("HUF", 1100, 440, 450)), Map.entry("US", l("USD", 5, 2, 3)), Map.entry("CA", l("CAD", 5, 2, 3.5)),
            Map.entry("MX", l("MXN", 25, 12, 7)), Map.entry("BR", l("BRL", 6, 3, 6)), Map.entry("PE", l("PEN", 6, 2, 2)),
            Map.entry("CL", l("CLP", 1500, 800, 800)), Map.entry("CO", l("COP", 5000, 2500, 3200)),
            Map.entry("AU", l("AUD", 5, 2.4, 4)), Map.entry("NZ", l("NZD", 4, 3, 3)), Map.entry("ZA", l("ZAR", 15, 12, 25)),
            Map.entry("KE", l("KES", 150, 55, 50)), Map.entry("TZ", l("TZS", 3000, 1500, 750)), Map.entry("MA", l("MAD", 7, 6, 8)));

    private static final Set<String> TUK_TUKS = Set.of("IN", "LK", "BD", "NP", "PK", "TH", "KH");

    static String currency(String country) { return BY_COUNTRY.containsKey(country) ? BY_COUNTRY.get(country).currency() : null; }

    static List<FareRule> rules(String country) {
        List<FareRule> r = new ArrayList<>();
        r.add(note(new FareRule("", TravelMode.WALK, "Walk", 0, 0, 0, null, 4.5, 0, 2.5, 99, false), "Check the route on the map before you set off."));
        Local p = BY_COUNTRY.get(country);
        double base = p == null ? 0 : p.cabBase(), km = p == null ? 0 : p.cabPerKm(), ticket = p == null ? 0 : p.ticket();
        r.add(note(new FareRule("", TravelMode.METRO, "Metro or train", ticket, 0, 0, null, 32, 2, null, 99, false), "Ticket prices depend on the city and distance. Day passes can cost less."));
        if (TUK_TUKS.contains(country))
            r.add(note(new FareRule("", TravelMode.AUTO, country.equals("IN") ? "Auto-rickshaw" : "Tuk-tuk", base * 0.6, 1.5, km * 0.75, null, 18, 0.8, 12d, 3, false), "Agree the fare first, or use the meter or an app."));
        r.add(note(new FareRule("", TravelMode.CAB, "Taxi or ride app", base, 0, km, null, 22, 1.2, null, 4, false), "Use a licensed taxi or a ride app. Prices rise at busy times."));
        return r;
    }

    private static FareRule note(FareRule r, String n) { r.setNotes(n); return r; }
}
