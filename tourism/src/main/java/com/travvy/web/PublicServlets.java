package com.travvy.web;

import com.travvy.dao.BookingDao;
import com.travvy.dao.InquiryDao;
import com.travvy.dao.PackageDao;
import com.travvy.dao.ReviewDao;
import com.travvy.model.TourPackage;
import com.travvy.model.User;
import com.travvy.util.Validation;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Optional;

/** Public pages: landing, package search, package detail, travel guide, contact form. */
public final class PublicServlets {
    private PublicServlets() {}

    @WebServlet("")
    public static class Landing extends BaseServlet {
        @Override
        protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            try {
                PackageDao packages = new PackageDao();
                req.setAttribute("featured", packages.featured(6));
                req.setAttribute("categories", packages.categories());
                req.setAttribute("stats", packages.stats());
                req.setAttribute("testimonials", new ReviewDao().latest(3));
            } catch (SQLException e) {
                throw new ServletException(e);
            }
            render(req, res, "index", "Travvy - Plan, book and enjoy trips across India");
        }
    }

    @WebServlet("/packages")
    public static class Packages extends BaseServlet {
        @Override
        protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            PackageDao.Filter f = new PackageDao.Filter(
                    Validation.max(req.getParameter("q"), 80),
                    Validation.max(req.getParameter("category"), 40),
                    Validation.toMoney(req.getParameter("maxPrice")),
                    Validation.toInt(req.getParameter("maxDays")),
                    req.getParameter("sort"));
            try {
                PackageDao dao = new PackageDao();
                req.setAttribute("packages", dao.search(f));
                req.setAttribute("categories", dao.categories());
            } catch (SQLException e) {
                throw new ServletException(e);
            }
            req.setAttribute("filter", f);
            render(req, res, "packages", "Explore tour packages - Travvy");
        }
    }

    @WebServlet("/packages/detail")
    public static class Detail extends BaseServlet {
        @Override
        protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            Integer id = Validation.toInt(req.getParameter("id"));
            if (id == null) { notFound(res); return; }
            try {
                Optional<TourPackage> p = new PackageDao().find(id);
                User u = user(req);
                if (p.isEmpty() || (!p.get().active && (u == null || !u.isAgency()))) { notFound(res); return; }
                req.setAttribute("pkg", p.get());
                req.setAttribute("reviews", new ReviewDao().forPackage(id));
                if (u != null) {
                    boolean booked = new BookingDao().hasBooked(u.id(), id);
                    req.setAttribute("canReview", booked && !new ReviewDao().exists(u.id(), id));
                }
                req.setAttribute("today", java.time.LocalDate.now().plusDays(1));
                render(req, res, "package-detail", p.get().name + " - Travvy");
            } catch (SQLException e) {
                throw new ServletException(e);
            }
        }
    }

    @WebServlet("/guide")
    public static class Guide extends BaseServlet {
        @Override
        protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            render(req, res, "guide", "Traveller guide - Travvy");
        }
    }

    @WebServlet("/contact")
    public static class Contact extends BaseServlet {
        @Override
        protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            String name = Validation.max(req.getParameter("name"), 120);
            String email = Validation.max(req.getParameter("email"), 160);
            String message = Validation.max(req.getParameter("message"), 2000);
            if (name.isEmpty() || !Validation.email(email) || message.length() < 10) {
                flash(req, "error", "Please enter your name, a valid email and a message of at least 10 characters.");
            } else {
                try {
                    new InquiryDao().create(name, email, message);
                } catch (SQLException e) {
                    throw new ServletException(e);
                }
                flash(req, "success", "Thanks " + name + "! A Travvy travel expert will reply within 24 hours.");
            }
            redirect(req, res, "/#contact");
        }
    }
}
