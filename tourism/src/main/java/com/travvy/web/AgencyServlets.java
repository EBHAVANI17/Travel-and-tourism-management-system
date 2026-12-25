package com.travvy.web;

import com.travvy.dao.BookingDao;
import com.travvy.dao.PackageDao;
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
import java.util.List;
import java.util.Optional;
import java.util.Set;

/** Agency partner console. Role is enforced by SecurityFilter; ownership is checked here. */
public final class AgencyServlets {
    private AgencyServlets() {}

    static final Set<String> CATEGORIES = Set.of("Beach", "Nature", "Adventure", "Heritage", "Culture", "Wildlife", "Pilgrimage", "Honeymoon");

    /** Admins manage everything (null), agencies only their own. */
    static Integer scope(User u) { return u.isAdmin() ? null : u.id(); }

    static boolean owns(User u, int agencyId) { return u.isAdmin() || u.id() == agencyId; }

    @WebServlet("/agency")
    public static class Dashboard extends BaseServlet {
        @Override
        protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            User u = user(req);
            try {
                List<TourPackage> packages = new PackageDao().byAgency(scope(u));
                List<Booking> bookings = new BookingDao().forAgency(scope(u));
                BigDecimal revenue = bookings.stream()
                        .filter(b -> "CONFIRMED".equals(b.status) || "COMPLETED".equals(b.status))
                        .map(b -> b.totalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
                req.setAttribute("packages", packages);
                req.setAttribute("bookings", bookings);
                req.setAttribute("revenue", revenue);
                req.setAttribute("pending", bookings.stream().filter(b -> "PENDING".equals(b.status)).count());
                req.setAttribute("travellers", bookings.stream().filter(b -> !"CANCELLED".equals(b.status)).mapToInt(b -> b.travelers).sum());
            } catch (SQLException e) {
                throw new ServletException(e);
            }
            render(req, res, "agency/dashboard", "Partner console - Travvy");
        }
    }

    @WebServlet({"/agency/packages/new", "/agency/packages/edit"})
    public static class Editor extends BaseServlet {
        @Override
        protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            TourPackage p = new TourPackage();
            if (req.getServletPath().endsWith("/edit")) {
                Optional<TourPackage> found = load(req);
                if (found.isEmpty()) { notFound(res); return; }
                p = found.get();
            } else {
                p.duration = 3;
                p.maxGroup = 15;
                p.image = "images/goa.jpeg";
            }
            show(req, res, p, null);
        }

        private Optional<TourPackage> load(HttpServletRequest req) throws ServletException {
            Integer id = Validation.toInt(req.getParameter("id"));
            try {
                Optional<TourPackage> p = id == null ? Optional.empty() : new PackageDao().find(id);
                return p.filter(x -> owns(user(req), x.agencyId));
            } catch (SQLException e) {
                throw new ServletException(e);
            }
        }

        private void show(HttpServletRequest req, HttpServletResponse res, TourPackage p, String error)
                throws ServletException, IOException {
            req.setAttribute("pkg", p);
            req.setAttribute("error", error);
            req.setAttribute("allCategories", CATEGORIES.stream().sorted().toList());
            render(req, res, "agency/package-form", (p.id == 0 ? "New package" : "Edit " + p.name) + " - Travvy");
        }

