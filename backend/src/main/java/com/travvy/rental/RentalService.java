package com.travvy.rental;

import com.travvy.domain.*;
import com.travvy.explore.Geo;
import com.travvy.explore.WorldCities;
import com.travvy.rental.RentalDto.*;
import com.travvy.rental.RentalPricing.Quote;
import com.travvy.repo.RentalShopRepository;
import com.travvy.repo.UserRepository;
import com.travvy.repo.VehicleBookingRepository;
import com.travvy.repo.VehicleRepository;
import com.travvy.security.AuthUser;
import com.travvy.booking.BookingKind;
import com.travvy.booking.BookingSummary;
import com.travvy.notify.Notifier;
import com.travvy.payment.PaymentService;
import com.travvy.web.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAccessor;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Vehicle rentals: travellers find shops near a point, see live prices and availability for their
 * times, and book; rental partners run their shops; admins verify shops.
 */
@Service
public class RentalService {
    static final Duration MIN_NOTICE = Duration.ofMinutes(30);
    static final Duration MAX_LENGTH = Duration.ofDays(30);
    static final Duration MAX_AHEAD = Duration.ofDays(180);

    private final RentalShopRepository shops;
    private final VehicleRepository vehicles;
    private final VehicleBookingRepository bookings;
    private final UserRepository users;
    private final Clock clock;
    private final PaymentService payments;
    private final Notifier notifier;
    private final WorldCities cities;

    public RentalService(RentalShopRepository shops, VehicleRepository vehicles, VehicleBookingRepository bookings,
                         UserRepository users, PaymentService payments, Notifier notifier, WorldCities cities) {
        this.cities = cities;
        this.payments = payments;
        this.notifier = notifier;
        this.shops = shops;
        this.vehicles = vehicles;
        this.bookings = bookings;
        this.users = users;
        this.clock = Clock.systemUTC();
    }

    public record Period(Instant start, Instant end) {}

    /** Pick-up and return as typed: wall-clock times at the shop ("2026-05-01T09:00"), or exact times with an offset. */
    record Times(String start, String end) {
        /** Optional times from query strings: both or neither. */
        static Times of(String start, String end) {
            if (blank(start) && blank(end)) return null;
            if (blank(start) || blank(end)) throw ApiException.bad("Choose both a pick-up and a return time.");
            Times t = new Times(start, end);
            t.at(ZoneOffset.UTC); // check the shape even when no shop is found
            return t;
        }

        Period at(ZoneId shop) {
            Instant s = instant(start, shop), e = instant(end, shop);
            if (!e.isAfter(s)) throw ApiException.bad("The return time must be after the pick-up time.");
            if (Duration.between(s, e).compareTo(MAX_LENGTH) > 0) throw ApiException.bad("Rentals can be up to 30 days long.");
            return new Period(s, e);
        }
    }

    private static Instant instant(String v, ZoneId shop) {
        try {
            TemporalAccessor t = DateTimeFormatter.ISO_DATE_TIME.parseBest(v.trim(), OffsetDateTime::from, LocalDateTime::from);
            return t instanceof OffsetDateTime o ? o.toInstant() : ((LocalDateTime) t).atZone(shop).toInstant();
        } catch (DateTimeException ex) {
            throw ApiException.bad("Times must look like 2026-05-01T09:00.");
        }
    }

    // ---------------------------------------------------------------- public search

    @Transactional(readOnly = true)
    public NearbyShops nearby(Double lat, Double lng, Double radiusKm, String type, Integer seats, String start, String end) {
        if (lat == null || lng == null) throw ApiException.bad("Location is required.");
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) throw ApiException.bad("That location is not valid.");
        double radius = radiusKm == null ? 5 : radiusKm;
        if (radius < 0.5 || radius > 25) throw ApiException.bad("Search within 0.5 to 25 km.");
        int minSeats = seats == null ? 1 : seats;
        if (minSeats < 1 || minSeats > 20) throw ApiException.bad("Seats must be between 1 and 20.");
        VehicleType wanted = parseType(type);
        Times p = Times.of(start, end);

