package com.travvy.agency;

import com.travvy.web.Dto.PackageCard;
import com.travvy.web.Dto.ReviewView;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Request and response shapes for travel agencies and messages to them. */
public final class AgencyDto {
    private AgencyDto() {}

    /** `trips`, `goesTo`, `startsFrom` and `fromPrice` count only the trips that match the search. */
    public record AgencyCard(long id, String name, String city, String country, String about, boolean verified, String imageUrl,
                             int trips, List<String> goesTo, List<String> startsFrom, BigDecimal fromPrice, BigDecimal ratingAvg, int ratingCount) {}

    public record AgencyPage(long id, String name, AgencyForm contact, boolean verified, BigDecimal ratingAvg, int ratingCount,
                             List<PackageCard> trips, List<ReviewView> reviews) {}

    /** What an agency tells travellers about itself. Everything here is public. */
    public record AgencyForm(
            @Size(max = 1000, message = "Keep the introduction under 1000 characters.") String about,
            @NotBlank(message = "Please enter your office address.") @Size(max = 255) String address,
            @NotBlank(message = "Please enter your city.") @Size(max = 80) String city,
            @NotBlank(message = "Please enter your country.") @Size(max = 80) String country,
            @NotBlank(message = "Please enter a phone number.") @Pattern(regexp = PHONE, message = "Please enter a valid phone number.") String phone,
            @Pattern(regexp = "^$|^\\+[0-9 \\-]{7,19}$", message = "Write the WhatsApp number with its country code, like +44 20 7946 0000.") String whatsapp,
            @Size(max = 300) @Pattern(regexp = "^$|^https?://[^\\s\"'<>]+$", message = "The website must start with https:// or http://.") String website,
            @Size(max = 200) String languages,
            @Min(value = 1800, message = "Please check the year.") @Max(value = 2200, message = "Please check the year.") Integer sinceYear,
            @DecimalMin("-90") @DecimalMax("90") Double lat,
            @DecimalMin("-180") @DecimalMax("180") Double lng) {
        static final String PHONE = "^\\+?[0-9 \\-]{7,20}$";
    }

    public record AdminAgency(long id, String name, String address, String city, String country, String phone,
                              String ownerName, String ownerEmail, int trips, boolean verified) {}

    // ---------- messages ----------
    public record NewMessage(@NotBlank(message = "Please write a message.") @Size(max = 2000, message = "Messages can be up to 2000 characters.") String message,
                             Long packageId) {}

    /** `with` is the other person: the agency for a traveller, the traveller for an agency. */
    public record ChatCard(long id, String with, Long agencyId, String last, boolean lastMine, Instant lastAt, int unread) {}

    public record ChatLine(long id, boolean mine, String body, Long packageId, String packageName, Instant at) {}

    public record Chat(long id, String with, Long agencyId, List<ChatLine> lines) {}
}