        @Override
        protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            boolean editing = req.getServletPath().endsWith("/edit");
            TourPackage p;
            if (editing) {
                Optional<TourPackage> found = load(req);
                if (found.isEmpty()) { notFound(res); return; }
                p = found.get();
            } else {
                p = new TourPackage();
                p.agencyId = user(req).id();
            }
            p.name = Validation.max(req.getParameter("name"), 120);
            p.location = Validation.max(req.getParameter("location"), 120);
            p.category = Validation.clean(req.getParameter("category"));
            p.summary = Validation.max(req.getParameter("summary"), 255);
            p.description = Validation.max(req.getParameter("description"), 5000);
            p.itinerary = Validation.max(req.getParameter("itinerary"), 5000);
            p.inclusions = Validation.max(req.getParameter("inclusions"), 3000);
            p.exclusions = Validation.max(req.getParameter("exclusions"), 3000);
            p.travelTips = Validation.max(req.getParameter("travelTips"), 3000);
            p.bestSeason = Validation.max(req.getParameter("bestSeason"), 80);
            p.price = Validation.toMoney(req.getParameter("price"));
            Integer duration = Validation.toInt(req.getParameter("duration"));
            Integer maxGroup = Validation.toInt(req.getParameter("maxGroup"));
            p.duration = duration == null ? 0 : duration;
            p.maxGroup = maxGroup == null ? 0 : maxGroup;
            p.availableFrom = Validation.toDate(req.getParameter("availableFrom"));
            p.availableTo = Validation.toDate(req.getParameter("availableTo"));
            String image = Validation.max(req.getParameter("image"), 255);
            p.image = image;
            p.featured = user(req).isAdmin() ? req.getParameter("featured") != null : p.featured;

            String error = null;
            if (p.name.length() < 3) error = "Package name is required.";
            else if (p.location.isEmpty()) error = "Location is required.";
            else if (!CATEGORIES.contains(p.category)) error = "Please choose a category.";
            else if (p.summary.length() < 10) error = "Write a one-line summary (10+ characters).";
            else if (p.description.length() < 30) error = "Description should be at least 30 characters.";
            else if (p.price == null || p.price.signum() <= 0) error = "Price must be a positive amount.";
            else if (p.duration < 1 || p.duration > 60) error = "Duration must be 1-60 days.";
            else if (p.maxGroup < 1 || p.maxGroup > 200) error = "Group size must be 1-200.";
            else if (p.availableFrom == null || p.availableTo == null || p.availableTo.isBefore(p.availableFrom))
                error = "Choose a valid availability window.";
            else if (!(image.startsWith("images/") || image.startsWith("https://images.unsplash.com/")) || image.contains(".."))
                error = "Image must be a file under images/ or an images.unsplash.com URL.";

            if (error != null) { show(req, res, p, error); return; }
            try {
                PackageDao dao = new PackageDao();
                if (editing) dao.update(p); else p.id = dao.create(p);
            } catch (SQLException e) {
                throw new ServletException(e);
            }
            flash(req, "success", "Package \"" + p.name + "\" saved.");
            redirect(req, res, "/agency");
        }
    }

    @WebServlet("/agency/packages/toggle")
    public static class Toggle extends BaseServlet {
        @Override
        protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            Integer id = Validation.toInt(req.getParameter("id"));
            try {
                PackageDao dao = new PackageDao();
                Optional<TourPackage> p = id == null ? Optional.empty() : dao.find(id);
                if (p.isEmpty() || !owns(user(req), p.get().agencyId)) { notFound(res); return; }
                dao.setActive(id, !p.get().active);
                flash(req, "success", p.get().name + (p.get().active ? " is now hidden from travellers." : " is live again."));
            } catch (SQLException e) {
                throw new ServletException(e);
            }
            redirect(req, res, "/agency");
        }
    }

    @WebServlet("/agency/bookings/status")
    public static class BookingStatus extends BaseServlet {
        @Override
        protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            Integer id = Validation.toInt(req.getParameter("id"));
            String status = Validation.clean(req.getParameter("status"));
            if (id == null || !BookingDao.STATUSES.contains(status)) { notFound(res); return; }
            try {
                BookingDao dao = new BookingDao();
                int agency = dao.agencyOf(id);
                if (agency < 0 || !owns(user(req), agency)) { notFound(res); return; }
                dao.setStatus(id, status);
                flash(req, "success", String.format("Booking TRV-%06d marked %s.", id, status.toLowerCase()));
            } catch (SQLException e) {
                throw new ServletException(e);
            }
            redirect(req, res, "/agency#bookings");
        }
    }
}
