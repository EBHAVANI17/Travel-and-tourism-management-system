package com.travvy.web;

import com.travvy.dao.BookingDao;
import com.travvy.dao.PackageDao;
import com.travvy.dao.ReviewDao;
import com.travvy.model.Booking;
import com.travvy.model.TourPackage;
import com.travvy.model.User;
import com.travvy.util.Validation;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.Optional;

/** Logged-in traveller actions: book, view bookings, cancel, review. Login is enforced by SecurityFilter. */
public final class TravelerServlets {
    private TravelerServlets() {}

    @WebServlet("/book")
    public static class Book extends BaseServlet {
        @Override
        protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            User u = user(req);
            Integer packageId = Validation.toInt(req.getParameter("packageId"));
            if (packageId == null) { notFound(res); return; }
            try {
                Optional<TourPackage> op = new PackageDao().find(packageId);
                if (op.isEmpty() || !op.get().active) { notFound(res); return; }
                TourPackage p = op.get();
                LocalDate date = Validation.toDate(req.getParameter("travelDate"));
                Integer travelers = Validation.toInt(req.getParameter("travelers"));
                String phone = Validation.clean(req.getParameter("phone"));
                String requests = Validation.max(req.getParameter("requests"), 500);

                String error = null;
                if (date == null || !date.isAfter(LocalDate.now())) error = "Please choose a travel date in the future.";
                else if (date.isBefore(p.availableFrom) || date.isAfter(p.availableTo))
                    error = "This package runs between " + p.availableFrom + " and " + p.availableTo + ".";
                else if (travelers == null || travelers < 1 || travelers > p.maxGroup)
                    error = "Number of travellers must be between 1 and " + p.maxGroup + ".";
                else if (!Validation.phone(phone)) error = "Please enter a valid contact phone number.";

                if (error != null) {
                    flash(req, "error", error);
                    redirect(req, res, "/packages/detail?id=" + packageId + "#book");
                    return;
                }
                BigDecimal total = p.price.multiply(BigDecimal.valueOf(travelers));
                int id = new BookingDao().create(u.id(), packageId, date, travelers, total, phone,
                        requests.isEmpty() ? null : requests);
                redirect(req, res, "/bookings/confirmation?id=" + id);
            } catch (SQLException e) {
                throw new ServletException(e);
            }
        }
    }

    @WebServlet("/bookings")
    public static class MyBookings extends BaseServlet {
        @Override
        protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            try {
                req.setAttribute("bookings", new BookingDao().forUser(user(req).id()));
            } catch (SQLException e) {
                throw new ServletException(e);
            }
            render(req, res, "bookings", "My trips - Travvy");
        }
    }

    @WebServlet("/bookings/confirmation")
    public static class Confirmation extends BaseServlet {
        @Override
        protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            Integer id = Validation.toInt(req.getParameter("id"));
            try {
                Optional<Booking> b = id == null ? Optional.empty() : new BookingDao().find(id);
                // Travellers may only see their own bookings (fixes the old ID-guessing hole).
                if (b.isEmpty() || b.get().userId != user(req).id()) { notFound(res); return; }
                req.setAttribute("booking", b.get());
                render(req, res, "confirmation", "Booking " + b.get().getReference() + " - Travvy");
            } catch (SQLException e) {
                throw new ServletException(e);
            }
        }
    }

    @WebServlet("/bookings/cancel")
    public static class Cancel extends BaseServlet {
        @Override
        protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            Integer id = Validation.toInt(req.getParameter("id"));
            try {
                BookingDao dao = new BookingDao();
                Optional<Booking> b = id == null ? Optional.empty() : dao.find(id);
                if (b.isEmpty() || b.get().userId != user(req).id()) { notFound(res); return; }
                if (!b.get().isCancellable()) {
                    flash(req, "error", "This booking can no longer be cancelled online. Please contact support.");
                } else {
                    dao.setStatus(id, "CANCELLED");
                    flash(req, "success", "Booking " + b.get().getReference() + " was cancelled.");
                }
                redirect(req, res, "/bookings");
            } catch (SQLException e) {
                throw new ServletException(e);
            }
        }
    }

    @WebServlet("/reviews")
    public static class AddReview extends BaseServlet {
        @Override
        protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            User u = user(req);
            Integer packageId = Validation.toInt(req.getParameter("packageId"));
            Integer rating = Validation.toInt(req.getParameter("rating"));
            String comment = Validation.max(req.getParameter("comment"), 1000);
            if (packageId == null) { notFound(res); return; }
            try {
                ReviewDao reviews = new ReviewDao();
                if (!new BookingDao().hasBooked(u.id(), packageId)) {
                    flash(req, "error", "Only travellers who booked this trip can review it.");
                } else if (reviews.exists(u.id(), packageId)) {
                    flash(req, "error", "You have already reviewed this trip.");
                } else if (rating == null || rating < 1 || rating > 5 || comment.length() < 10) {
                    flash(req, "error", "Please pick 1-5 stars and write at least 10 characters.");
                } else {
                    reviews.create(u.id(), packageId, rating, comment);
                    flash(req, "success", "Thank you for sharing your experience!");
                }
                redirect(req, res, "/packages/detail?id=" + packageId + "#reviews");
            } catch (SQLException e) {
                throw new ServletException(e);
            }
        }
    }
}
