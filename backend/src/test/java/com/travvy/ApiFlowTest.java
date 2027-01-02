package com.travvy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import com.travvy.notify.Notification;
import com.travvy.notify.NotificationRepository;
import com.travvy.notify.NotificationWorker;
import com.travvy.payment.Hmac;
import com.travvy.payment.PaymentService;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.context.annotation.Bean;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** End-to-end API flows against a real PostgreSQL test database (reset before the run). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class ApiFlowTest {

    @TestConfiguration
    static class CleanDb {
        @Bean
        FlywayMigrationStrategy cleanThenMigrate() {
            return (Flyway f) -> { f.clean(); f.migrate(); };
        }
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired NotificationRepository outbox;
    @Autowired NotificationWorker notificationWorker;
    @Autowired PaymentService paymentService;

    private static final String FUTURE = LocalDate.now().plusDays(40).toString();

    private Cookie login(String login) throws Exception { return login(login, "Demo@1234"); }

    private Cookie login(String login, String password) throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"login\":\"" + login + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andExpect(header().string("Set-Cookie", allOf(containsString("HttpOnly"), containsString("SameSite=Lax"))))
                .andReturn();
        return r.getResponse().getCookie("travvy_session");
    }

    private MockHttpServletRequestBuilder jsonPost(String url, Cookie c, String body) {
        var b = post(url).contentType(MediaType.APPLICATION_JSON).content(body);
        return c == null ? b : b.cookie(c);
    }

    @Test @Order(1)
    void publicCatalogue() throws Exception {
        mvc.perform(get("/api/meta/home")).andExpect(status().isOk())
                .andExpect(jsonPath("$.featured", hasSize(6)))
                .andExpect(jsonPath("$.stats.packages").value(16))
                .andExpect(jsonPath("$.testimonials[0].authorName").value("Asha Traveller"));

        // search by travel date and group size: every demo trip runs next week, none in 2001, none takes 500 people
        String nextWeek = java.time.LocalDate.now().plusDays(7).toString();
        mvc.perform(get("/api/packages").param("date", nextWeek).param("people", "2")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(16));
        mvc.perform(get("/api/packages").param("date", "2001-01-01")).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/packages").param("people", "500")).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/packages").param("date", "not-a-date")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/packages").param("category", "Heritage"))
                .andExpect(jsonPath("$[*].name", containsInAnyOrder("Royal Rajasthan Circuit", "Kyoto Two-Day Temple Walk")));
        mvc.perform(get("/api/packages").param("maxPrice", "10000"))
                .andExpect(jsonPath("$[*].name", contains("Gokarna Coastal Trek")));
        mvc.perform(get("/api/packages").param("q", "kerala").param("sort", "price_asc"))
                .andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(get("/api/packages/2")).andExpect(status().isOk())
                .andExpect(jsonPath("$.itinerary", hasSize(6))).andExpect(jsonPath("$.canReview").doesNotExist());
        mvc.perform(get("/api/packages/999")).andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("Not found."));
    }

    @Test @Order(2)
    void authRules() throws Exception {
        mvc.perform(get("/api/bookings")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me")).andExpect(status().isNoContent());
        mvc.perform(jsonPost("/api/auth/login", null, "{\"login\":\"asha\",\"password\":\"nope\"}")).andExpect(status().isUnauthorized());
        // cross-site form posts are blocked
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_FORM_URLENCODED).content("login=asha&password=Demo@1234"))
                .andExpect(status().isForbidden());
        mvc.perform(jsonPost("/api/auth/login", null, "{\"login\":\"asha\",\"password\":\"Demo@1234\"}").header("Origin", "https://evil.example"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/auth/me").cookie(new Cookie("travvy_session", "forged.token.value"))).andExpect(status().isNoContent());
    }

    @Test @Order(3)
    void register() throws Exception {
        mvc.perform(jsonPost("/api/auth/register", null,
                        "{\"fullName\":\"Ravi K\",\"username\":\"ravi\",\"email\":\"Ravi@Example.com\",\"password\":\"Secret123\",\"accountType\":\"ADMIN\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("TRAVELER")).andExpect(jsonPath("$.email").value("ravi@example.com"));
        mvc.perform(jsonPost("/api/auth/register", null,
                        "{\"fullName\":\"Dup\",\"username\":\"ASHA\",\"email\":\"x@example.com\",\"password\":\"Secret123\"}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("That username is already taken."));
        mvc.perform(jsonPost("/api/auth/register", null,
                        "{\"fullName\":\"Weak\",\"username\":\"weak\",\"email\":\"w@example.com\",\"password\":\"password\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(jsonPost("/api/auth/register", null,
                        "{\"fullName\":\"Agent\",\"username\":\"agent\",\"email\":\"a@example.com\",\"password\":\"Secret123\",\"accountType\":\"AGENCY\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("Please enter your agency name."));
    }

    @Test @Order(4)
    void travellerBookingLifecycle() throws Exception {
        Cookie asha = login("asha");
        mvc.perform(get("/api/auth/me").cookie(asha)).andExpect(jsonPath("$.username").value("asha"));

        mvc.perform(jsonPost("/api/bookings", asha, "{\"packageId\":2,\"travelDate\":\"2020-01-01\",\"travelers\":2,\"phone\":\"9876543210\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(jsonPost("/api/bookings", asha, "{\"packageId\":2,\"travelDate\":\"" + FUTURE + "\",\"travelers\":50,\"phone\":\"9876543210\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("up to 12")));

        MvcResult r = mvc.perform(jsonPost("/api/bookings", asha,
                        "{\"packageId\":2,\"travelDate\":\"" + FUTURE + "\",\"travelers\":3,\"phone\":\"9876543210\",\"specialRequests\":\"Veg meals\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalAmount").value(82497.00))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.reference", startsWith("TRV-"))).andReturn();
        long id = json.readTree(r.getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(get("/api/packages/2").cookie(asha)).andExpect(jsonPath("$.canReview").value(true));
        mvc.perform(jsonPost("/api/packages/2/reviews", asha, "{\"rating\":4,\"comment\":\"Lovely houseboat and great food.\"}"))
                .andExpect(status().isCreated());
        mvc.perform(jsonPost("/api/packages/2/reviews", asha, "{\"rating\":5,\"comment\":\"Second review attempt here.\"}"))
                .andExpect(status().isConflict());
        mvc.perform(get("/api/packages/2")).andExpect(jsonPath("$.ratingAvg").value(4.33)).andExpect(jsonPath("$.ratingCount").value(3));

        // another traveller cannot see or cancel it, and cannot review without booking
        Cookie ravi = login("ravi", "Secret123");
        mvc.perform(get("/api/bookings/" + id).cookie(ravi)).andExpect(status().isNotFound());
        mvc.perform(post("/api/bookings/" + id + "/cancel").cookie(ravi)).andExpect(status().isNotFound());
        mvc.perform(jsonPost("/api/packages/1/reviews", ravi, "{\"rating\":1,\"comment\":\"Never went but angry.\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/partner/dashboard").cookie(ravi)).andExpect(status().isForbidden());

        mvc.perform(get("/api/bookings").cookie(asha)).andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(post("/api/bookings/" + id + "/cancel").cookie(asha)).andExpect(jsonPath("$.status").value("CANCELLED"));
        mvc.perform(post("/api/bookings/" + id + "/cancel").cookie(asha)).andExpect(status().isConflict());
    }

    @Test @Order(5)
    void partnerConsole() throws Exception {
        Cookie agency = login("coastal");
        mvc.perform(get("/api/partner/dashboard").cookie(agency)).andExpect(status().isOk())
                .andExpect(jsonPath("$.packages", hasSize(12)))
                .andExpect(jsonPath("$.bookings[0].customerName").value("Asha Traveller"));

        String form = """
            {"name":"Hampi Ruins Walk","location":"Karnataka","category":"Heritage","summary":"Boulders, temples and coracle rides.",
             "description":"Explore the UNESCO-listed ruins of Vijayanagara with an expert historian guide.",
             "itinerary":"Day 1: Virupaksha temple\\nDay 2: Vittala temple","price":12999,"durationDays":3,"maxGroup":10,
             "availableFrom":"2026-01-01","availableTo":"2027-12-31","imageUrl":"%s","featured":true}""";
        mvc.perform(jsonPost("/api/partner/packages", agency, form.formatted("javascript:alert(1)"))).andExpect(status().isBadRequest());
        MvcResult r = mvc.perform(jsonPost("/api/partner/packages", agency, form.formatted("https://images.unsplash.com/photo-1599661046289-e31897846e41")))
                .andExpect(status().isCreated()).andReturn();
        long id = json.readTree(r.getResponse().getContentAsString()).get("id").asLong();
        JsonNode created = json.readTree(mvc.perform(get("/api/packages/" + id)).andReturn().getResponse().getContentAsString());
        Assertions.assertEquals("Coastal Trails Co", created.get("agencyName").asText());
        mvc.perform(get("/api/partner/packages/" + id).cookie(agency)).andExpect(jsonPath("$.featured").value(false)); // only admins feature

        mvc.perform(post("/api/partner/packages/" + id + "/toggle").cookie(agency)).andExpect(jsonPath("$.active").value(false));
        mvc.perform(get("/api/packages/" + id)).andExpect(status().isNotFound());
        mvc.perform(get("/api/packages/" + id).cookie(agency)).andExpect(status().isOk());

        mvc.perform(jsonPost("/api/partner/bookings/1/status", agency, "{\"status\":\"CONFIRMED\"}")).andExpect(jsonPath("$.status").value("CONFIRMED"));
        mvc.perform(jsonPost("/api/partner/bookings/1/status", agency, "{\"status\":\"HACKED\"}")).andExpect(status().isBadRequest());

        // a second agency cannot touch the first agency's package
        mvc.perform(jsonPost("/api/auth/register", null,
                "{\"fullName\":\"Other Agent\",\"username\":\"other\",\"email\":\"o@example.com\",\"password\":\"Secret123\",\"accountType\":\"AGENCY\",\"companyName\":\"Other Tours\"}"))
                .andExpect(status().isOk());
        Cookie other = mvc.perform(jsonPost("/api/auth/login", null, "{\"login\":\"other\",\"password\":\"Secret123\"}"))
                .andReturn().getResponse().getCookie("travvy_session");
        mvc.perform(post("/api/partner/packages/1/toggle").cookie(other)).andExpect(status().isNotFound());
        mvc.perform(get("/api/partner/dashboard").cookie(other)).andExpect(jsonPath("$.bookings", hasSize(0)));
    }

    @Test @Order(6)
    void inquiriesAndHealth() throws Exception {
        mvc.perform(jsonPost("/api/inquiries", null, "{\"name\":\"Meera\",\"email\":\"m@example.com\",\"message\":\"Family trip to Kerala in March\"}"))
                .andExpect(status().isCreated());
        mvc.perform(jsonPost("/api/inquiries", null, "{\"name\":\"Meera\",\"email\":\"bad\",\"message\":\"short\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
        mvc.perform(get("/api/unknown")).andExpect(status().isUnauthorized());
    }

    // ---------- Explore nearby (phase 2) ----------
    private static final String SOAP_FACTORY = "lat=13.0147&lng=77.5542";   // Sandal Soap Factory metro
    private static final String MAJESTIC = "lat=12.9757&lng=77.5728";       // Majestic metro

    private long placeId(String name) throws Exception {
        JsonNode list = json.readTree(mvc.perform(get("/api/admin/places").cookie(login("admin"))).andReturn().getResponse().getContentAsString());
        for (JsonNode n : list) if (n.get("name").asText().equals(name)) return n.get("id").asLong();
        throw new AssertionError("no place " + name);
    }

    @Test @Order(7)
    void exploreNearby() throws Exception {
        mvc.perform(get("/api/explore/meta"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cities", hasItem("Bengaluru")))
                .andExpect(jsonPath("$.startPoints[*].name", hasItem("Sandal Soap Factory Metro Station")));

        // the user's scenario: standing at Sandal Soap Factory
        String body = mvc.perform(get("/api/explore/nearby?" + SOAP_FACTORY + "&radiusKm=3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.results[*].place.name", hasItems("Orion Mall", "ISKCON Temple Bangalore", "Sri Mahalakshmi Temple")))
                .andExpect(jsonPath("$.results[*].place.name", not(hasItem("Sandal Soap Factory Metro Station")))) // you're already there
                .andReturn().getResponse().getContentAsString();
        double prev = 0;
        for (JsonNode r : json.readTree(body).get("results")) {
            double d = r.get("distanceKm").asDouble();
            Assertions.assertTrue(d >= prev && d <= 3, "sorted and within radius");
            prev = d;
            if (r.get("place").get("name").asText().equals("Orion Mall")) {
                Assertions.assertEquals("WALK", r.get("best").get("mode").asText());
                Assertions.assertTrue(d > 0.3 && d < 0.6, "Orion is ~400 m from the station");
            }
        }

        mvc.perform(get("/api/explore/nearby?" + SOAP_FACTORY + "&radiusKm=5&category=TEMPLE,MALL"))
                .andExpect(jsonPath("$.results[*].place.category", everyItem(anyOf(is("TEMPLE"), is("MALL")))))
                .andExpect(jsonPath("$.results[*].place.name", hasItem("Lulu Mall Bengaluru")));
        mvc.perform(get("/api/explore/nearby?" + SOAP_FACTORY + "&q=iskcon"))
                .andExpect(jsonPath("$.results[*].place.name", hasItem("ISKCON Temple Bangalore")))
                .andExpect(jsonPath("$.results[*].place.name", not(hasItem("Orion Mall"))));

        // Lulu Mall: ~4 km, no metro near it, so an auto for two and a cab for five
        long lulu = placeId("Lulu Mall Bengaluru");
        mvc.perform(get("/api/explore/places/" + lulu + "?" + SOAP_FACTORY))
                .andExpect(jsonPath("$.travel.recommended").value("AUTO"))
                .andExpect(jsonPath("$.travel.roadKm", greaterThan(4.0)))
                .andExpect(jsonPath("$.travel.options[?(@.mode=='AUTO')].fareMin", contains(greaterThan(80))))
                .andExpect(jsonPath("$.travel.options[*].mode", not(hasItem("WALK"))))
                .andExpect(jsonPath("$.travel.options[*].mode", not(hasItem("METRO"))));
        mvc.perform(get("/api/explore/places/" + lulu + "?" + SOAP_FACTORY + "&people=5"))
                .andExpect(jsonPath("$.travel.recommended").value("CAB"))
                .andExpect(jsonPath("$.travel.options[?(@.mode=='AUTO')].vehicles", contains(2)));

        // ISKCON from Majestic: both ends are near metro stations
        long iskcon = placeId("ISKCON Temple Bangalore");
        mvc.perform(get("/api/explore/places/" + iskcon + "?" + MAJESTIC))
                .andExpect(jsonPath("$.travel.recommended").value("METRO"))
                .andExpect(jsonPath("$.travel.options[?(@.mode=='METRO')].fromStation", contains(containsString("Majestic"))))
                .andExpect(jsonPath("$.travel.options[?(@.mode=='METRO')].toStation", contains("Mahalakshmi Metro Station")))
                .andExpect(jsonPath("$.around[*].place.name", hasItem("Orion Mall")))
                .andExpect(jsonPath("$.around[*].place.category", not(hasItem("TRANSIT"))));
        // without a position: details but no travel plan
        mvc.perform(get("/api/explore/places/" + iskcon)).andExpect(jsonPath("$.travel").doesNotExist())
                .andExpect(jsonPath("$.place.name").value("ISKCON Temple Bangalore"));

        // far from any place
        // the rest of the world: local prices, journeys between cities, search, and trips that know where they go
        mvc.perform(get("/api/explore/nearby?lat=48.86&lng=2.30&radiusKm=5")).andExpect(jsonPath("$.near").value(endsWith("France")))
                .andExpect(jsonPath("$.live").value("OFF")).andExpect(jsonPath("$.results[*].currency", everyItem(is("EUR"))))
                .andExpect(jsonPath("$.results[*].place.name", hasItem("Louvre Museum")));
        mvc.perform(get("/api/explore/route?fromLat=12.97&fromLng=77.59&toLat=48.86&toLng=2.30")).andExpect(jsonPath("$.recommended").value("FLIGHT"));
        mvc.perform(get("/api/explore/route?fromLat=12.97&fromLng=77.59")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/explore/directions?fromLat=12.97&fromLng=77.59&toLat=12.98&toLng=77.60")).andExpect(jsonPath("$.state").value("OFF"));
        mvc.perform(get("/api/explore/directions?fromLat=12.97&fromLng=77.59&toLat=48.86&toLng=2.30")).andExpect(jsonPath("$.state").value("TOO_FAR"));
        mvc.perform(get("/api/explore/directions?fromLat=12.97&fromLng=77.59&toLat=12.98&toLng=77.60&mode=ROCKET")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/explore/directions?fromLat=NaN&fromLng=77.59&toLat=12.98&toLng=77.60")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/explore/search?q=orion mall")).andExpect(jsonPath("$[0].area").value("Bengaluru"));
        mvc.perform(get("/api/explore/search?q=nairobi")).andExpect(jsonPath("$[0].area").value("Kenya"));
        mvc.perform(get("/api/packages?q=kyoto")).andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(get("/api/stays/featured")).andExpect(jsonPath("$", hasSize(6))).andExpect(jsonPath("$[0].city").value("New York City"));

        mvc.perform(get("/api/explore/nearby?lat=28.61&lng=77.21")).andExpect(jsonPath("$.results", hasSize(0)));
        // bad input
        mvc.perform(get("/api/explore/nearby?lat=200&lng=77.5")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/explore/nearby")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/explore/nearby?" + SOAP_FACTORY + "&radiusKm=100")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/explore/nearby?" + SOAP_FACTORY + "&category=CASINO")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/explore/nearby?" + SOAP_FACTORY + "&people=0")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/explore/places/999999")).andExpect(status().isNotFound());
    }

    @Test @Order(8)
    void adminCuratesPlacesAndFares() throws Exception {
        mvc.perform(get("/api/admin/places")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/places").cookie(login("asha"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/fares").cookie(login("coastal"))).andExpect(status().isForbidden());
        Cookie admin = login("admin");

        String place = """
            {"city":"Bengaluru","name":"Test Darshini","category":"FOOD","summary":"Quick South Indian breakfast.",
             "lat":13.0140,"lng":77.5530,"visitMins":20,"startPoint":false}""";
        MvcResult r = mvc.perform(jsonPost("/api/admin/places", admin, place)).andExpect(status().isCreated()).andReturn();
        long id = json.readTree(r.getResponse().getContentAsString()).get("id").asLong();
        mvc.perform(get("/api/explore/nearby?" + SOAP_FACTORY + "&category=FOOD&radiusKm=1"))
                .andExpect(jsonPath("$.results[*].place.name", hasItem("Test Darshini")));
        mvc.perform(post("/api/admin/places/" + id + "/toggle").cookie(admin)).andExpect(jsonPath("$.active").value(false));
        mvc.perform(get("/api/explore/places/" + id)).andExpect(status().isNotFound());
        mvc.perform(jsonPost("/api/admin/places", admin, place.replace("13.0140", "95"))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", containsString("Latitude")));

        // raise the auto fare: estimates follow without a code change
        JsonNode fares = json.readTree(mvc.perform(get("/api/admin/fares").cookie(admin)).andReturn().getResponse().getContentAsString());
        JsonNode auto = null;
        for (JsonNode f : fares) if (f.get("mode").asText().equals("AUTO")) auto = f;
        String form = """
            {"label":"Auto-rickshaw","baseFare":100,"baseKm":2,"perKm":18,"avgKmh":18,"minKm":0.8,"maxKm":15,"seats":3,"active":true}""";
        mvc.perform(put("/api/admin/fares/" + auto.get("id").asLong()).cookie(admin).contentType(MediaType.APPLICATION_JSON).content(form))
                .andExpect(status().isOk()).andExpect(jsonPath("$.baseFare").value(100));
        mvc.perform(get("/api/explore/places/" + placeId("Lulu Mall Bengaluru") + "?" + SOAP_FACTORY))
                .andExpect(jsonPath("$.travel.options[?(@.mode=='AUTO')].fareMin", contains(greaterThan(150))));
        mvc.perform(put("/api/admin/fares/" + auto.get("id").asLong()).cookie(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(form.replace("\"maxKm\":15", "\"maxKm\":0.5")))
                .andExpect(status().isBadRequest());
    }

    // ------------------------------------------------------------------ vehicle rentals

    private static final ZonedDateTime DAY = ZonedDateTime.now(ZoneId.of("Asia/Kolkata")).plusDays(3).withHour(9).withMinute(0).withSecond(0).withNano(0);
    private static final String START = DAY.format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
    private static final String END = DAY.plusHours(8).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);

    private JsonNode body(MvcResult r) throws Exception { return json.readTree(r.getResponse().getContentAsString()); }

    private long vehicleId(String model) throws Exception {
        JsonNode r = body(mvc.perform(get("/api/rentals/nearby").param("lat", "13.0147").param("lng", "77.5542").param("radiusKm", "10"))
                .andExpect(status().isOk()).andReturn());
        for (JsonNode shop : r.get("shops")) for (JsonNode v : shop.get("vehicles")) if (v.get("model").asText().equals(model)) return v.get("id").asLong();
        throw new AssertionError("no vehicle " + model);
    }

    private String booking(long vehicleId, int units, boolean licence) {
        return "{\"vehicleId\":" + vehicleId + ",\"startAt\":\"" + START + "\",\"endAt\":\"" + END + "\",\"units\":" + units
                + ",\"phone\":\"9876543210\",\"licenceConfirmed\":" + licence + "}";
    }

    private static long rentalBookingId;

    @Test @Order(9)
    void rentalSearchAndBooking() throws Exception {
        // shops near Sandal Soap Factory, nearest first, priced for an 8-hour rental
        mvc.perform(get("/api/rentals/nearby").param("lat", "13.0147").param("lng", "77.5542").param("radiusKm", "3")
                        .param("start", START).param("end", END))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shops[0].name").value("Namma Wheels – Yeshwanthpur"))
                .andExpect(jsonPath("$.shops[0].distanceKm", lessThan(1.0)))
                .andExpect(jsonPath("$.shops[*].name", not(hasItem("Namma Wheels – Majestic"))))
                .andExpect(jsonPath("$.shops[0].vehicles[?(@.model == 'Honda Activa 6G')].quote.total", contains(450.0)))
                .andExpect(jsonPath("$.shops[0].vehicles[?(@.model == 'Honda Activa 6G')].available", contains(6)))
                .andExpect(jsonPath("$.shops[0].vehicles[?(@.model =~ /.*Swift.*/)].quoteError", contains(containsString("at least 24 hours"))));
        mvc.perform(get("/api/rentals/nearby").param("lat", "13.0147").param("lng", "77.5542").param("radiusKm", "6").param("type", "CAR_WITH_DRIVER"))
                .andExpect(jsonPath("$.shops", hasSize(1))).andExpect(jsonPath("$.shops[0].vehicles[0].seats").value(7));
        mvc.perform(get("/api/rentals/nearby").param("lat", "13.0147").param("lng", "77.5542").param("radiusKm", "6").param("seats", "5"))
                .andExpect(jsonPath("$.shops[*].vehicles[*].type", everyItem(anyOf(is("CAR"), is("CAR_WITH_DRIVER")))));
        mvc.perform(get("/api/rentals/nearby").param("lat", "13.0147").param("lng", "77.5542").param("type", "jetpack")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/rentals/nearby").param("lat", "13.0147").param("lng", "77.5542").param("start", START)).andExpect(status().isBadRequest());
        mvc.perform(get("/api/rentals/nearby").param("lat", "13.0147").param("lng", "77.5542").param("start", "tomorrow").param("end", END))
                .andExpect(status().isBadRequest());

        long activa = vehicleId("Honda Activa 6G"), enfield = vehicleId("Royal Enfield Classic 350"), swift = vehicleId("Maruti Suzuki Swift (self-drive)");
        mvc.perform(get("/api/rentals/vehicles/" + activa + "/quote").param("start", START).param("end", END).param("units", "2"))
                .andExpect(jsonPath("$.quote.total").value(900.0)).andExpect(jsonPath("$.quote.deposit").value(3000.0));

        // booking needs a session, a licence confirmation, enough notice and free vehicles
        mvc.perform(jsonPost("/api/rentals/bookings", null, booking(enfield, 1, true))).andExpect(status().isUnauthorized());
        Cookie asha = login("asha");
        mvc.perform(jsonPost("/api/rentals/bookings", asha, booking(enfield, 1, false)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("licence")));
        mvc.perform(jsonPost("/api/rentals/bookings", asha, booking(swift, 1, true)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("at least 24 hours")));
        mvc.perform(jsonPost("/api/rentals/bookings", asha, booking(enfield, 1, true).replace(START, DAY.minusDays(4).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("30 minutes")));
        JsonNode b = body(mvc.perform(jsonPost("/api/rentals/bookings", asha, booking(enfield, 1, true)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.totalAmount").value(1100.0))
                .andExpect(jsonPath("$.deposit").value(3000.0))
                .andExpect(jsonPath("$.reference", startsWith("TRV-R")))
                .andExpect(jsonPath("$.shopPhone").value("9000000041"))
                .andReturn());
        rentalBookingId = b.get("id").asLong();
        mvc.perform(jsonPost("/api/rentals/bookings", asha, booking(enfield, 2, true)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("Only 1 left for those times."));
        long second = body(mvc.perform(jsonPost("/api/rentals/bookings", asha, booking(enfield, 1, true))).andExpect(status().isCreated()).andReturn()).get("id").asLong();
        mvc.perform(jsonPost("/api/rentals/bookings", asha, booking(enfield, 1, true)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.error", containsString("already booked")));
        // a booking that overlaps only partly still holds the vehicle
        mvc.perform(get("/api/rentals/vehicles/" + enfield + "/quote").param("start", DAY.plusHours(7).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .param("end", DAY.plusHours(12).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))).andExpect(jsonPath("$.available").value(0));
        mvc.perform(get("/api/rentals/vehicles/" + enfield + "/quote").param("start", END)
                .param("end", DAY.plusHours(12).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))).andExpect(jsonPath("$.available").value(2));

        mvc.perform(get("/api/rentals/bookings").cookie(asha)).andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(get("/api/rentals/bookings/" + second).cookie(login("coastal"))).andExpect(status().isNotFound());
        mvc.perform(post("/api/rentals/bookings/" + second + "/cancel").cookie(asha)).andExpect(jsonPath("$.status").value("CANCELLED"));
        mvc.perform(post("/api/rentals/bookings/" + second + "/cancel").cookie(asha)).andExpect(status().isConflict());
        mvc.perform(get("/api/rentals/vehicles/" + enfield + "/quote").param("start", START).param("end", END)).andExpect(jsonPath("$.available").value(1));
    }

    @Test @Order(10)
    void rentalPartnerConsole() throws Exception {
        mvc.perform(get("/api/rental-partner/dashboard").cookie(login("asha"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/rental-partner/dashboard").cookie(login("coastal"))).andExpect(status().isForbidden());
        Cookie wheels = login("wheels");
        mvc.perform(get("/api/partner/dashboard").cookie(wheels)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/rentals/shops").cookie(wheels)).andExpect(status().isForbidden());
        mvc.perform(get("/api/rental-partner/dashboard").cookie(wheels)).andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.shops").value(3)).andExpect(jsonPath("$.stats.vehicles").value(7))
                .andExpect(jsonPath("$.stats.pending").value(1))
                .andExpect(jsonPath("$.bookings[?(@.status == 'PENDING')].customerName", contains("Asha Traveller")));

        // the booking lifecycle runs forward only
        String put = "/api/rental-partner/bookings/" + rentalBookingId + "/status";
        mvc.perform(put(put).cookie(wheels).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CONFIRMED\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CONFIRMED"));
        mvc.perform(put(put).cookie(wheels).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"PENDING\"}"))
                .andExpect(status().isConflict());

        // a new shop starts unverified; vehicles are validated
        String shop = "{\"name\":\"Wheels Rajajinagar\",\"city\":\"Bengaluru\",\"lat\":12.9990,\"lng\":77.5520,\"address\":\"Dr Rajkumar Road\",\"phone\":\"9000000044\",\"openHours\":\"9 am - 7 pm\"}";
        long shopId = body(mvc.perform(jsonPost("/api/rental-partner/shops", wheels, shop)).andExpect(status().isCreated()).andReturn()).get("id").asLong();
        mvc.perform(jsonPost("/api/rental-partner/shops", wheels, shop.replace("12.9990", "120"))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", containsString("Latitude")));
        String vehicle = "{\"type\":\"SCOOTER\",\"model\":\"Ather Rizta\",\"seats\":2,\"pricePerHour\":90,\"pricePerDay\":500,\"deposit\":2000,\"minHours\":2,\"licenceRequired\":true,\"includes\":\"2 helmets\",\"units\":3}";
        mvc.perform(jsonPost("/api/rental-partner/shops/" + shopId + "/vehicles", wheels, vehicle.replace("\"pricePerHour\":90", "\"pricePerHour\":900")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("hourly price")));
        long vId = body(mvc.perform(jsonPost("/api/rental-partner/shops/" + shopId + "/vehicles", wheels, vehicle)).andExpect(status().isCreated()).andReturn()).get("id").asLong();
        mvc.perform(get("/api/rentals/shops/" + shopId)).andExpect(jsonPath("$.verified").value(false))
                .andExpect(jsonPath("$.vehicles[0].model").value("Ather Rizta"));
        mvc.perform(post("/api/rental-partner/vehicles/" + vId + "/toggle").cookie(wheels)).andExpect(jsonPath("$.active").value(false));
        mvc.perform(get("/api/rentals/shops/" + shopId)).andExpect(jsonPath("$.vehicles", hasSize(0)));

        // other partners can't touch it; rental partners register with a business name
        mvc.perform(jsonPost("/api/auth/register", null, "{\"fullName\":\"Ravi Kumar\",\"username\":\"ravirides\",\"email\":\"ravi@rides.example\",\"password\":\"Rides12345\",\"accountType\":\"RENTAL\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("rental business")));
        mvc.perform(jsonPost("/api/auth/register", null, "{\"fullName\":\"Ravi Kumar\",\"username\":\"ravirides\",\"email\":\"ravi@rides.example\",\"password\":\"Rides12345\",\"accountType\":\"RENTAL\",\"companyName\":\"Ravi Rides\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("RENTAL"));
        Cookie ravi = login("ravirides", "Rides12345");
        mvc.perform(put("/api/rental-partner/shops/" + shopId).cookie(ravi).contentType(MediaType.APPLICATION_JSON).content(shop)).andExpect(status().isNotFound());
        mvc.perform(put(put).cookie(ravi).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"COMPLETED\"}")).andExpect(status().isNotFound());
        mvc.perform(get("/api/rental-partner/dashboard").cookie(ravi)).andExpect(jsonPath("$.stats.shops").value(0));

        // admins verify shops
        Cookie admin = login("admin");
        mvc.perform(get("/api/admin/rentals/shops").cookie(admin)).andExpect(jsonPath("$[0].verified").value(false))
                .andExpect(jsonPath("$[*].ownerName", hasItem("Namma Wheels Rentals")));
        mvc.perform(post("/api/admin/rentals/shops/" + shopId + "/verify").cookie(admin)).andExpect(jsonPath("$.verified").value(true));
        // moving the shop needs verifying again
        mvc.perform(put("/api/rental-partner/shops/" + shopId).cookie(wheels).contentType(MediaType.APPLICATION_JSON).content(shop.replace("12.9990", "12.9700")))
                .andExpect(status().isOk());
        mvc.perform(get("/api/rentals/shops/" + shopId)).andExpect(jsonPath("$.verified").value(false));
    }

    // ------------------------------------------------------------------ hotels and homestays

    private static final LocalDate MON = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(10)
            .with(java.time.temporal.TemporalAdjusters.nextOrSame(java.time.DayOfWeek.MONDAY));
    private static final String SOAP_LAT = "13.0147", SOAP_LNG = "77.5542";

    private long roomId(String name) throws Exception {
        JsonNode r = body(mvc.perform(get("/api/stays/nearby").param("lat", SOAP_LAT).param("lng", SOAP_LNG).param("radiusKm", "10")).andReturn());
        for (JsonNode h : r.get("hotels")) for (JsonNode room : h.get("rooms")) if (room.get("name").asText().equals(name)) return room.get("id").asLong();
        throw new AssertionError("no room " + name);
    }

    private String stay(long roomId, LocalDate in, LocalDate out, int rooms, int guests) {
        return "{\"roomId\":" + roomId + ",\"checkIn\":\"" + in + "\",\"checkOut\":\"" + out + "\",\"rooms\":" + rooms
                + ",\"guests\":" + guests + ",\"phone\":\"9876543210\",\"notes\":\"Late arrival\"}";
    }

    private static long suiteBookingId;

    @Test @Order(11)
    void staySearchAndBooking() throws Exception {
        String in = MON.toString(), out = MON.plusDays(2).toString();
        mvc.perform(get("/api/stays/nearby").param("lat", SOAP_LAT).param("lng", SOAP_LNG).param("radiusKm", "3")
                        .param("checkIn", in).param("checkOut", out).param("guests", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hotels[0].name").value("Sampige Residency Yeshwanthpur"))
                .andExpect(jsonPath("$.hotels[0].distanceKm", lessThan(0.5)))
                .andExpect(jsonPath("$.hotels[0].amenities", hasItem("Wi-Fi")))
                .andExpect(jsonPath("$.hotels[0].rooms[?(@.name == 'Standard double')].quote.total", contains(4400.0)))
                .andExpect(jsonPath("$.hotels[0].rooms[?(@.name == 'Standard double')].available", contains(8)))
                .andExpect(jsonPath("$.hotels[*].name", not(hasItem("Majestic Backpackers"))));
        // four guests need two doubles
        mvc.perform(get("/api/stays/nearby").param("lat", SOAP_LAT).param("lng", SOAP_LNG).param("radiusKm", "3")
                        .param("checkIn", in).param("checkOut", out).param("guests", "4"))
                .andExpect(jsonPath("$.hotels[0].rooms[?(@.name == 'Standard double')].roomsNeeded", contains(2)))
                .andExpect(jsonPath("$.hotels[0].rooms[?(@.name == 'Standard double')].quote.total", contains(8800.0)));
        mvc.perform(get("/api/stays/nearby").param("lat", SOAP_LAT).param("lng", SOAP_LNG).param("radiusKm", "6").param("kind", "HOSTEL"))
                .andExpect(jsonPath("$.hotels", hasSize(1))).andExpect(jsonPath("$.hotels[0].name").value("Majestic Backpackers"));
        mvc.perform(get("/api/stays/nearby").param("lat", SOAP_LAT).param("lng", SOAP_LNG).param("kind", "castle")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/stays/nearby").param("lat", SOAP_LAT).param("lng", SOAP_LNG).param("checkIn", in)).andExpect(status().isBadRequest());
        mvc.perform(get("/api/stays/nearby").param("lat", SOAP_LAT).param("lng", SOAP_LNG).param("checkIn", "soon").param("checkOut", out))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/stays/nearby").param("lat", SOAP_LAT).param("lng", SOAP_LNG).param("checkIn", in).param("checkOut", MON.plusDays(31).toString()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("30 nights")));

        long standard = roomId("Standard double"), suite = roomId("Terrace suite"), dorm = roomId("Bed in 6-bed dorm");
        // Thursday to Sunday: two weekend nights
        mvc.perform(get("/api/stays/rooms/" + standard + "/quote").param("checkIn", MON.plusDays(3).toString()).param("checkOut", MON.plusDays(6).toString()))
                .andExpect(jsonPath("$.quote.total").value(7400.0)).andExpect(jsonPath("$.quote.weekendNights").value(2));

        mvc.perform(jsonPost("/api/stays/bookings", null, stay(suite, MON, MON.plusDays(2), 1, 2))).andExpect(status().isUnauthorized());
        Cookie asha = login("asha");
        mvc.perform(jsonPost("/api/stays/bookings", asha, stay(suite, MON.minusDays(30), MON.minusDays(28), 1, 2)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("past")));
        mvc.perform(jsonPost("/api/stays/bookings", asha, stay(standard, MON, MON.plusDays(2), 1, 5)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("Book 3 rooms")));
        JsonNode b = body(mvc.perform(jsonPost("/api/stays/bookings", asha, stay(suite, MON, MON.plusDays(2), 1, 3)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reference", startsWith("TRV-H")))
                .andExpect(jsonPath("$.totalAmount").value(8400.0))
                .andExpect(jsonPath("$.nights").value(2))
                .andExpect(jsonPath("$.breakfastIncluded").value(true))
                .andExpect(jsonPath("$.hotelPhone").value("9000000052"))
                .andExpect(jsonPath("$.status").value("PENDING")).andReturn());
        suiteBookingId = b.get("id").asLong();
        // the only suite is taken for any overlapping night, but free again from the check-out day
        mvc.perform(jsonPost("/api/stays/bookings", asha, stay(suite, MON, MON.plusDays(2), 1, 2)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.error", containsString("fully booked")));
        mvc.perform(jsonPost("/api/stays/bookings", asha, stay(suite, MON.plusDays(1), MON.plusDays(3), 1, 2))).andExpect(status().isConflict());
        long backToBack = body(mvc.perform(jsonPost("/api/stays/bookings", asha, stay(suite, MON.plusDays(2), MON.plusDays(4), 1, 2)))
                .andExpect(status().isCreated()).andReturn()).get("id").asLong();

        // dorm beds: 8 on Monday night and 8 on Tuesday night leave 4 free across both nights, not 0
        mvc.perform(jsonPost("/api/stays/bookings", asha, stay(dorm, MON, MON.plusDays(1), 8, 8))).andExpect(status().isCreated());
        mvc.perform(jsonPost("/api/stays/bookings", asha, stay(dorm, MON.plusDays(1), MON.plusDays(2), 8, 8))).andExpect(status().isCreated());
        mvc.perform(get("/api/stays/rooms/" + dorm + "/quote").param("checkIn", in).param("checkOut", out)).andExpect(jsonPath("$.available").value(4));
        mvc.perform(jsonPost("/api/stays/bookings", asha, stay(dorm, MON, MON.plusDays(2), 5, 5)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("Only 4 left for those dates."));

        mvc.perform(get("/api/stays/bookings").cookie(asha)).andExpect(jsonPath("$", hasSize(4)));
        mvc.perform(get("/api/stays/bookings/" + backToBack).cookie(login("coastal"))).andExpect(status().isNotFound());
        mvc.perform(post("/api/stays/bookings/" + backToBack + "/cancel").cookie(asha)).andExpect(jsonPath("$.status").value("CANCELLED"));
        mvc.perform(post("/api/stays/bookings/" + backToBack + "/cancel").cookie(asha)).andExpect(status().isConflict());
    }

    @Test @Order(12)
    void hotelPartnerConsole() throws Exception {
        mvc.perform(get("/api/hotel-partner/dashboard").cookie(login("asha"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/hotel-partner/dashboard").cookie(login("wheels"))).andExpect(status().isForbidden());
        Cookie stays = login("stays");
        mvc.perform(get("/api/rental-partner/dashboard").cookie(stays)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/stays/hotels").cookie(stays)).andExpect(status().isForbidden());
        mvc.perform(get("/api/hotel-partner/dashboard").cookie(stays)).andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.properties").value(3)).andExpect(jsonPath("$.stats.rooms").value(30))
                .andExpect(jsonPath("$.stats.pending").value(3))
                .andExpect(jsonPath("$.bookings[?(@.id == " + suiteBookingId + ")].customerName", contains("Asha Traveller")));

        String put = "/api/hotel-partner/bookings/" + suiteBookingId + "/status";
        mvc.perform(put(put).cookie(stays).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CONFIRMED\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CONFIRMED"));
        mvc.perform(put(put).cookie(stays).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"PENDING\"}")).andExpect(status().isConflict());

        String hotel = "{\"kind\":\"HOMESTAY\",\"name\":\"Basavanagudi Garden Stay\",\"city\":\"Bengaluru\",\"stars\":null,\"lat\":12.9420,\"lng\":77.5680,"
                + "\"address\":\"Bull Temple Road\",\"phone\":\"9000000054\",\"checkIn\":\"13:00\",\"checkOut\":\"11:00\",\"amenities\":\"Wi-Fi, Breakfast\"}";
        long hotelId = body(mvc.perform(jsonPost("/api/hotel-partner/hotels", stays, hotel)).andExpect(status().isCreated()).andReturn()).get("id").asLong();
        mvc.perform(jsonPost("/api/hotel-partner/hotels", stays, hotel.replace("\"stars\":null", "\"stars\":6")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("Stars")));
        String room = "{\"name\":\"Garden double\",\"beds\":\"1 double bed\",\"capacity\":2,\"pricePerNight\":2400,\"weekendPrice\":2900,\"breakfastIncluded\":true,\"totalRooms\":2}";
        long roomId = body(mvc.perform(jsonPost("/api/hotel-partner/hotels/" + hotelId + "/rooms", stays, room)).andExpect(status().isCreated()).andReturn()).get("id").asLong();
        mvc.perform(jsonPost("/api/hotel-partner/hotels/" + hotelId + "/rooms", stays, room.replace("\"capacity\":2", "\"capacity\":0")))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/stays/hotels/" + hotelId)).andExpect(jsonPath("$.verified").value(false))
                .andExpect(jsonPath("$.checkIn").value("13:00:00")).andExpect(jsonPath("$.rooms[0].name").value("Garden double"));
        mvc.perform(post("/api/hotel-partner/rooms/" + roomId + "/toggle").cookie(stays)).andExpect(jsonPath("$.active").value(false));
        mvc.perform(get("/api/stays/hotels/" + hotelId)).andExpect(jsonPath("$.rooms", hasSize(0)));

        mvc.perform(jsonPost("/api/auth/register", null, "{\"fullName\":\"Meera Rao\",\"username\":\"meerastay\",\"email\":\"meera@stay.example\",\"password\":\"Stay12345\",\"accountType\":\"HOTEL\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("property")));
        mvc.perform(jsonPost("/api/auth/register", null, "{\"fullName\":\"Meera Rao\",\"username\":\"meerastay\",\"email\":\"meera@stay.example\",\"password\":\"Stay12345\",\"accountType\":\"HOTEL\",\"companyName\":\"Meera Homestays\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("HOTEL"));
        Cookie meera = login("meerastay", "Stay12345");
        mvc.perform(put("/api/hotel-partner/hotels/" + hotelId).cookie(meera).contentType(MediaType.APPLICATION_JSON).content(hotel)).andExpect(status().isNotFound());
        mvc.perform(put(put).cookie(meera).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"COMPLETED\"}")).andExpect(status().isNotFound());

        Cookie admin = login("admin");
        mvc.perform(get("/api/admin/stays/hotels").cookie(admin)).andExpect(jsonPath("$[0].verified").value(false))
                .andExpect(jsonPath("$[*].ownerName", hasItem("Sampige Stays")));
        mvc.perform(post("/api/admin/stays/hotels/" + hotelId + "/verify").cookie(admin)).andExpect(jsonPath("$.verified").value(true));
        // claiming a star rating needs checking again
        mvc.perform(put("/api/hotel-partner/hotels/" + hotelId).cookie(stays).contentType(MediaType.APPLICATION_JSON).content(hotel.replace("\"stars\":null", "\"stars\":4")))
                .andExpect(status().isOk());
        mvc.perform(get("/api/stays/hotels/" + hotelId)).andExpect(jsonPath("$.verified").value(false)).andExpect(jsonPath("$.stars").value(4));
    }

    // ------------------------------------------------------------------ payments and notifications

    private JsonNode pay(Cookie c, String kind, long bookingId) throws Exception {
        JsonNode order = body(mvc.perform(jsonPost("/api/payments/orders", c, "{\"kind\":\"" + kind + "\",\"bookingId\":" + bookingId + "}"))
                .andExpect(status().isOk()).andReturn());
        JsonNode demo = body(mvc.perform(jsonPost("/api/payments/demo/pay", c, "{\"orderId\":\"" + order.get("orderId").asText() + "\"}"))
                .andExpect(status().isOk()).andReturn());
        return body(mvc.perform(jsonPost("/api/payments/verify", c, json.writeValueAsString(demo))).andExpect(status().isOk()).andReturn());
    }

    private long subjects(String to, String subjectPart) {
        return outbox.findByRecipientOrderByIdAsc(to).stream().filter(n -> n.getSubject() != null && n.getSubject().contains(subjectPart)).count();
    }

    private ResultActionsWrapper webhook(String body, String secret) throws Exception {
        return new ResultActionsWrapper(mvc.perform(post("/api/payments/webhook").contentType(MediaType.APPLICATION_JSON).content(body)
                .header("X-Razorpay-Signature", Hmac.sha256Hex(body, secret))));
    }

    private record ResultActionsWrapper(org.springframework.test.web.servlet.ResultActions r) {}

    @Test @Order(13)
    void onlinePaymentRefundsAndMessages() throws Exception {
        mvc.perform(get("/api/payments/config")).andExpect(jsonPath("$.enabled").value(true)).andExpect(jsonPath("$.provider").value("DEMO"));
        Cookie asha = login("asha");
        long garden = roomId("Garden room");
        LocalDate in = MON.plusDays(21);

        // booking a stay queues messages for the guest and the property, in the same transaction
        long id = body(mvc.perform(jsonPost("/api/stays/bookings", asha, stay(garden, in, in.plusDays(2), 1, 2))).andExpect(status().isCreated()).andReturn()).get("id").asLong();
        String ref = String.format("TRV-H%06d", id);
        assertEquals(1, subjects("asha@travvy.example", "We've sent your stay request (" + ref + ")"));
        assertEquals(1, subjects("stays@travvy.example", "New booking request " + ref));
        Assertions.assertTrue(outbox.findByRecipientOrderByIdAsc("+919000000052").stream().anyMatch(n -> n.getBody().contains(ref)), "SMS to the property");

        // order: amount from the booking, prefill is the traveller's own; nobody else can pay or see it
        mvc.perform(jsonPost("/api/payments/orders", asha, "{\"kind\":\"STAY\",\"bookingId\":" + id + "}")).andExpect(status().isOk())
                .andExpect(jsonPath("$.amountPaise").value(560000)).andExpect(jsonPath("$.provider").value("DEMO"))
                .andExpect(jsonPath("$.email").value("asha@travvy.example")).andExpect(jsonPath("$.reference").value(ref));
        JsonNode order = body(mvc.perform(jsonPost("/api/payments/orders", asha, "{\"kind\":\"STAY\",\"bookingId\":" + id + "}")).andReturn());
        mvc.perform(jsonPost("/api/payments/orders", null, "{\"kind\":\"STAY\",\"bookingId\":" + id + "}")).andExpect(status().isUnauthorized());
        Cookie coastal = login("coastal");
        mvc.perform(jsonPost("/api/payments/orders", coastal, "{\"kind\":\"STAY\",\"bookingId\":" + id + "}")).andExpect(status().isNotFound());
        String orderId = order.get("orderId").asText();
        mvc.perform(jsonPost("/api/payments/demo/pay", coastal, "{\"orderId\":\"" + orderId + "\"}")).andExpect(status().isNotFound());
        // a forged signature is refused
        mvc.perform(jsonPost("/api/payments/verify", asha, "{\"orderId\":\"" + orderId + "\",\"paymentId\":\"pay_x\",\"signature\":\"" + "0".repeat(64) + "\"}"))
                .andExpect(status().isBadRequest());

        JsonNode demo = body(mvc.perform(jsonPost("/api/payments/demo/pay", asha, "{\"orderId\":\"" + orderId + "\"}")).andReturn());
        mvc.perform(jsonPost("/api/payments/verify", asha, json.writeValueAsString(demo))).andExpect(jsonPath("$.status").value("PAID"))
                .andExpect(jsonPath("$.amountPaise").value(560000));
        // the same confirmation twice (checkout + retry) is fine and pays once
        mvc.perform(jsonPost("/api/payments/verify", asha, json.writeValueAsString(demo))).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAID"));
        mvc.perform(jsonPost("/api/payments/orders", asha, "{\"kind\":\"STAY\",\"bookingId\":" + id + "}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.error", containsString("already paid")));
        mvc.perform(get("/api/stays/bookings/" + id).cookie(asha)).andExpect(jsonPath("$.payment").value("PAID"));
        mvc.perform(get("/api/hotel-partner/dashboard").cookie(login("stays")))
                .andExpect(jsonPath("$.bookings[?(@.id == " + id + ")].payment", contains("PAID")));
        assertEquals(1, subjects("asha@travvy.example", "Payment received: ₹5,600 for " + ref));
        assertEquals(1, subjects("stays@travvy.example", "Paid online: " + ref));

        // cancelling a paid booking refunds it
        mvc.perform(post("/api/stays/bookings/" + id + "/cancel").cookie(asha)).andExpect(jsonPath("$.payment").value("REFUNDING"));
        assertEquals(1, subjects("stays@travvy.example", "Cancelled by the guest: " + ref));
        assertEquals(1, paymentService.processRefunds());
        mvc.perform(get("/api/stays/bookings/" + id).cookie(asha)).andExpect(jsonPath("$.payment").value("REFUNDED"));
        assertEquals(1, subjects("asha@travvy.example", "Refund on its way: ₹5,600 for " + ref));
        assertEquals(0, paymentService.processRefunds());

        // money that arrives after the booking was cancelled goes straight back
        long late = body(mvc.perform(jsonPost("/api/stays/bookings", asha, stay(garden, in.plusDays(3), in.plusDays(4), 1, 2))).andReturn()).get("id").asLong();
        String lateOrder = body(mvc.perform(jsonPost("/api/payments/orders", asha, "{\"kind\":\"STAY\",\"bookingId\":" + late + "}")).andReturn()).get("orderId").asText();
        mvc.perform(post("/api/stays/bookings/" + late + "/cancel").cookie(asha)).andExpect(status().isOk());
        JsonNode latePay = body(mvc.perform(jsonPost("/api/payments/demo/pay", asha, "{\"orderId\":\"" + lateOrder + "\"}")).andReturn());
        mvc.perform(jsonPost("/api/payments/verify", asha, json.writeValueAsString(latePay))).andExpect(jsonPath("$.status").value("REFUNDING"));
        mvc.perform(jsonPost("/api/payments/orders", asha, "{\"kind\":\"STAY\",\"bookingId\":" + late + "}")).andExpect(status().isConflict());

        // Razorpay webhook: signed with the webhook secret, idempotent, amount must match
        long hook = body(mvc.perform(jsonPost("/api/stays/bookings", asha, stay(garden, in.plusDays(5), in.plusDays(6), 1, 2))).andReturn()).get("id").asLong();
        JsonNode hookOrder = body(mvc.perform(jsonPost("/api/payments/orders", asha, "{\"kind\":\"STAY\",\"bookingId\":" + hook + "}")).andReturn());
        String event = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_hook1\",\"order_id\":\""
                + hookOrder.get("orderId").asText() + "\",\"amount\":" + hookOrder.get("amountPaise").asLong() + ",\"status\":\"captured\"}}}}";
        webhook(event, "wrong-secret").r().andExpect(status().isBadRequest());
        mvc.perform(get("/api/stays/bookings/" + hook).cookie(asha)).andExpect(jsonPath("$.payment").doesNotExist());
        webhook(event, "test-webhook-secret").r().andExpect(status().isOk());
        webhook(event, "test-webhook-secret").r().andExpect(status().isOk());
        mvc.perform(get("/api/stays/bookings/" + hook).cookie(asha)).andExpect(jsonPath("$.payment").value("PAID"));
        mvc.perform(get("/api/payments/status").param("kind", "STAY").param("bookingId", String.valueOf(hook)).cookie(asha))
                .andExpect(jsonPath("$.paymentId").value("pay_hook1"));
        mvc.perform(get("/api/payments/status").param("kind", "STAY").param("bookingId", String.valueOf(hook)).cookie(coastal)).andExpect(status().isNotFound());

        // the property declines a paid booking: refund + message to the guest
        mvc.perform(put("/api/hotel-partner/bookings/" + hook + "/status").cookie(login("stays")).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"CANCELLED\"}")).andExpect(jsonPath("$.payment").value("REFUNDING"));
        assertEquals(1, subjects("asha@travvy.example", "Cancelled: your stay " + String.format("TRV-H%06d", hook)));
        assertEquals(2, paymentService.processRefunds());

        // packages can be paid too; the amount is the booking total
        JsonNode pkg = body(mvc.perform(jsonPost("/api/bookings", asha, "{\"packageId\":1,\"travelDate\":\"" + FUTURE + "\",\"travelers\":2,\"phone\":\"9876543210\"}"))
                .andExpect(status().isCreated()).andReturn());
        mvc.perform(jsonPost("/api/payments/orders", asha, "{\"kind\":\"PACKAGE\",\"bookingId\":" + pkg.get("id").asLong() + "}"))
                .andExpect(jsonPath("$.amountPaise").value(pkg.get("totalAmount").decimalValue().movePointRight(2).longValueExact()));
        assertEquals("PAID", pay(asha, "PACKAGE", pkg.get("id").asLong()).get("status").asText());
        mvc.perform(get("/api/bookings/" + pkg.get("id").asLong()).cookie(asha)).andExpect(jsonPath("$.payment").value("PAID"));

        // the worker sends everything queued (here to the log, as no SMTP/Twilio is configured)
        while (notificationWorker.runOnce() > 0) { }
        Assertions.assertTrue(outbox.findAll().stream().allMatch(n -> n.getStatus() == Notification.Status.SENT));
    }

    private static void assertEquals(long expected, long actual) { Assertions.assertEquals(expected, actual); }
    private static void assertEquals(String expected, String actual) { Assertions.assertEquals(expected, actual); }

    @Autowired JdbcTemplate jdbc;

    @Test @Order(14)
    void accountExportDeleteAndSessions() throws Exception {
        MvcResult reg = mvc.perform(jsonPost("/api/auth/register", null,
                        "{\"fullName\":\"Mira Das\",\"username\":\"mira\",\"email\":\"mira@example.com\",\"phone\":\"9811122233\",\"password\":\"Secret123\"}"))
                .andExpect(status().isOk()).andReturn();
        Cookie mira = reg.getResponse().getCookie("travvy_session");
        long bookingId = json.readTree(mvc.perform(jsonPost("/api/bookings", mira,
                "{\"packageId\":1,\"travelDate\":\"" + FUTURE + "\",\"travelers\":2,\"phone\":\"9811122233\",\"specialRequests\":\"Vegetarian meals\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asLong();
        mvc.perform(jsonPost("/api/inquiries", null, "{\"name\":\"Mira\",\"email\":\"Mira@example.com\",\"message\":\"Question about Kerala trips\"}"))
                .andExpect(status().is2xxSuccessful());

        // export: everything about her, as a download
        mvc.perform(get("/api/account/export").cookie(mira)).andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("attachment")))
                .andExpect(jsonPath("$.profile.email").value("mira@example.com"))
                .andExpect(jsonPath("$.packageBookings", hasSize(1)))
                .andExpect(jsonPath("$.packageBookings[0].special_requests").value("Vegetarian meals"))
                .andExpect(jsonPath("$.messages[0].subject", containsString("request")))
                .andExpect(jsonPath("$.contactMessages", hasSize(1)));
        mvc.perform(get("/api/account/export")).andExpect(status().isUnauthorized());

        // rules: password, upcoming bookings, business accounts
        mvc.perform(jsonPost("/api/account/delete", mira, "{\"password\":\"Secret123\"}")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.error", containsString("upcoming bookings")));
        mvc.perform(jsonPost("/api/bookings/" + bookingId + "/cancel", mira, "")).andExpect(status().isOk());
        mvc.perform(jsonPost("/api/account/delete", mira, "{\"password\":\"wrong-one\"}")).andExpect(status().isForbidden());
        mvc.perform(jsonPost("/api/account/delete", login("wheels"), "{\"password\":\"Demo@1234\"}")).andExpect(status().isConflict());

        // delete: signed out, can't sign in, personal data gone, booking record kept
        mvc.perform(jsonPost("/api/account/delete", mira, "{\"password\":\"Secret123\"}")).andExpect(status().isNoContent())
                .andExpect(header().string("Set-Cookie", containsString("Max-Age=0")));
        mvc.perform(get("/api/auth/me").cookie(mira)).andExpect(status().isNoContent());
        mvc.perform(get("/api/bookings").cookie(mira)).andExpect(status().isUnauthorized());
        mvc.perform(jsonPost("/api/auth/login", null, "{\"login\":\"mira\",\"password\":\"Secret123\"}")).andExpect(status().isUnauthorized());
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE lower(email) = 'mira@example.com' OR phone = '9811122233'", Integer.class));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM notifications WHERE lower(recipient) = 'mira@example.com'", Integer.class));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM inquiries WHERE lower(email) = 'mira@example.com'", Integer.class));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM bookings WHERE id = ? AND contact_phone = '-' AND special_requests IS NULL", Integer.class, bookingId));
        // the same email can sign up again
        mvc.perform(jsonPost("/api/auth/register", null,
                "{\"fullName\":\"Mira Das\",\"username\":\"mira\",\"email\":\"mira@example.com\",\"password\":\"Secret123\"}")).andExpect(status().isOk());

        // sign out everywhere: older sessions end, this device gets a fresh one
        Cookie laptop = login("asha");
        Thread.sleep(1100);
        Cookie phone = login("asha");
        Cookie fresh = mvc.perform(jsonPost("/api/account/sign-out-everywhere", phone, "")).andExpect(status().isNoContent())
                .andReturn().getResponse().getCookie("travvy_session");
        mvc.perform(get("/api/auth/me").cookie(laptop)).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me").cookie(fresh)).andExpect(status().isOk()).andExpect(jsonPath("$.username").value("asha"));
    }

    @Test @Order(15)
    void adminOperations() throws Exception {
        Cookie admin = login("admin");
        mvc.perform(get("/api/admin/ops").cookie(login("asha"))).andExpect(status().isForbidden());
        jdbc.update("INSERT INTO notifications (channel, recipient, subject, body, status, attempts, last_error) VALUES ('EMAIL', 'x@example.com', 'Stuck', 'Body', 'FAILED', 5, 'SMTP down')");
        long stayId = jdbc.queryForObject("SELECT MIN(id) FROM stay_bookings", Long.class);
        long userId = jdbc.queryForObject("SELECT user_id FROM stay_bookings WHERE id = ?", Long.class, stayId);
        jdbc.update("""
                INSERT INTO payments (user_id, booking_kind, booking_id, amount_paise, currency, provider, order_id, payment_id, status, paid_at)
                VALUES (?, 'STAY', ?, 120000, 'INR', 'RAZORPAY', 'order_ops_1', 'pay_ops_1', 'REFUND_PENDING', now())""", userId, stayId);
        long payId = jdbc.queryForObject("SELECT id FROM payments WHERE order_id = 'order_ops_1'", Long.class);

        mvc.perform(get("/api/admin/ops").cookie(admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.emailMode").value("log"))
                .andExpect(jsonPath("$.paymentProvider").value("DEMO"))
                .andExpect(jsonPath("$.counts.messagesFailed").value(1))
                .andExpect(jsonPath("$.counts.refundsPending").value(1))
                .andExpect(jsonPath("$.failedMessages[0].lastError").value("SMTP down"))
                .andExpect(jsonPath("$.refundsWaiting[0].paymentId").value("pay_ops_1"));

        mvc.perform(jsonPost("/api/admin/ops/messages/all/retry", admin, "")).andExpect(jsonPath("$.queued").value(1));
        mvc.perform(jsonPost("/api/admin/ops/messages/999999/retry", admin, "")).andExpect(status().isNotFound());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM notifications WHERE subject = 'Stuck' AND status = 'PENDING' AND attempts = 0", Integer.class));

        mvc.perform(jsonPost("/api/admin/ops/payments/" + payId + "/refunded", admin, "{\"refundId\":\"rfnd_manual_9\"}")).andExpect(status().isOk());
        mvc.perform(jsonPost("/api/admin/ops/payments/" + payId + "/refunded", admin, "{}")).andExpect(status().isConflict());
        assertEquals("REFUNDED", jdbc.queryForObject("SELECT status FROM payments WHERE id = ?", String.class, payId));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM notifications WHERE subject LIKE 'Refund on its way: ₹1,200 for TRV-H%'", Integer.class));
    }

    @Autowired com.travvy.ops.RetentionJob retention;

    @Test @Order(16)
    void oldMessagesAreDeleted() throws Exception {
        jdbc.update("INSERT INTO notifications (channel, recipient, subject, body, status, created_at) VALUES ('EMAIL', 'old@example.com', 'Old', 'b', 'SENT', now() - interval '200 days')");
        jdbc.update("INSERT INTO notifications (channel, recipient, subject, body, status, created_at) VALUES ('EMAIL', 'old@example.com', 'Waiting', 'b', 'PENDING', now() - interval '200 days')");
        jdbc.update("INSERT INTO inquiries (full_name, email, message, created_at) VALUES ('Old', 'old@example.com', 'An old question here', now() - interval '3 years')");
        assertEquals(2, retention.runOnce());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM notifications WHERE recipient = 'old@example.com'", Integer.class));
        assertEquals(0, retention.runOnce());
    }

    @Test @Order(90)
    void shopsAndHotelsRunOnTheirOwnTime() throws Exception {
        ZoneId dubai = ZoneId.of("Asia/Dubai");
        JsonNode shop = body(mvc.perform(get("/api/rentals/nearby").param("lat", "25.08").param("lng", "55.14"))
                .andExpect(jsonPath("$.shops[0].timeZone").value("Asia/Dubai")).andReturn()).get("shops").get(0);
        long car = 0;
        for (JsonNode v : shop.get("vehicles")) if (v.get("type").asText().equals("CAR_WITH_DRIVER")) car = v.get("id").asLong();

        // a wall-clock time means the shop's clock
        LocalDateTime nine = LocalDate.now(dubai).plusDays(5).atTime(9, 0);
        String form = "{\"vehicleId\":" + car + ",\"startAt\":\"%s\",\"endAt\":\"%s\",\"units\":1,\"phone\":\"9876543210\",\"licenceConfirmed\":true}";
        Cookie asha = login("asha");
        JsonNode b = body(mvc.perform(jsonPost("/api/rentals/bookings", asha, form.formatted(nine, nine.plusHours(4))))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.timeZone").value("Asia/Dubai")).andReturn());
        Assertions.assertEquals(nine.atZone(dubai).toInstant(), Instant.parse(b.get("startAt").asText()));
        mvc.perform(post("/api/rentals/bookings/" + b.get("id").asLong() + "/cancel").cookie(asha)).andExpect(status().isOk());

        // ten minutes from now in Dubai is too soon
        LocalDateTime soon = LocalDateTime.now(dubai).plusMinutes(10).withNano(0);
        mvc.perform(jsonPost("/api/rentals/bookings", asha, form.formatted(soon, soon.plusHours(4))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("local time at the shop")));

        // hotels: "today" is the hotel's date
        JsonNode bali = body(mvc.perform(get("/api/stays/nearby").param("lat", "-8.503").param("lng", "115.26"))
                .andExpect(jsonPath("$.hotels[0].timeZone").value("Asia/Makassar")).andReturn()).get("hotels").get(0);
        long room = bali.get("rooms").get(0).get("id").asLong();
        LocalDate there = LocalDate.now(ZoneId.of("Asia/Makassar"));
        String stay = "{\"roomId\":" + room + ",\"checkIn\":\"%s\",\"checkOut\":\"%s\",\"rooms\":1,\"guests\":1,\"phone\":\"9876543210\"}";
        mvc.perform(jsonPost("/api/stays/bookings", asha, stay.formatted(there.minusDays(1), there.plusDays(1))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error", containsString("past")));
        long id = body(mvc.perform(jsonPost("/api/stays/bookings", asha, stay.formatted(there, there.plusDays(1))))
                .andExpect(status().isCreated()).andReturn()).get("id").asLong();
        mvc.perform(post("/api/stays/bookings/" + id + "/cancel").cookie(asha));

        mvc.perform(get("/api/rentals/featured")).andExpect(status().isOk()).andExpect(jsonPath("$[*].city", hasItem("Cape Town")));
    }

    @Autowired com.travvy.money.FxRates fx;

    @Test @Order(91)
    void currenciesAreOfferedOnlyWithRecentRates() throws Exception {
        mvc.perform(get("/api/meta/currencies")).andExpect(status().isOk()).andExpect(jsonPath("$.rates", anEmptyMap()));
        var server = com.sun.net.httpserver.HttpServer.create(new java.net.InetSocketAddress("127.0.0.1", 0), 0);
        String[] date = {LocalDate.now().toString()};
        server.createContext("/", x -> {
            byte[] out = ("{\"base\":\"INR\",\"date\":\"" + date[0] + "\",\"rates\":{\"USD\":0.0125}}").getBytes();
            x.sendResponseHeaders(200, out.length); x.getResponseBody().write(out); x.close();
        });
        server.start();
        try {
            var jdbc = (org.springframework.jdbc.core.JdbcTemplate) org.springframework.test.util.ReflectionTestUtils.getField(fx, "jdbc");
            org.springframework.test.util.ReflectionTestUtils.setField(fx, "url", "http://127.0.0.1:" + server.getAddress().getPort() + "/");
            org.springframework.test.util.ReflectionTestUtils.invokeMethod(fx, "refresh");
            mvc.perform(get("/api/meta/currencies")).andExpect(jsonPath("$.rates.USD").value(0.0125)).andExpect(jsonPath("$.asOf").value(date[0]));
            Assertions.assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM fx_rates", Integer.class));
            date[0] = LocalDate.now().minusDays(9).toString();
            org.springframework.test.util.ReflectionTestUtils.invokeMethod(fx, "refresh");
            mvc.perform(get("/api/meta/currencies")).andExpect(jsonPath("$.rates", anEmptyMap()));
        } finally {
            org.springframework.test.util.ReflectionTestUtils.setField(fx, "url", "");
            server.stop(0);
        }
    }

    @Autowired JdbcTemplate db;

    private MockHttpServletRequestBuilder jsonPut(String url, Cookie c, String body) {
        return put(url).contentType(MediaType.APPLICATION_JSON).content(body).cookie(c);
    }

    @Test @Order(92)
    void partnersArePaidOnceAndOnlyByAnAdmin() throws Exception {
        db.update("UPDATE payments SET commission_bp = 1000 WHERE order_id LIKE 'demo_sample_%'");
        Cookie hotel = login("stays"), admin = login("admin"), wheels = login("wheels");
        long hotelId = db.queryForObject("SELECT id FROM users WHERE username = 'stays'", Long.class);
        mvc.perform(get("/api/payouts").cookie(login("asha"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/payouts").cookie(hotel)).andExpect(status().isForbidden());
        // two finished stays: 2 nights at 2,800 and 3,200
        mvc.perform(get("/api/payouts").cookie(hotel)).andExpect(jsonPath("$.netPaise.READY").value(1080000)).andExpect(jsonPath("$.account").doesNotExist());
        String pay = "/api/admin/payouts/partners/" + hotelId;
        mvc.perform(jsonPost(pay, admin, "")).andExpect(status().isConflict()).andExpect(jsonPath("$.error", containsString("where to send")));

        // bank details need the password and are checked
        String acc = "{\"method\":\"%s\",\"holder\":\"Sampige\",\"accountNumber\":\"%s\",\"swift\":\"%s\",\"bank\":\"Test Bank\",\"password\":\"%s\"}";
        String iban = "GB82 WEST 1234 5698 7654 32";
        mvc.perform(jsonPut("/api/payouts/account", hotel, acc.formatted("BANK_INT", iban, "WESTGB2L", "nope"))).andExpect(status().isForbidden());
        mvc.perform(jsonPut("/api/payouts/account", hotel, acc.formatted("BANK_INT", iban.replace("82", "83"), "WESTGB2L", "Demo@1234"))).andExpect(status().isBadRequest());
        mvc.perform(jsonPut("/api/payouts/account", hotel, acc.formatted("BANK_INT", iban, "WEST", "Demo@1234"))).andExpect(status().isBadRequest());
        mvc.perform(jsonPut("/api/payouts/account", hotel, acc.formatted("BANK_INT", iban, "WESTGB2L", "Demo@1234")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.masked").value("Bank account ••••5432"));
        String stored = db.queryForObject("SELECT details_enc || masked FROM payout_accounts WHERE user_id = ?", String.class, hotelId);
        Assertions.assertFalse(stored.contains("WEST1234"));
        Assertions.assertEquals(1, db.queryForObject("SELECT COUNT(*) FROM notifications WHERE subject = 'Your payout account was changed' AND body NOT LIKE '%WEST%'", Integer.class));

        // hold one back, then let it go
        long one = db.queryForObject("SELECT p.id FROM payments p WHERE order_id LIKE 'demo_sample_STAY%' ORDER BY id LIMIT 1", Long.class);
        mvc.perform(jsonPost("/api/admin/payouts/payments/" + one + "/hold", admin, "")).andExpect(jsonPath("$.held").value(true));
        mvc.perform(get("/api/payouts").cookie(hotel)).andExpect(jsonPath("$.netPaise.ON_HOLD", greaterThan(0))).andExpect(jsonPath("$.netPaise.READY", lessThan(1080000)));
        mvc.perform(jsonPost("/api/admin/payouts/payments/" + one + "/hold", admin, "")).andExpect(jsonPath("$.held").value(false));

        // two admins press at once: one payout, not two
        var pool = java.util.concurrent.Executors.newFixedThreadPool(2);
        java.util.concurrent.Callable<Integer> press = () -> mvc.perform(jsonPost(pay, admin, "")).andReturn().getResponse().getStatus();
        var codes = pool.invokeAll(java.util.List.of(press, press)).stream().map(f -> { try { return f.get(); } catch (Exception e) { throw new IllegalStateException(e); } }).sorted().toList();
        pool.shutdown();
        Assertions.assertEquals(java.util.List.of(200, 409), codes);
        long id = db.queryForObject("SELECT MAX(id) FROM payouts", Long.class);
        String payout = "/api/admin/payouts/" + id;
        mvc.perform(get(payout + "/bank-details").cookie(hotel)).andExpect(status().isForbidden());
        mvc.perform(get(payout + "/bank-details").cookie(admin)).andExpect(jsonPath("$['IBAN or account number']").value("GB82WEST12345698765432"))
                .andExpect(header().string("Cache-Control", containsString("no-store")));
        mvc.perform(get("/api/payouts/" + id).cookie(wheels)).andExpect(status().isNotFound());

        // money on its way to the partner can't also be refunded
        long stay = db.queryForObject("SELECT booking_id FROM payments WHERE id = ?", Long.class, one);
        mvc.perform(put("/api/hotel-partner/bookings/" + stay + "/status").contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CANCELLED\"}").cookie(hotel))
                .andExpect(status().is4xxClientError());
        assertEquals("PAID", db.queryForObject("SELECT status FROM payments WHERE id = ?", String.class, one));

        // cancelled before it was sent: due again. Then sent for real, once.
        mvc.perform(jsonPost(payout + "/cancel", admin, "")).andExpect(status().isOk());
        mvc.perform(jsonPost(payout + "/sent", admin, "{\"reference\":\"UTR1\"}")).andExpect(status().isConflict());
        mvc.perform(jsonPost(pay, admin, "")).andExpect(status().isOk());
        id = db.queryForObject("SELECT MAX(id) FROM payouts", Long.class);
        payout = "/api/admin/payouts/" + id;
        mvc.perform(jsonPost(payout + "/sent", admin, "{\"reference\":\"\"}")).andExpect(status().isBadRequest());
        mvc.perform(jsonPost(payout + "/sent", admin, "{\"reference\":\"UTR123456\"}")).andExpect(status().isOk());
        mvc.perform(jsonPost(payout + "/sent", admin, "{\"reference\":\"UTR123456\"}")).andExpect(status().isConflict());
        mvc.perform(jsonPost(payout + "/cancel", admin, "")).andExpect(status().isConflict());
        Assertions.assertNull(db.queryForObject("SELECT details_enc FROM payouts WHERE id = ?", String.class, id));
        mvc.perform(get("/api/payouts").cookie(hotel)).andExpect(jsonPath("$.netPaise.READY").value(0)).andExpect(jsonPath("$.netPaise.PAID_OUT").value(1080000))
                .andExpect(jsonPath("$.payouts[0].reference").value("UTR123456")).andExpect(jsonPath("$.payouts.length()").value(1));
        mvc.perform(get("/api/payouts/" + id).cookie(hotel)).andExpect(jsonPath("$.lines.length()").value(2));
        Assertions.assertEquals(1, db.queryForObject("SELECT COUNT(*) FROM notifications WHERE subject = 'We''ve sent you ₹10,800' AND body LIKE '%UTR123456%'", Integer.class));
    }

    @Test @Order(93)
    void travellersCanChangeTheirNameAndPhone() throws Exception {
        Cookie asha = login("asha");
        mvc.perform(jsonPut("/api/account/profile", asha, "{\"fullName\":\"Asha Rao\",\"phone\":\"12\"}")).andExpect(status().isBadRequest());
        mvc.perform(jsonPut("/api/account/profile", asha, "{\"fullName\":\"Asha Rao\",\"phone\":\"\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.fullName").value("Asha Rao"));
        mvc.perform(get("/api/auth/me").cookie(asha)).andExpect(jsonPath("$.fullName").value("Asha Rao")).andExpect(jsonPath("$.email").value("asha@travvy.example"));
        mvc.perform(put("/api/account/profile").contentType(MediaType.APPLICATION_JSON).content("{\"fullName\":\"X Y\"}")).andExpect(status().isUnauthorized());
    }

    @Test @Order(90)
    void agenciesAndMessages() throws Exception {
        // found by where a trip starts and where it goes
        mvc.perform(get("/api/agencies")).andExpect(status().isOk()).andExpect(jsonPath("$[*].name", hasItems("Coastal Trails Co", "Albion Rail Journeys")));
        mvc.perform(get("/api/agencies").param("from", "london").param("to", "paris"))
                .andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].name").value("Albion Rail Journeys")).andExpect(jsonPath("$[0].startsFrom[0]").value("London, United Kingdom"));
        mvc.perform(get("/api/agencies").param("from", "london").param("to", "kenya")).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/agencies").param("from", "nairobi")).andExpect(jsonPath("$[*].name", contains("Savanna Roads Safaris")));
        mvc.perform(get("/api/packages").param("from", "nairobi")).andExpect(jsonPath("$[*].name", contains("Mara Weekend from Nairobi")));
        mvc.perform(get("/api/agencies/2")).andExpect(status().isOk()).andExpect(jsonPath("$.contact.city").value("Panaji")).andExpect(jsonPath("$.trips", not(empty())));
        mvc.perform(get("/api/agencies/3")).andExpect(status().isNotFound()); // a traveller
        mvc.perform(get("/api/packages/2")).andExpect(jsonPath("$.agencyId").value(2));

        // its own page: only the agency edits it, and a move takes the badge away
        Cookie asha = login("asha"), coastal = login("coastal"), admin = login("admin");
        String page = "{\"address\":\"%s\",\"city\":\"Panaji\",\"country\":\"India\",\"phone\":\"9000000002\",\"website\":\"%s\"}";
        mvc.perform(put("/api/partner/agency").cookie(asha).contentType(MediaType.APPLICATION_JSON).content(page.formatted("1 New Road", ""))).andExpect(status().isForbidden());
        mvc.perform(put("/api/partner/agency").cookie(admin).contentType(MediaType.APPLICATION_JSON).content(page.formatted("1 New Road", ""))).andExpect(status().isNotFound());
        mvc.perform(put("/api/partner/agency").cookie(coastal).contentType(MediaType.APPLICATION_JSON).content(page.formatted("1 New Road", "javascript:alert(1)"))).andExpect(status().isBadRequest());
        mvc.perform(put("/api/partner/agency").cookie(coastal).contentType(MediaType.APPLICATION_JSON).content(page.formatted("1 New Road", "https://example.com"))).andExpect(status().isOk());
        mvc.perform(get("/api/agencies/2")).andExpect(jsonPath("$.verified").value(false)).andExpect(jsonPath("$.contact.address").value("1 New Road"));
        mvc.perform(get("/api/admin/agencies").cookie(coastal)).andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/agencies/2/verify").cookie(admin).contentType(MediaType.APPLICATION_JSON)).andExpect(jsonPath("$.verified").value(true));

        // a conversation: sign-in needed, both sides see it, nobody else does
        mvc.perform(jsonPost("/api/agencies/2/messages", null, "{\"message\":\"Hi\"}")).andExpect(status().isUnauthorized());
        mvc.perform(jsonPost("/api/agencies/2/messages", coastal, "{\"message\":\"Hi\"}")).andExpect(status().isBadRequest());
        mvc.perform(jsonPost("/api/agencies/2/messages", asha, "{\"message\":\" \"}")).andExpect(status().isBadRequest());
        long before = outbox.count();
        long chat = json.readTree(mvc.perform(jsonPost("/api/agencies/2/messages", asha, "{\"message\":\"Is March good?\",\"packageId\":2}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("chatId").asLong();
        mvc.perform(jsonPost("/api/agencies/2/messages", asha, "{\"message\":\"For four people.\"}")).andExpect(jsonPath("$.chatId").value(chat));
        org.junit.jupiter.api.Assertions.assertEquals(before + 1, outbox.count(), "one email for a batch of unread messages");
        mvc.perform(get("/api/chats/unread").cookie(coastal)).andExpect(jsonPath("$.unread").value(2));
        mvc.perform(get("/api/chats").cookie(coastal)).andExpect(jsonPath("$[0].with").value("Asha Traveller")).andExpect(jsonPath("$[0].last").value("For four people."));
        mvc.perform(get("/api/chats/" + chat).cookie(admin)).andExpect(status().isNotFound());
        mvc.perform(jsonPost("/api/chats/" + chat, admin, "{\"message\":\"Hi\"}")).andExpect(status().isNotFound());
        mvc.perform(get("/api/chats/" + chat).cookie(coastal)).andExpect(jsonPath("$.lines", hasSize(2))).andExpect(jsonPath("$.lines[0].packageName").value("Kerala Backwaters & Hills")).andExpect(jsonPath("$.lines[0].mine").value(false));
        mvc.perform(get("/api/chats/unread").cookie(coastal)).andExpect(jsonPath("$.unread").value(0));
        mvc.perform(jsonPost("/api/chats/" + chat, coastal, "{\"message\":\"Yes, warm and dry.\"}")).andExpect(jsonPath("$.lines", hasSize(3)));
        mvc.perform(get("/api/chats/unread").cookie(asha)).andExpect(jsonPath("$.unread").value(1));
        mvc.perform(get("/api/account/export").cookie(asha)).andExpect(status().isOk()).andExpect(content().string(containsString("Yes, warm and dry.")));
    }
}