        List<RentalShop> found = shops.findInBox(lat - Geo.latDeg(radius), lat + Geo.latDeg(radius),
                        lng - Geo.lngDeg(radius, lat), lng + Geo.lngDeg(radius, lat)).stream()
                .filter(s -> Geo.km(lat, lng, s.getLat(), s.getLng()) <= radius).toList();
        Map<Long, List<Vehicle>> byShop = vehicles.findActiveByShops(found.stream().map(RentalShop::getId).toList()).stream()
                .filter(v -> wanted == null || v.getType() == wanted)
                .filter(v -> v.getSeats() >= minSeats)
                .collect(Collectors.groupingBy(v -> v.getShop().getId()));

        List<ShopCard> cards = found.stream()
                .filter(s -> byShop.containsKey(s.getId()))
                .map(s -> card(s, Geo.round(Geo.km(lat, lng, s.getLat(), s.getLng()), 2), byShop.get(s.getId()), p))
                .sorted(Comparator.comparing(ShopCard::distanceKm))
                .toList();
        return new NearbyShops(Geo.round(lat, 3), Geo.round(lng, 3), radius, p == null ? null : p.start(), p == null ? null : p.end(), cards);
    }

    @Transactional(readOnly = true)
    public ShopCard shop(long id, String start, String end) {
        RentalShop s = shops.findById(id).filter(RentalShop::isActive).orElseThrow(ApiException::notFound);
        return card(s, null, vehicles.findActiveByShops(List.of(id)), Times.of(start, end));
    }

    /** Verified shops from anywhere, newest first, for the home page. */
    @Transactional(readOnly = true)
    public List<ShopCard> featured(int limit) {
        List<RentalShop> found = shops.findFeatured(org.springframework.data.domain.PageRequest.of(0, Math.max(1, Math.min(200, limit))));
        Map<Long, List<Vehicle>> byShop = vehicles.findActiveByShops(found.stream().map(RentalShop::getId).toList()).stream()
                .collect(Collectors.groupingBy(v -> v.getShop().getId()));
        return found.stream().filter(s -> byShop.containsKey(s.getId())).map(s -> card(s, null, byShop.get(s.getId()), null)).toList();
    }

    @Transactional(readOnly = true)
    public QuoteView quote(long vehicleId, String start, String end, Integer units) {
        Vehicle v = vehicles.findById(vehicleId).filter(x -> x.isActive() && x.getShop().isActive()).orElseThrow(ApiException::notFound);
        Times t = Times.of(start, end);
        if (t == null) throw ApiException.bad("Choose a pick-up and a return time.");
        Period p = t.at(v.getShop().zone());
        int n = units == null ? 1 : units;
        return new QuoteView(v.getId(), price(v, p, n), available(v, p));
    }

    private ShopCard card(RentalShop s, Double distanceKm, List<Vehicle> list, Times t) {
        Period p = t == null ? null : t.at(s.zone());
        List<VehicleCard> vc = list.stream().map(v -> vehicleCard(v, p)).toList();
        BigDecimal from = list.stream().map(Vehicle::getPricePerDay).min(Comparator.naturalOrder()).orElse(null);
        return new ShopCard(s.getId(), s.getName(), s.getCity(), s.getAddress(), s.getLat(), s.getLng(), distanceKm, s.isVerified(),
                s.getOpenHours(), s.getPhone(), s.getDescription(), from, vc, s.zone().getId());
    }

    private VehicleCard vehicleCard(Vehicle v, Period p) {
        Integer avail = null;
        Quote q = null;
        String err = null;
        if (p != null) {
            avail = available(v, p);
            try {
                q = RentalPricing.quote(v.getPricePerHour(), v.getPricePerDay(), v.getMinHours(), v.getDeposit(),
                        Duration.between(p.start(), p.end()), 1);
            } catch (IllegalArgumentException ex) {
                err = ex.getMessage();
            }
        }
        return new VehicleCard(v.getId(), v.getType(), v.getType().label(), v.getModel(), v.getSeats(), v.getPricePerHour(),
                v.getPricePerDay(), v.getDeposit(), v.getMinHours(), v.isLicenceRequired(), v.getIncludes(), v.getUnits(),
                v.getImageUrl(), avail, q, err);
    }

    private int available(Vehicle v, Period p) {
        return (int) Math.max(0, v.getUnits() - bookings.unitsHeld(v.getId(), p.start(), p.end()));
    }

    private static Quote price(Vehicle v, Period p, int units) {
        try {
            return RentalPricing.quote(v.getPricePerHour(), v.getPricePerDay(), v.getMinHours(), v.getDeposit(),
                    Duration.between(p.start(), p.end()), units);
        } catch (IllegalArgumentException ex) {
            throw ApiException.bad(ex.getMessage());
        }
    }

    // ---------------------------------------------------------------- traveller bookings

    @Transactional
    public RentalBookingView book(AuthUser u, BookRequest r) {
        Vehicle v = vehicles.findForUpdate(r.vehicleId()).filter(x -> x.isActive() && x.getShop().isActive())
                .orElseThrow(ApiException::notFound);
        Period p = new Times(r.startAt(), r.endAt()).at(v.getShop().zone());
        Instant now = clock.instant();
        if (p.start().isBefore(now.plus(MIN_NOTICE))) throw ApiException.bad("Pick-up must be at least 30 minutes from now, local time at the shop.");
        if (p.start().isAfter(now.plus(MAX_AHEAD))) throw ApiException.bad("You can book up to 6 months ahead.");
        if (v.isLicenceRequired() && !r.licenceConfirmed())
            throw ApiException.bad("Please confirm you have a valid driving licence for this vehicle.");
        if (r.units() > v.getUnits()) throw ApiException.bad("This shop has " + v.getUnits() + " of this vehicle.");
        Quote q = price(v, p, r.units());
        int free = available(v, p);
        if (free < r.units())
            throw new ApiException(HttpStatus.CONFLICT, free == 0
                    ? "This vehicle is already booked for those times. Try other times or another vehicle."
                    : "Only " + free + " left for those times.");
        String notes = blank(r.notes()) ? null : r.notes().trim();
        VehicleBooking b = bookings.save(new VehicleBooking(users.getReferenceById(u.id()), v, p.start(), p.end(), r.units(),
                q.total(), q.deposit(), r.phone().trim(), notes));
        notifier.requested(BookingSummary.of(b));
        return RentalBookingView.of(b, false);
    }

    @Transactional(readOnly = true)
    public List<RentalBookingView> mine(AuthUser u) {
        List<VehicleBooking> list = bookings.findByUserIdOrderByStartAtDesc(u.id());
        var paid = payments.states(BookingKind.RENTAL, list.stream().map(VehicleBooking::getId).toList());
        return list.stream().map(b -> RentalBookingView.of(b, false, paid.get(b.getId()))).toList();
    }

    private VehicleBooking own(AuthUser u, long id) {
        VehicleBooking b = bookings.findWithDetails(id).orElseThrow(ApiException::notFound);
        if (b.getUser().getId() != u.id()) throw ApiException.notFound(); // don't reveal other people's bookings
        return b;
    }

    @Transactional(readOnly = true)
    public RentalBookingView get(AuthUser u, long id) { return RentalBookingView.of(own(u, id), false, payments.state(BookingKind.RENTAL, id)); }

    @Transactional
    public RentalBookingView cancel(AuthUser u, long id) {
        VehicleBooking b = own(u, id);
        if (!b.isCancellable(clock.instant()))
            throw new ApiException(HttpStatus.CONFLICT, "This rental can no longer be cancelled online. Please call the shop.");
        b.setStatus(BookingStatus.CANCELLED);
        boolean refund = payments.onCancelled(BookingKind.RENTAL, id);
        notifier.cancelledByTraveller(BookingSummary.of(b), refund);
        return RentalBookingView.of(b, false, payments.state(BookingKind.RENTAL, id));
    }

    // ---------------------------------------------------------------- rental partners

    private RentalShop ownShop(AuthUser u, long id) {
        RentalShop s = shops.findById(id).orElseThrow(ApiException::notFound);
        if (!u.isAdmin() && s.getOwner().getId() != u.id()) throw ApiException.notFound();
        return s;
    }

    private Vehicle ownVehicle(AuthUser u, long id) {
        Vehicle v = vehicles.findById(id).orElseThrow(ApiException::notFound);
        ownShop(u, v.getShop().getId());
        return v;
    }

    @Transactional(readOnly = true)
    public Dashboard dashboard(AuthUser u) {
        List<RentalShop> mine = shops.findByOwnerIdOrderByNameAsc(u.id());
        List<Long> ids = mine.stream().map(RentalShop::getId).toList();
        Map<Long, List<PartnerVehicle>> vs = vehicles.findAllByShops(ids).stream().map(PartnerVehicle::of)
                .collect(Collectors.groupingBy(PartnerVehicle::shopId));
        List<VehicleBooking> bk = ids.isEmpty() ? List.of() : bookings.findByShops(ids);
        Instant now = clock.instant();
        BigDecimal earned = bk.stream().filter(b -> b.getStatus() == BookingStatus.COMPLETED)
                .map(VehicleBooking::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        long pending = bk.stream().filter(b -> b.getStatus() == BookingStatus.PENDING).count();
        long upcoming = bk.stream().filter(b -> b.getStatus() == BookingStatus.CONFIRMED && b.getStartAt().isAfter(now)).count();
        long vehicleCount = vs.values().stream().mapToLong(List::size).sum();
        List<PartnerShop> ps = mine.stream().map(s -> partnerShop(s, vs.getOrDefault(s.getId(), List.of()))).toList();
        return new Dashboard(new Stats(mine.size(), vehicleCount, pending, upcoming, earned), ps,
                withPayments(bk));
    }

    private static PartnerShop partnerShop(RentalShop s, List<PartnerVehicle> v) {
        return new PartnerShop(s.getId(), s.getName(), s.getCity(), s.getAddress(), s.getLat(), s.getLng(), s.getPhone(),
                s.getOpenHours(), s.getDescription(), s.isVerified(), s.isActive(), v);
    }

    @Transactional(readOnly = true)
    public PartnerShop partnerShop(AuthUser u, long id) {
        RentalShop s = ownShop(u, id);
        return partnerShop(s, vehicles.findAllByShops(List.of(id)).stream().map(PartnerVehicle::of).toList());
    }

    @Transactional
    public long createShop(AuthUser u, ShopForm f) {
        RentalShop s = new RentalShop(users.getReferenceById(u.id()));
        apply(s, f, u);
        return shops.save(s).getId();
    }

    @Transactional
    public void updateShop(AuthUser u, long id, ShopForm f) { apply(ownShop(u, id), f, u); }

    private void apply(RentalShop s, ShopForm f, AuthUser u) {
        boolean moved = s.getId() != null && (Geo.km(s.getLat(), s.getLng(), f.lat(), f.lng()) > 0.05
                || !s.getName().equals(f.name().trim()));
        s.setName(f.name().trim());
        s.setCity(f.city().trim());
        s.setLat(f.lat());
        s.setLng(f.lng());
        s.setTimeZone(cities.zone(f.lat(), f.lng()));
        s.setAddress(f.address().trim());
        s.setPhone(f.phone().trim());
        s.setOpenHours(trimOrNull(f.openHours()));
        s.setDescription(trimOrNull(f.description()));
        // a new name or location has to be checked again by Travvy
        if (moved && !u.isAdmin()) s.setVerified(false);
    }

    @Transactional
    public boolean toggleShop(AuthUser u, long id) {
        RentalShop s = ownShop(u, id);
        s.setActive(!s.isActive());
        return s.isActive();
    }

    @Transactional(readOnly = true)
    public PartnerVehicle vehicle(AuthUser u, long id) { return PartnerVehicle.of(ownVehicle(u, id)); }

    @Transactional
    public long createVehicle(AuthUser u, long shopId, VehicleForm f) {
        Vehicle v = new Vehicle(ownShop(u, shopId));
        apply(v, f);
        return vehicles.save(v).getId();
    }

    @Transactional
    public void updateVehicle(AuthUser u, long id, VehicleForm f) { apply(ownVehicle(u, id), f); }

    private static void apply(Vehicle v, VehicleForm f) {
        if (f.pricePerHour() != null && f.pricePerHour().compareTo(f.pricePerDay()) > 0)
            throw ApiException.bad("The hourly price can't be more than the day price.");
        v.setType(f.type());
        v.setModel(f.model().trim());
        v.setSeats(f.seats());
        v.setPricePerHour(f.pricePerHour());
        v.setPricePerDay(f.pricePerDay());
        v.setDeposit(f.deposit());
        v.setMinHours(f.minHours());
        v.setLicenceRequired(f.licenceRequired());
        v.setIncludes(trimOrNull(f.includes()));
        v.setUnits(f.units());
        v.setImageUrl(trimOrNull(f.imageUrl()));
    }

    @Transactional
    public boolean toggleVehicle(AuthUser u, long id) {
        Vehicle v = ownVehicle(u, id);
        v.setActive(!v.isActive());
        return v.isActive();
    }

    private static final Map<BookingStatus, Set<BookingStatus>> NEXT = Map.of(
            BookingStatus.PENDING, EnumSet.of(BookingStatus.CONFIRMED, BookingStatus.CANCELLED),
            BookingStatus.CONFIRMED, EnumSet.of(BookingStatus.COMPLETED, BookingStatus.CANCELLED));

    @Transactional
    public RentalBookingView setStatus(AuthUser u, long bookingId, BookingStatus status) {
        VehicleBooking b = bookings.findWithDetails(bookingId).orElseThrow(ApiException::notFound);
        ownShop(u, b.getVehicle().getShop().getId());
        if (!NEXT.getOrDefault(b.getStatus(), Set.of()).contains(status))
            throw new ApiException(HttpStatus.CONFLICT, "A " + b.getStatus().name().toLowerCase() + " rental can't be marked "
                    + status.name().toLowerCase() + ".");
        b.setStatus(status);
        boolean refund = status == BookingStatus.CANCELLED && payments.onCancelled(BookingKind.RENTAL, bookingId);
        notifier.statusChanged(BookingSummary.of(b), status, refund);
        return RentalBookingView.of(b, true, payments.state(BookingKind.RENTAL, bookingId));
    }

    private List<RentalBookingView> withPayments(List<VehicleBooking> bk) {
        var paid = payments.states(BookingKind.RENTAL, bk.stream().map(VehicleBooking::getId).toList());
        return bk.stream().map(b -> RentalBookingView.of(b, true, paid.get(b.getId()))).toList();
    }

    // ---------------------------------------------------------------- admin

    @Transactional(readOnly = true)
    public List<AdminShop> adminShops() {
        return shops.findAllWithOwner().stream().map(s -> new AdminShop(s.getId(), s.getName(), s.getCity(), s.getAddress(),
                s.getPhone(), s.getOwner().getFullName(), s.getOwner().getEmail(), s.isVerified(), s.isActive(), s.getCreatedAt())).toList();
    }

    @Transactional
    public boolean toggleVerified(long id) {
        RentalShop s = shops.findById(id).orElseThrow(ApiException::notFound);
        s.setVerified(!s.isVerified());
        return s.isVerified();
    }

    // ---------------------------------------------------------------- helpers

    private static VehicleType parseType(String type) {
        if (blank(type)) return null;
        try {
            return VehicleType.valueOf(type.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw ApiException.bad("Unknown vehicle type.");
        }
    }

    private static boolean blank(String s) { return s == null || s.isBlank(); }

    private static String trimOrNull(String s) { return blank(s) ? null : s.trim(); }
}
