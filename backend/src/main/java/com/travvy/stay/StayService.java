package com.travvy.stay;

import com.travvy.domain.*;
import com.travvy.explore.Geo;
import com.travvy.explore.WorldCities;
import com.travvy.repo.HotelRepository;
import com.travvy.repo.RoomRepository;
import com.travvy.repo.StayBookingRepository;
import com.travvy.repo.UserRepository;
import com.travvy.security.AuthUser;
import com.travvy.stay.StayDto.*;
import com.travvy.stay.StayPricing.Held;
import com.travvy.stay.StayPricing.Quote;
import com.travvy.booking.BookingKind;
import com.travvy.booking.BookingSummary;
import com.travvy.notify.Notifier;
import com.travvy.payment.PaymentService;
import com.travvy.web.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Hotels, homestays and hostels: travellers find stays near a point with prices and free rooms for
 * their dates and book; hotel partners run their properties; admins verify them.
 */
@Service
public class StayService {
    static final int MAX_NIGHTS = 30;
    static final int MAX_DAYS_AHEAD = 365;

    private final HotelRepository hotels;
    private final RoomRepository rooms;
    private final StayBookingRepository bookings;
    private final UserRepository users;
    private final PaymentService payments;
    private final Notifier notifier;
    private final WorldCities cities;

    public StayService(HotelRepository hotels, RoomRepository rooms, StayBookingRepository bookings, UserRepository users,
                       PaymentService payments, Notifier notifier, WorldCities cities) {
        this.cities = cities;
        this.payments = payments;
        this.notifier = notifier;
        this.hotels = hotels;
        this.rooms = rooms;
        this.bookings = bookings;
        this.users = users;
    }

    /** Today where the property is. */
    static LocalDate today(Hotel h) { return LocalDate.now(h.zone()); }

    public record Dates(LocalDate checkIn, LocalDate checkOut) {}

    /** Optional dates from query strings: both or neither. Only shape is checked here, not booking rules. */
    static Dates dates(String checkIn, String checkOut) {
        if (blank(checkIn) && blank(checkOut)) return null;
        if (blank(checkIn) || blank(checkOut)) throw ApiException.bad("Choose both check-in and check-out dates.");
        LocalDate in = date(checkIn), out = date(checkOut);
        check(in, out);
        return new Dates(in, out);
    }

    private static void check(LocalDate in, LocalDate out) {
        if (!out.isAfter(in)) throw ApiException.bad("Check-out must be after check-in.");
        if (out.toEpochDay() - in.toEpochDay() > MAX_NIGHTS) throw ApiException.bad("Stays can be up to 30 nights.");
    }

    private static LocalDate date(String v) {
        try {
            return LocalDate.parse(v.trim());
        } catch (DateTimeParseException ex) {
            throw ApiException.bad("Dates must look like 2026-05-01.");
        }
    }

    // ---------------------------------------------------------------- public search

    @Transactional(readOnly = true)
    public NearbyStays nearby(Double lat, Double lng, Double radiusKm, String kind, Integer guests, String checkIn, String checkOut) {
        if (lat == null || lng == null) throw ApiException.bad("Location is required.");
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) throw ApiException.bad("That location is not valid.");
        double radius = radiusKm == null ? 5 : radiusKm;
        if (radius < 0.5 || radius > 25) throw ApiException.bad("Search within 0.5 to 25 km.");
        int g = guests == null ? 2 : guests;
        if (g < 1 || g > 20) throw ApiException.bad("Guests must be between 1 and 20.");
        HotelKind wanted = parseKind(kind);
        Dates d = dates(checkIn, checkOut);

