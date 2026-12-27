package com.travvy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.context.annotation.Bean;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.time.LocalDate;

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
                .andExpect(jsonPath("$.featured", hasSize(5)))
                .andExpect(jsonPath("$.stats.packages").value(5))
                .andExpect(jsonPath("$.testimonials[0].authorName").value("Asha Traveller"));
        mvc.perform(get("/api/packages").param("category", "Heritage"))
                .andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].name").value("Royal Rajasthan Circuit"));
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
        mvc.perform(get("/api/packages/2")).andExpect(jsonPath("$.ratingAvg").value(4.0)).andExpect(jsonPath("$.ratingCount").value(1));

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
                .andExpect(jsonPath("$.packages", hasSize(5)))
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
}
