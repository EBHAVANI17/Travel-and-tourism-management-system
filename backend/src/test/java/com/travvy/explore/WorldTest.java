package com.travvy.explore;

import static org.junit.jupiter.api.Assertions.*;

import com.travvy.domain.PlaceCategory;
import com.travvy.domain.TravelMode;
import org.junit.jupiter.api.Test;

/** Finding cities, prices and routes anywhere in the world, and reading OpenStreetMap answers. No network. */
class WorldTest {
    private static final WorldCities CITIES = new WorldCities();

    private static String first(String q) { return CITIES.search(q, 5).get(0).label(); }

    @Test void findsCitiesByNameCountryAliasAndAccent() {
        assertEquals("Paris, France", first("paris"));
        assertEquals("Paris, United States", first("Paris, United States"));
        assertEquals("Paris, France", first("paris fr"));
        assertEquals("Zürich, Switzerland", first("zurich"));
        assertEquals("Bengaluru, India", first("Bangalore"));
        assertEquals("New York City, United States", first("new york"));
        assertEquals("Rio de Janeiro, Brazil", first("rio de j"));
        assertTrue(CITIES.search("x", 5).isEmpty());
        assertTrue(CITIES.search("zzzzqqq", 5).isEmpty());
    }

    @Test void nearestCityGivesTheCountry() {
        assertEquals("JP", CITIES.nearest(35.6595, 139.7005).countryCode());
        assertEquals("KE", CITIES.nearest(-1.29, 36.82).countryCode());
        assertNull(CITIES.nearest(-50, -130)); // South Pacific
    }

    @Test void localPricesAreInLocalMoney() {
        var plan = TravelAdvisor.plan(4, 2, WorldFares.rules("FR"), null, null, WorldFares.currency("FR"));
        assertEquals("EUR", plan.currency());
        var cab = plan.options().stream().filter(o -> o.mode() == TravelMode.CAB).findFirst().orElseThrow();
        assertTrue(cab.fareMin() >= 10 && cab.fareMax() <= 25, cab.toString());
        assertTrue(plan.options().stream().noneMatch(o -> o.mode() == TravelMode.AUTO));
    }

    @Test void unknownPricesAreNotInvented() {
        assertNull(WorldFares.currency("IS"));
        var plan = TravelAdvisor.plan(4, 2, WorldFares.rules("IS"), null, null, null);
        assertTrue(plan.options().stream().allMatch(o -> o.fareMax() == 0));
    }

    @Test void betweenCitiesItSuggestsTrainsAndFlights() {
        var blrToParis = TravelAdvisor.plan(7850, 2, WorldFares.rules("FR"), null, null, "EUR");
        assertEquals(TravelMode.FLIGHT, blrToParis.recommended());
        assertEquals(1, blrToParis.options().size());
        var shorter = TravelAdvisor.plan(200, 5, WorldFares.rules("FR"), null, null, "EUR");
        assertEquals(TravelMode.TRAIN, shorter.recommended());
        assertEquals(2, shorter.options().get(0).vehicles()); // five people need two cars
    }

    @Test void readsOpenStreetMapAnswers() throws Exception {
        var live = new LivePlaces(null, CITIES, null, null, "");
        var found = live.parse("""
            {"elements":[
              {"type":"way","id":5013364,"center":{"lat":48.8583,"lon":2.2945},"tags":{"name":"Tour Eiffel","name:en":"Eiffel Tower","tourism":"attraction","fee":"yes","opening_hours":"09:30-23:45"}},
              {"type":"node","id":7,"lat":48.85,"lon":2.29,"tags":{"name":"Bir-Hakeim","railway":"station","station":"subway"}},
              {"type":"node","id":8,"lat":48.86,"lon":2.30,"tags":{"name":"Chez Test","amenity":"restaurant","cuisine":"french;wine_bar","addr:street":"Rue X","addr:housenumber":"5"}},
              {"type":"node","id":8,"lat":48.86,"lon":2.30,"tags":{"name":"Duplicate","amenity":"restaurant"}},
              {"type":"node","id":9,"lat":48.86,"lon":2.30,"tags":{"amenity":"restaurant"}}]}""");
        assertEquals(3, found.size());
        assertEquals("Eiffel Tower", found.get(0).getName());
        assertEquals("Ticket needed", found.get(0).getEntryFee());
        assertEquals("FR", found.get(0).getCountry());
        assertTrue(ExploreService.isMetroStation(found.get(1)));
        assertEquals("French restaurant", found.get(2).getSummary());
        assertEquals("5 Rue X", found.get(2).getAddress());
        assertEquals(PlaceCategory.FOOD, found.get(2).getCategory());
    }

    @Test void aFailedLookupIsNotAnEmptyPlace() {
        var live = new LivePlaces(null, CITIES, null, null, "");
        assertThrows(Exception.class, () -> live.parse("<html>busy</html>"));
        assertThrows(Exception.class, () -> live.parse("{\"elements\":[],\"remark\":\"runtime error: Query timed out\"}"));
    }
}
