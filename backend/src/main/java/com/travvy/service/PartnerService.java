package com.travvy.service;

import com.travvy.booking.BookingKind;
import com.travvy.booking.BookingSummary;
import com.travvy.explore.WorldCities;
import com.travvy.notify.Notifier;
import com.travvy.payment.PaymentService;
import com.travvy.domain.Booking;
import com.travvy.domain.BookingStatus;
import com.travvy.domain.TourPackage;
import com.travvy.repo.BookingRepository;
import com.travvy.repo.PackageRepository;
import com.travvy.repo.UserRepository;
import com.travvy.security.AuthUser;
import com.travvy.web.ApiException;
import com.travvy.web.Dto.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

/** Partner console. Agencies manage only their own packages and bookings; admins manage everything. */
@Service
public class PartnerService {
    public static final List<String> CATEGORIES =
            List.of("Adventure", "Beach", "Culture", "Heritage", "Honeymoon", "Nature", "Pilgrimage", "Wildlife");
    private static final Set<String> IMAGE_PREFIXES =
            Set.of("/images/", "https://images.unsplash.com/", "https://images.pexels.com/");

    private final PackageRepository packages;
    private final BookingRepository bookings;
    private final UserRepository users;
    private final PaymentService payments;
    private final Notifier notifier;
    private final WorldCities cities;

    public PartnerService(PackageRepository packages, BookingRepository bookings, UserRepository users, PaymentService payments,
                          Notifier notifier, WorldCities cities) {
        this.cities = cities;
        this.payments = payments;
        this.notifier = notifier;
        this.packages = packages;
        this.bookings = bookings;
        this.users = users;
    }

    private static boolean owns(AuthUser u, TourPackage p) { return u.isAdmin() || p.getAgency().getId() == u.id(); }

    private TourPackage owned(AuthUser u, long id) {
        TourPackage p = packages.findById(id).orElseThrow(ApiException::notFound);
        if (!owns(u, p)) throw ApiException.notFound();
        return p;
    }

    @Transactional(readOnly = true)
    public Dashboard dashboard(AuthUser u) {
        List<TourPackage> pk = u.isAdmin() ? packages.findAllByOrderByCreatedAtDesc() : packages.findByAgencyIdOrderByCreatedAtDesc(u.id());
        List<Booking> bk = u.isAdmin() ? bookings.findAllByOrderByCreatedAtDesc() : bookings.findByTourPackageAgencyIdOrderByCreatedAtDesc(u.id());
        BigDecimal revenue = bk.stream().filter(b -> b.getStatus() == BookingStatus.CONFIRMED || b.getStatus() == BookingStatus.COMPLETED)
                .map(Booking::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        long pending = bk.stream().filter(b -> b.getStatus() == BookingStatus.PENDING).count();
        long travellers = bk.stream().filter(b -> b.getStatus() != BookingStatus.CANCELLED).mapToLong(Booking::getTravelers).sum();
        return new Dashboard(revenue, pending, travellers, pk.stream().map(PartnerPackage::of).toList(),
                withPayments(bk));
    }

    @Transactional(readOnly = true)
    public PackageForm form(AuthUser u, long id) { return PackageForm.of(owned(u, id)); }

    private static void validate(PackageForm f) {
        if (!CATEGORIES.contains(f.category())) throw ApiException.bad("Please choose a category.");
        if (f.availableTo().isBefore(f.availableFrom())) throw ApiException.bad("The availability end date must be after the start date.");
        String img = f.imageUrl().trim();
        if (img.contains("..") || IMAGE_PREFIXES.stream().noneMatch(img::startsWith))
            throw ApiException.bad("Image must be under /images/ or an images.unsplash.com / images.pexels.com link.");
    }

    private static String clean(String s) { return s == null || s.isBlank() ? null : s.trim(); }

    private void apply(TourPackage p, PackageForm f, boolean admin) {
        p.setName(f.name().trim());
        String location = f.location().trim();
        if (p.getLat() == null || !location.equals(p.getLocation())) {
            var found = cities.search(location, 1);
            p.setPosition(found.isEmpty() ? null : found.get(0).lat(), found.isEmpty() ? null : found.get(0).lng());
        }
        p.setLocation(location);
        p.setStartFrom(clean(f.startFrom()));
        p.setCategory(f.category());
        p.setSummary(f.summary().trim());
        p.setDescription(f.description().trim());
        p.setItinerary(clean(f.itinerary()));
        p.setInclusions(clean(f.inclusions()));
        p.setExclusions(clean(f.exclusions()));
        p.setTravelTips(clean(f.travelTips()));
        p.setBestSeason(clean(f.bestSeason()));
        p.setPrice(f.price());
        p.setDurationDays(f.durationDays());
        p.setMaxGroup(f.maxGroup());
        p.setAvailableFrom(f.availableFrom());
        p.setAvailableTo(f.availableTo());
        p.setImageUrl(f.imageUrl().trim());
        if (admin) p.setFeatured(f.featured()); // only admins choose home-page features
    }

    @Transactional
    public long create(AuthUser u, PackageForm f) {
        validate(f);
        TourPackage p = new TourPackage(users.getReferenceById(u.id()));
        apply(p, f, u.isAdmin());
        return packages.save(p).getId();
    }

    @Transactional
    public void update(AuthUser u, long id, PackageForm f) {
        validate(f);
        apply(owned(u, id), f, u.isAdmin());
    }

    @Transactional
    public boolean toggle(AuthUser u, long id) {
        TourPackage p = owned(u, id);
        p.setActive(!p.isActive());
        return p.isActive();
    }

    @Transactional
    public BookingView setStatus(AuthUser u, long bookingId, BookingStatus status) {
        Booking b = bookings.findById(bookingId).orElseThrow(ApiException::notFound);
        if (!owns(u, b.getTourPackage())) throw ApiException.notFound();
        if (b.getStatus() != status) {
            b.setStatus(status);
            boolean refund = status == BookingStatus.CANCELLED && payments.onCancelled(BookingKind.PACKAGE, bookingId);
            notifier.statusChanged(BookingSummary.of(b), status, refund);
        }
        return BookingView.of(b, true, payments.state(BookingKind.PACKAGE, bookingId));
    }

    private List<BookingView> withPayments(List<Booking> bk) {
        var paid = payments.states(BookingKind.PACKAGE, bk.stream().map(Booking::getId).toList());
        return bk.stream().map(b -> BookingView.of(b, true, paid.get(b.getId()))).toList();
    }
}