        List<Hotel> found = hotels.findInBox(lat - Geo.latDeg(radius), lat + Geo.latDeg(radius),
                        lng - Geo.lngDeg(radius, lat), lng + Geo.lngDeg(radius, lat)).stream()
                .filter(h -> wanted == null || h.getKind() == wanted)
                .filter(h -> Geo.km(lat, lng, h.getLat(), h.getLng()) <= radius).toList();
        Map<Long, List<Room>> byHotel = rooms.findActiveByHotels(found.stream().map(Hotel::getId).toList()).stream()
                .collect(Collectors.groupingBy(r -> r.getHotel().getId()));
        List<HotelCard> cards = found.stream()
                .filter(h -> byHotel.containsKey(h.getId()))
                .map(h -> card(h, Geo.round(Geo.km(lat, lng, h.getLat(), h.getLng()), 2), byHotel.get(h.getId()), d, g))
                .sorted(Comparator.comparing(HotelCard::distanceKm))
                .toList();
        return new NearbyStays(Geo.round(lat, 3), Geo.round(lng, 3), radius, d == null ? null : d.checkIn(),
                d == null ? null : d.checkOut(), g, cards);
    }

    @Transactional(readOnly = true)
    public List<HotelCard> featured(int limit) {
        List<Hotel> found = hotels.findFeatured(org.springframework.data.domain.PageRequest.of(0, Math.max(1, Math.min(200, limit))));
        Map<Long, List<Room>> byHotel = rooms.findActiveByHotels(found.stream().map(Hotel::getId).toList()).stream()
                .collect(Collectors.groupingBy(r -> r.getHotel().getId()));
        return found.stream().filter(h -> byHotel.containsKey(h.getId())).map(h -> card(h, null, byHotel.get(h.getId()), null, 2)).toList();
    }

    @Transactional(readOnly = true)
    public HotelCard hotel(long id, String checkIn, String checkOut, Integer guests) {
        Hotel h = hotels.findById(id).filter(Hotel::isActive).orElseThrow(ApiException::notFound);
        int g = guests == null ? 2 : Math.max(1, Math.min(20, guests));
        return card(h, null, rooms.findActiveByHotels(List.of(id)), dates(checkIn, checkOut), g);
    }

    @Transactional(readOnly = true)
    public QuoteView quote(long roomId, String checkIn, String checkOut, Integer count) {
        Room r = rooms.findById(roomId).filter(x -> x.isActive() && x.getHotel().isActive()).orElseThrow(ApiException::notFound);
        Dates d = dates(checkIn, checkOut);
        if (d == null) throw ApiException.bad("Choose check-in and check-out dates.");
        return new QuoteView(r.getId(), price(r, d, count == null ? 1 : count), available(r, d));
    }

    private HotelCard card(Hotel h, Double distanceKm, List<Room> list, Dates d, int guests) {
        List<RoomCard> rc = list.stream().map(r -> roomCard(r, d, guests)).toList();
        BigDecimal from = list.stream().map(Room::getPricePerNight).min(Comparator.naturalOrder()).orElse(null);
        return new HotelCard(h.getId(), h.getKind(), h.getKind().label(), h.getName(), h.getCity(), h.getStars(), h.getAddress(),
                h.getLat(), h.getLng(), distanceKm, h.isVerified(), h.getPhone(), h.getCheckIn(), h.getCheckOut(),
                StayDto.amenities(h.getAmenities()), h.getHouseRules(), h.getDescription(), h.getImageUrl(), from, rc, h.zone().getId());
    }

    private RoomCard roomCard(Room r, Dates d, int guests) {
        int needed = Math.max(1, (guests + r.getCapacity() - 1) / r.getCapacity());
        Integer avail = null;
        Quote q = null;
        String err = null;
        if (d != null) {
            avail = available(r, d);
            q = StayPricing.quote(r.getPricePerNight(), r.getWeekendPrice(), d.checkIn(), d.checkOut(), needed);
            if (needed > r.getTotalRooms()) err = "Not enough rooms of this type for " + guests + " guests.";
        }
        return new RoomCard(r.getId(), r.getName(), r.getBeds(), r.getCapacity(), r.getPricePerNight(), r.getWeekendPrice(),
                r.isBreakfastIncluded(), r.getTotalRooms(), avail, needed, q, err);
    }

    private int available(Room r, Dates d) {
        List<Held> held = bookings.overlapping(r.getId(), d.checkIn(), d.checkOut()).stream()
                .map(b -> new Held(b.getCheckIn(), b.getCheckOut(), b.getRooms())).toList();
        return Math.max(0, r.getTotalRooms() - StayPricing.peakHeld(held, d.checkIn(), d.checkOut()));
    }

    private static Quote price(Room r, Dates d, int count) {
        try {
            return StayPricing.quote(r.getPricePerNight(), r.getWeekendPrice(), d.checkIn(), d.checkOut(), count);
        } catch (IllegalArgumentException ex) {
            throw ApiException.bad(ex.getMessage());
        }
    }

    // ---------------------------------------------------------------- traveller bookings

    @Transactional
    public StayBookingView book(AuthUser u, BookRequest req) {
        check(req.checkIn(), req.checkOut());
        Dates d = new Dates(req.checkIn(), req.checkOut());

        Room r = rooms.findForUpdate(req.roomId()).filter(x -> x.isActive() && x.getHotel().isActive())
                .orElseThrow(ApiException::notFound);
        LocalDate today = today(r.getHotel());
        if (req.checkIn().isBefore(today)) throw ApiException.bad("Check-in can't be in the past (it's already " + today + " at this property).");
        if (req.checkIn().isAfter(today.plusDays(MAX_DAYS_AHEAD))) throw ApiException.bad("You can book up to a year ahead.");
        if (req.rooms() > r.getTotalRooms()) throw ApiException.bad("This property has " + r.getTotalRooms() + " of this room.");
        if (req.guests() > req.rooms() * r.getCapacity())
            throw ApiException.bad("A " + r.getName().toLowerCase() + " sleeps " + r.getCapacity()
                    + ". Book " + ((req.guests() + r.getCapacity() - 1) / r.getCapacity()) + " rooms for " + req.guests() + " guests.");
        Quote q = price(r, d, req.rooms());
        int free = available(r, d);
        if (free < req.rooms())
            throw new ApiException(HttpStatus.CONFLICT, free == 0
                    ? "This room is fully booked for those dates. Try other dates or another room."
                    : "Only " + free + " left for those dates.");
        String notes = blank(req.notes()) ? null : req.notes().trim();
        StayBooking b = bookings.save(new StayBooking(users.getReferenceById(u.id()), r, d.checkIn(), d.checkOut(), req.rooms(),
                req.guests(), q.total(), req.phone().trim(), notes));
        notifier.requested(BookingSummary.of(b));
        return StayBookingView.of(b, false);
    }

    @Transactional(readOnly = true)
    public List<StayBookingView> mine(AuthUser u) {
        List<StayBooking> list = bookings.findByUserIdOrderByCheckInDesc(u.id());
        var paid = payments.states(BookingKind.STAY, list.stream().map(StayBooking::getId).toList());
        return list.stream().map(b -> StayBookingView.of(b, false, paid.get(b.getId()))).toList();
    }

    private StayBooking own(AuthUser u, long id) {
        StayBooking b = bookings.findWithDetails(id).orElseThrow(ApiException::notFound);
        if (b.getUser().getId() != u.id()) throw ApiException.notFound(); // don't reveal other people's bookings
        return b;
    }

    @Transactional(readOnly = true)
    public StayBookingView get(AuthUser u, long id) { return StayBookingView.of(own(u, id), false, payments.state(BookingKind.STAY, id)); }

    @Transactional
    public StayBookingView cancel(AuthUser u, long id) {
        StayBooking b = own(u, id);
        if (!b.isCancellable(today(b.getRoom().getHotel())))
            throw new ApiException(HttpStatus.CONFLICT, "This stay can no longer be cancelled online. Please call the property.");
        b.setStatus(BookingStatus.CANCELLED);
        boolean refund = payments.onCancelled(BookingKind.STAY, id);
        notifier.cancelledByTraveller(BookingSummary.of(b), refund);
        return StayBookingView.of(b, false, payments.state(BookingKind.STAY, id));
    }

    // ---------------------------------------------------------------- hotel partners

    private Hotel ownHotel(AuthUser u, long id) {
        Hotel h = hotels.findById(id).orElseThrow(ApiException::notFound);
        if (!u.isAdmin() && h.getOwner().getId() != u.id()) throw ApiException.notFound();
        return h;
    }

    private Room ownRoom(AuthUser u, long id) {
        Room r = rooms.findById(id).orElseThrow(ApiException::notFound);
        ownHotel(u, r.getHotel().getId());
        return r;
    }

    @Transactional(readOnly = true)
    public Dashboard dashboard(AuthUser u) {
        List<Hotel> mine = hotels.findByOwnerIdOrderByNameAsc(u.id());
        List<Long> ids = mine.stream().map(Hotel::getId).toList();
        Map<Long, List<PartnerRoom>> rs = rooms.findAllByHotels(ids).stream().map(PartnerRoom::of)
                .collect(Collectors.groupingBy(PartnerRoom::hotelId));
        List<StayBooking> bk = ids.isEmpty() ? List.of() : bookings.findByHotels(ids);
        BigDecimal earned = bk.stream().filter(b -> b.getStatus() == BookingStatus.COMPLETED)
                .map(StayBooking::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        long pending = bk.stream().filter(b -> b.getStatus() == BookingStatus.PENDING).count();
        long arriving = bk.stream().filter(b -> b.getStatus() == BookingStatus.CONFIRMED).filter(b -> {
            LocalDate today = today(b.getRoom().getHotel());
            return !b.getCheckIn().isBefore(today) && !b.getCheckIn().isAfter(today.plusDays(7));
        }).count();
        long roomCount = rs.values().stream().flatMap(List::stream).mapToLong(PartnerRoom::totalRooms).sum();
        List<PartnerHotel> ph = mine.stream().map(h -> partnerHotel(h, rs.getOrDefault(h.getId(), List.of()))).toList();
        return new Dashboard(new Stats(mine.size(), roomCount, pending, arriving, earned), ph,
                withPayments(bk));
    }

    private static PartnerHotel partnerHotel(Hotel h, List<PartnerRoom> r) {
        return new PartnerHotel(h.getId(), h.getKind(), h.getKind().label(), h.getName(), h.getCity(), h.getStars(), h.getLat(), h.getLng(),
                h.getAddress(), h.getPhone(), h.getCheckIn(), h.getCheckOut(), h.getAmenities(), h.getHouseRules(), h.getDescription(),
                h.getImageUrl(), h.isVerified(), h.isActive(), r);
    }

    @Transactional(readOnly = true)
    public PartnerHotel partnerHotel(AuthUser u, long id) {
        Hotel h = ownHotel(u, id);
        return partnerHotel(h, rooms.findAllByHotels(List.of(id)).stream().map(PartnerRoom::of).toList());
    }

    @Transactional
    public long createHotel(AuthUser u, HotelForm f) {
        Hotel h = new Hotel(users.getReferenceById(u.id()));
        apply(h, f, u);
        return hotels.save(h).getId();
    }

    @Transactional
    public void updateHotel(AuthUser u, long id, HotelForm f) { apply(ownHotel(u, id), f, u); }

    private void apply(Hotel h, HotelForm f, AuthUser u) {
        // a new name, location or star rating has to be checked again by Travvy
        boolean changed = h.getId() != null && (Geo.km(h.getLat(), h.getLng(), f.lat(), f.lng()) > 0.05
                || !h.getName().equals(f.name().trim()) || !Objects.equals(h.getStars(), f.stars()));
        h.setKind(f.kind());
        h.setName(f.name().trim());
        h.setCity(f.city().trim());
        h.setStars(f.stars());
        h.setLat(f.lat());
        h.setLng(f.lng());
        h.setTimeZone(cities.zone(f.lat(), f.lng()));
        h.setAddress(f.address().trim());
        h.setPhone(f.phone().trim());
        h.setCheckIn(f.checkIn());
        h.setCheckOut(f.checkOut());
        h.setAmenities(trimOrNull(f.amenities()));
        h.setHouseRules(trimOrNull(f.houseRules()));
        h.setDescription(trimOrNull(f.description()));
        h.setImageUrl(trimOrNull(f.imageUrl()));
        if (changed && !u.isAdmin()) h.setVerified(false);
    }

    @Transactional
    public boolean toggleHotel(AuthUser u, long id) {
        Hotel h = ownHotel(u, id);
        h.setActive(!h.isActive());
        return h.isActive();
    }

    @Transactional(readOnly = true)
    public PartnerRoom room(AuthUser u, long id) { return PartnerRoom.of(ownRoom(u, id)); }

    @Transactional
    public long createRoom(AuthUser u, long hotelId, RoomForm f) {
        Room r = new Room(ownHotel(u, hotelId));
        apply(r, f);
        return rooms.save(r).getId();
    }

    @Transactional
    public void updateRoom(AuthUser u, long id, RoomForm f) { apply(ownRoom(u, id), f); }

    private static void apply(Room r, RoomForm f) {
        r.setName(f.name().trim());
        r.setBeds(trimOrNull(f.beds()));
        r.setCapacity(f.capacity());
        r.setPricePerNight(f.pricePerNight());
        r.setWeekendPrice(f.weekendPrice());
        r.setBreakfastIncluded(f.breakfastIncluded());
        r.setTotalRooms(f.totalRooms());
    }

    @Transactional
    public boolean toggleRoom(AuthUser u, long id) {
        Room r = ownRoom(u, id);
        r.setActive(!r.isActive());
        return r.isActive();
    }

    private static final Map<BookingStatus, Set<BookingStatus>> NEXT = Map.of(
            BookingStatus.PENDING, EnumSet.of(BookingStatus.CONFIRMED, BookingStatus.CANCELLED),
            BookingStatus.CONFIRMED, EnumSet.of(BookingStatus.COMPLETED, BookingStatus.CANCELLED));

    @Transactional
    public StayBookingView setStatus(AuthUser u, long bookingId, BookingStatus status) {
        StayBooking b = bookings.findWithDetails(bookingId).orElseThrow(ApiException::notFound);
        ownHotel(u, b.getRoom().getHotel().getId());
        if (!NEXT.getOrDefault(b.getStatus(), Set.of()).contains(status))
            throw new ApiException(HttpStatus.CONFLICT, "A " + b.getStatus().name().toLowerCase() + " stay can't be marked "
                    + status.name().toLowerCase() + ".");
        b.setStatus(status);
        boolean refund = status == BookingStatus.CANCELLED && payments.onCancelled(BookingKind.STAY, bookingId);
        notifier.statusChanged(BookingSummary.of(b), status, refund);
        return StayBookingView.of(b, true, payments.state(BookingKind.STAY, bookingId));
    }

    private List<StayBookingView> withPayments(List<StayBooking> bk) {
        var paid = payments.states(BookingKind.STAY, bk.stream().map(StayBooking::getId).toList());
        return bk.stream().map(b -> StayBookingView.of(b, true, paid.get(b.getId()))).toList();
    }

    // ---------------------------------------------------------------- admin

    @Transactional(readOnly = true)
    public List<AdminHotel> adminHotels() {
        return hotels.findAllWithOwner().stream().map(h -> new AdminHotel(h.getId(), h.getKind(), h.getName(), h.getCity(), h.getAddress(),
                h.getPhone(), h.getOwner().getFullName(), h.getOwner().getEmail(), h.isVerified(), h.isActive(), h.getCreatedAt())).toList();
    }

    @Transactional
    public boolean toggleVerified(long id) {
        Hotel h = hotels.findById(id).orElseThrow(ApiException::notFound);
        h.setVerified(!h.isVerified());
        return h.isVerified();
    }

    // ---------------------------------------------------------------- helpers

    private static HotelKind parseKind(String kind) {
        if (blank(kind)) return null;
        try {
            return HotelKind.valueOf(kind.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw ApiException.bad("Unknown type of stay.");
        }
    }

    private static boolean blank(String s) { return s == null || s.isBlank(); }

    private static String trimOrNull(String s) { return blank(s) ? null : s.trim(); }
}
