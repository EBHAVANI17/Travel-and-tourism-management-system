package com.travvy.service;

import com.travvy.booking.BookingKind;
import com.travvy.booking.BookingSummary;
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
import com.travvy.web.Dto.BookingRequest;
import com.travvy.web.Dto.BookingView;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/** Traveller bookings. A traveller can only ever see or change their own bookings. */
@Service
public class BookingService {
    private final BookingRepository bookings;
    private final PackageRepository packages;
    private final UserRepository users;
    private final PaymentService payments;
    private final Notifier notifier;

    public BookingService(BookingRepository bookings, PackageRepository packages, UserRepository users, PaymentService payments,
                          Notifier notifier) {
        this.payments = payments;
        this.notifier = notifier;
        this.bookings = bookings;
        this.packages = packages;
        this.users = users;
    }

    @Transactional
    public BookingView create(AuthUser u, BookingRequest r) {
        TourPackage p = packages.findById(r.packageId()).filter(TourPackage::isActive).orElseThrow(ApiException::notFound);
        LocalDate today = LocalDate.now();
        if (!r.travelDate().isAfter(today)) throw ApiException.bad("Please choose a travel date in the future.");
        if (!p.isAvailableOn(r.travelDate()))
            throw ApiException.bad("This trip runs between " + p.getAvailableFrom() + " and " + p.getAvailableTo() + ".");
        if (r.travelers() > p.getMaxGroup()) throw ApiException.bad("This trip allows up to " + p.getMaxGroup() + " travellers.");
        String req = r.specialRequests() == null || r.specialRequests().isBlank() ? null : r.specialRequests().trim();
        Booking b = bookings.save(new Booking(users.getReferenceById(u.id()), p, r.travelDate(), r.travelers(), r.phone().trim(), req));
        notifier.requested(BookingSummary.of(b));
        return BookingView.of(b, false);
    }

    @Transactional(readOnly = true)
    public List<BookingView> mine(AuthUser u) {
        List<Booking> list = bookings.findByUserIdOrderByTravelDateDesc(u.id());
        var paid = payments.states(BookingKind.PACKAGE, list.stream().map(Booking::getId).toList());
        return list.stream().map(b -> BookingView.of(b, false, paid.get(b.getId()))).toList();
    }

    private Booking own(AuthUser u, long id) {
        Booking b = bookings.findById(id).orElseThrow(ApiException::notFound);
        if (b.getUser().getId() != u.id()) throw ApiException.notFound(); // don't reveal other people's bookings exist
        return b;
    }

    @Transactional(readOnly = true)
    public BookingView get(AuthUser u, long id) { return BookingView.of(own(u, id), false, payments.state(BookingKind.PACKAGE, id)); }

    @Transactional
    public BookingView cancel(AuthUser u, long id) {
        Booking b = own(u, id);
        if (!b.isCancellable(LocalDate.now()))
            throw new ApiException(HttpStatus.CONFLICT, "This booking can no longer be cancelled online. Please contact support.");
        b.setStatus(BookingStatus.CANCELLED);
        boolean refund = payments.onCancelled(BookingKind.PACKAGE, id);
        notifier.cancelledByTraveller(BookingSummary.of(b), refund);
        return BookingView.of(b, false, payments.state(BookingKind.PACKAGE, id));
    }
}
