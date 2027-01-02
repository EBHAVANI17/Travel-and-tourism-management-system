package com.travvy.agency;

import com.travvy.agency.AgencyDto.*;
import com.travvy.repo.PackageRepository;
import com.travvy.repo.ReviewRepository;
import com.travvy.web.ApiException;
import com.travvy.web.Dto.PackageCard;
import com.travvy.web.Dto.ReviewView;
import com.travvy.domain.TourPackage;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Objects;

/** Travel agencies anywhere in the world: find one by where trips start and go, its page, and its owner's edits. */
@Service
public class AgencyService {
    private final JdbcTemplate jdbc;
    private final PackageRepository packages;
    private final ReviewRepository reviews;

    public AgencyService(JdbcTemplate jdbc, PackageRepository packages, ReviewRepository reviews) {
        this.jdbc = jdbc;
        this.packages = packages;
        this.reviews = reviews;
    }

    private static String like(String s) {
        return s == null || s.isBlank() ? "%" : "%" + s.trim().toLowerCase().replace("\\", "").replace("%", "").replace("_", "") + "%";
    }

    /**
     * Agencies with a trip that starts and goes where asked. Without a destination, an agency based at the
     * starting place counts too, even before it has listed a trip.
     */
    @Transactional(readOnly = true)
    public List<AgencyCard> search(String from, String to, String name) {
        String f = like(from), t = like(to);
        return jdbc.query("""
                SELECT u.id, COALESCE(u.company_name, u.full_name) AS name, a.city, a.country, a.about, COALESCE(a.verified, FALSE) AS verified,
                       (array_agg(p.image_url ORDER BY p.featured DESC, p.id) FILTER (WHERE p.id IS NOT NULL))[1] AS image,
                       COUNT(p.id) AS trips, array_agg(DISTINCT p.location) FILTER (WHERE p.id IS NOT NULL) AS goes_to,
                       array_agg(DISTINCT p.start_from) FILTER (WHERE p.start_from IS NOT NULL) AS starts_from, MIN(p.price) AS from_price,
                       ROUND(SUM(p.rating_avg * p.rating_count) / NULLIF(SUM(p.rating_count), 0), 2) AS rating, COALESCE(SUM(p.rating_count), 0) AS ratings
                FROM users u
                LEFT JOIN agencies a ON a.user_id = u.id
                LEFT JOIN tour_packages p ON p.agency_id = u.id AND p.active
                     AND lower(COALESCE(p.start_from, p.location)) LIKE ? AND (lower(p.location) LIKE ? OR lower(p.name) LIKE ?)
                WHERE u.role = 'AGENCY' AND u.deleted_at IS NULL AND lower(COALESCE(u.company_name, u.full_name)) LIKE ?
                GROUP BY u.id, a.user_id
                HAVING COUNT(p.id) > 0 OR (? = '%' AND lower(a.city || ', ' || a.country) LIKE ?)
                ORDER BY COALESCE(a.verified, FALSE) DESC, COUNT(p.id) DESC, u.id LIMIT 60""",
                (rs, i) -> new AgencyCard(rs.getLong("id"), rs.getString("name"), rs.getString("city"), rs.getString("country"), rs.getString("about"),
                        rs.getBoolean("verified"), rs.getString("image"), rs.getInt("trips"), strings(rs, "goes_to"), strings(rs, "starts_from"),
                        rs.getBigDecimal("from_price"), Objects.requireNonNullElse(rs.getBigDecimal("rating"), BigDecimal.ZERO), rs.getInt("ratings")),
                f, t, t, like(name), t, f);
    }

    private static List<String> strings(ResultSet rs, String column) throws SQLException {
        var array = rs.getArray(column);
        return array == null ? List.of() : List.of((String[]) array.getArray());
    }

