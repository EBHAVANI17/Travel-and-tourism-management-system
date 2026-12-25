package com.travvy.web;

import com.travvy.dao.UserDao;
import com.travvy.model.User;
import com.travvy.util.LoginThrottle;
import com.travvy.util.Validation;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Optional;

public final class AuthServlets {
    private AuthServlets() {}

    static void signIn(HttpServletRequest req, User u) {
        HttpSession old = req.getSession();
        String csrf = (String) old.getAttribute(SecurityFilter.CSRF);
        req.changeSessionId(); // prevent session fixation
        HttpSession s = req.getSession();
        s.setAttribute(BaseServlet.USER, u);
        s.setAttribute(SecurityFilter.CSRF, csrf);
    }

    static String home(User u) { return u.isAgency() ? "/agency" : "/bookings"; }

    @WebServlet("/login")
    public static class Login extends BaseServlet {
        @Override
        protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            User u = user(req);
            if (u != null) { redirect(req, res, home(u)); return; }
            req.setAttribute("next", safeNext(req.getParameter("next")));
            render(req, res, "login", "Sign in - Travvy");
        }

        @Override
        protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            String login = Validation.clean(req.getParameter("login"));
            String password = req.getParameter("password");
            String next = safeNext(req.getParameter("next"));
            req.setAttribute("next", next);
            req.setAttribute("login", login);
            if (LoginThrottle.locked(login)) {
                req.setAttribute("error", "Too many failed attempts. Please wait 15 minutes and try again.");
                render(req, res, "login", "Sign in - Travvy");
                return;
            }
            try {
                Optional<User> u = login.isEmpty() || password == null ? Optional.empty()
                        : new UserDao().authenticate(login, password);
                if (u.isEmpty()) {
                    LoginThrottle.fail(login);
                    req.setAttribute("error", "That username/email and password don't match.");
                    render(req, res, "login", "Sign in - Travvy");
                    return;
                }
                LoginThrottle.success(login);
                signIn(req, u.get());
                flash(req, "success", "Welcome back, " + u.get().getFirstName() + "!");
                redirect(req, res, next != null ? next : home(u.get()));
            } catch (SQLException e) {
                throw new ServletException(e);
            }
        }
    }

    @WebServlet("/register")
    public static class Register extends BaseServlet {
        @Override
        protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            req.setAttribute("accountType", "agency".equals(req.getParameter("type")) ? "AGENCY" : "TRAVELER");
            render(req, res, "register", "Create your account - Travvy");
        }

        @Override
        protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
            String fullName = Validation.max(req.getParameter("fullName"), 120);
            String username = Validation.clean(req.getParameter("username"));
            String email = Validation.clean(req.getParameter("email")).toLowerCase();
            String phone = Validation.clean(req.getParameter("phone"));
            String password = req.getParameter("password");
            String confirm = req.getParameter("confirm");
            User.Role role = "AGENCY".equals(req.getParameter("accountType")) ? User.Role.AGENCY : User.Role.TRAVELER;
            String company = role == User.Role.AGENCY ? Validation.max(req.getParameter("companyName"), 160) : null;

            String error = null;
            if (fullName.length() < 2) error = "Please enter your full name.";
            else if (!Validation.username(username)) error = "Username must be 3-30 letters, numbers, dots or underscores.";
            else if (!Validation.email(email)) error = "Please enter a valid email address.";
            else if (!phone.isEmpty() && !Validation.phone(phone)) error = "Please enter a valid phone number.";
            else if (!Validation.strongPassword(password)) error = "Password needs at least 8 characters, including a letter and a number.";
            else if (!password.equals(confirm)) error = "Passwords do not match.";
            else if (role == User.Role.AGENCY && (company == null || company.length() < 2)) error = "Please enter your agency name.";

            if (error == null) {
                try {
                    User u = new UserDao().create(fullName, username, email, phone.isEmpty() ? null : phone, password, role, company);
                    signIn(req, u);
                    flash(req, "success", "Welcome to Travvy, " + u.getFirstName() + "! Your account is ready.");
                    redirect(req, res, role == User.Role.AGENCY ? "/agency" : "/packages");
                    return;
                } catch (UserDao.DuplicateException e) {
                    error = e.getMessage();
                } catch (SQLException e) {
                    throw new ServletException(e);
                }
            }
            req.setAttribute("error", error);
            req.setAttribute("accountType", role.name());
            render(req, res, "register", "Create your account - Travvy");
        }
    }

    @WebServlet("/logout")
    public static class Logout extends BaseServlet {
        @Override
        protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
            HttpSession s = req.getSession(false);
            if (s != null) s.invalidate();
            redirect(req, res, "/");
        }
    }
}