    @Transactional(readOnly = true)
    public AgencyPage page(long id) {
        String name = name(id);
        List<TourPackage> trips = packages.findByAgencyIdOrderByCreatedAtDesc(id).stream().filter(TourPackage::isActive).toList();
        int count = trips.stream().mapToInt(TourPackage::getRatingCount).sum();
        BigDecimal sum = trips.stream().map(p -> p.getRatingAvg().multiply(BigDecimal.valueOf(p.getRatingCount()))).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new AgencyPage(id, name, profile(id), Boolean.TRUE.equals(one("SELECT verified FROM agencies WHERE user_id = ?", Boolean.class, id)),
                count == 0 ? BigDecimal.ZERO : sum.divide(BigDecimal.valueOf(count), 2, java.math.RoundingMode.HALF_UP), count,
                trips.stream().map(PackageCard::of).toList(),
                reviews.findByTourPackageAgencyIdAndTourPackageActiveTrueOrderByCreatedAtDesc(id, PageRequest.of(0, 6)).stream().map(ReviewView::of).toList());
    }

    /** The agency's name, or 404 when there is no such agency. */
    String name(long id) {
        String name = one("SELECT COALESCE(company_name, full_name) FROM users WHERE id = ? AND role = 'AGENCY' AND deleted_at IS NULL", String.class, id);
        if (name == null) throw ApiException.notFound();
        return name;
    }

    private <T> T one(String sql, Class<T> type, Object... args) {
        return jdbc.queryForList(sql, type, args).stream().findFirst().orElse(null);
    }

    /** What the agency has filled in, or null before it has. */
    @Transactional(readOnly = true)
    public AgencyForm profile(long id) {
        return jdbc.query("SELECT * FROM agencies WHERE user_id = ?", (rs, i) -> new AgencyForm(rs.getString("about"), rs.getString("address"),
                rs.getString("city"), rs.getString("country"), rs.getString("phone"), rs.getString("whatsapp"), rs.getString("website"),
                rs.getString("languages"), rs.getObject("since_year", Integer.class), rs.getObject("lat", Double.class), rs.getObject("lng", Double.class)), id)
                .stream().findFirst().orElse(null);
    }

    private static String clean(String s) { return s == null || s.isBlank() ? null : s.trim(); }

    /** A move to another address means Travvy checks the agency again. */
    @Transactional
    public void save(long id, AgencyForm f) {
        name(id);
        if ((f.lat() == null) != (f.lng() == null)) throw ApiException.bad("Please give both latitude and longitude, or neither.");
        jdbc.update("""
                INSERT INTO agencies (user_id, about, address, city, country, phone, whatsapp, website, languages, since_year, lat, lng)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (user_id) DO UPDATE SET about = EXCLUDED.about, address = EXCLUDED.address, city = EXCLUDED.city, country = EXCLUDED.country,
                    phone = EXCLUDED.phone, whatsapp = EXCLUDED.whatsapp, website = EXCLUDED.website, languages = EXCLUDED.languages,
                    since_year = EXCLUDED.since_year, lat = EXCLUDED.lat, lng = EXCLUDED.lng,
                    verified = agencies.verified AND (agencies.address, agencies.city, agencies.country) = (EXCLUDED.address, EXCLUDED.city, EXCLUDED.country)""",
                id, clean(f.about()), f.address().trim(), f.city().trim(), f.country().trim(), f.phone().trim(), clean(f.whatsapp()),
                clean(f.website()), clean(f.languages()), f.sinceYear(), f.lat(), f.lng());
    }

    // ---------- admin ----------
    @Transactional(readOnly = true)
    public List<AdminAgency> all() {
        return jdbc.query("""
                SELECT u.id, COALESCE(u.company_name, u.full_name) AS name, u.full_name, u.email, a.address, a.city, a.country, a.phone, a.verified,
                       (SELECT COUNT(*) FROM tour_packages p WHERE p.agency_id = u.id AND p.active) AS trips
                FROM agencies a JOIN users u ON u.id = a.user_id WHERE u.deleted_at IS NULL ORDER BY a.verified, a.created_at DESC""",
                (rs, i) -> new AdminAgency(rs.getLong("id"), rs.getString("name"), rs.getString("address"), rs.getString("city"), rs.getString("country"),
                        rs.getString("phone"), rs.getString("full_name"), rs.getString("email"), rs.getInt("trips"), rs.getBoolean("verified")));
    }

    @Transactional
    public boolean toggleVerified(long id) {
        if (jdbc.update("UPDATE agencies SET verified = NOT verified WHERE user_id = ?", id) == 0) throw ApiException.notFound();
        return Boolean.TRUE.equals(one("SELECT verified FROM agencies WHERE user_id = ?", Boolean.class, id));
    }
}
