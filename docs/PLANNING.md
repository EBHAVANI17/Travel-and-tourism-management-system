# Travvy — Product Planning

From idea to production: who the product is for, what each group needs, how it is built, and what comes next.

> **Note:** the user needs and scope below still apply. The architecture and deployment sections describe v1 (JSP + MySQL). v2 replaced them with Spring Boot + Next.js + PostgreSQL: see [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) and the [README](../README.md).

## 1. Vision

**Travvy is a travel marketplace for India**: travellers discover, compare and book verified tour packages, and travel agencies list and manage trips and bookings, all in one place.

Success means: travellers trust the price and the trip before paying, agencies get real bookings with little admin work, and both come back.

## 2. Users and what they ask for

### 2.1 Traveller / tourist (primary user)

Requirements gathered from the tourist's point of view, and how Travvy answers each one:

| # | What the traveller asks for | How Travvy delivers it |
|---|---|---|
| T1 | "Show me trips that fit my budget, dates and style." | Search with destination, category, max budget, max days and sorting (`/packages`) |
| T2 | "Tell me the real price, with no surprises." | One per-person price, a live total for the group, and explicit *Included* / *Not included* lists |
| T3 | "What will I actually do each day?" | Day-by-day itinerary timeline on every package |
| T4 | "Can I trust this agency and these reviews?" | Verified agency partners; reviews only from travellers who booked that trip |
| T5 | "When should I go and what should I pack?" | Best season per package, local travel tips, and a full **Traveller guide** (`/guide`) with a packing checklist saved on the device |
| T6 | "Booking should be quick and clear." | Booking form with date, travellers, phone and special requests; an instant booking reference and a printable confirmation |
| T7 | "Let me change my mind." | Cancel online before the travel date from **My trips** |
| T8 | "Help me if something goes wrong." | 24/7 helpline messaging, enquiry form, clear next steps after booking |
| T9 | "Keep my data safe." | Hashed passwords, secure sessions, CSRF protection, strict security headers |
| T10 | "It must work on my phone." | Responsive, mobile-first layouts with accessible forms and reduced-motion support |

### 2.2 Travel agency (partner / client)

| # | What the agency asks for | How Travvy delivers it |
|---|---|---|
| A1 | "Let me list my packages quickly." | Package editor: pricing, duration, group size, availability window, itinerary, inclusions, tips, image |
| A2 | "Tell me about new bookings straight away." | Partner console lists every booking with traveller name, email, phone and requests |
| A3 | "Let me confirm or cancel bookings." | Status workflow: Pending → Confirmed → Completed, or Cancelled |
| A4 | "Show me how the business is doing." | KPIs: confirmed revenue, pending requests, travellers booked, package count |
| A5 | "Let me pause a package without deleting it." | Hide / publish toggle |
| A6 | "Only I should edit my packages." | Ownership checks on every agency action |

### 2.3 Platform admin (Travvy operator)

* Sees and manages **all** packages and bookings.
* Can mark packages as *featured* on the home page.
* First admin is created from environment variables at deploy time.

## 3. Scope

### Release 1.0 (this release)
* Landing page with animated hero, search, featured trips, how-it-works, guarantees, testimonials, agency pitch, FAQ and contact form
* Accounts: traveller and agency sign-up, sign-in by username or email, sign-out
* Package search and filtering, package detail pages
* Booking, confirmation, My trips, cancellation
* Verified reviews and ratings
* Traveller guide
* Agency partner console and package editor
* Admin role
* Docker deployment, CI pipeline, automated tests

### Release 1.1 (next)
* Online payments (Razorpay / Stripe) with refunds on cancellation
* Email and SMS notifications (booking received, confirmed, reminders)
* Password reset by email
* Image upload to object storage (S3 / R2) instead of image paths
* Wishlist / saved trips

### Release 2.0 (later)
* Agency verification workflow and payouts
* Seat inventory per departure date
* Multi-language (Hindi, regional languages)
* Trip chat between traveller and agency
* Analytics dashboard and coupon codes

## 4. Architecture

```
Browser ──HTTPS──> Reverse proxy (TLS) ──> Tomcat 10.1 (Travvy WAR) ──JDBC/Hikari──> MySQL 8
```

| Layer | Technology | Notes |
|---|---|---|
| Presentation | JSP + JSTL, CSS design system, vanilla JS | All output escaped with `c:out` / `fn:escapeXml`; no inline scripts or styles, so CSP stays strict |
| Controllers | Jakarta Servlets (`com.travvy.web`) | Grouped by audience: public, auth, traveller, agency |
| Security | `SecurityFilter` | Security headers, CSRF token on every POST, login and role gates |
| Data access | DAOs over JDBC (`com.travvy.dao`) | Prepared statements only; HikariCP pool |
| Database | MySQL 8 | Schema in `tourism/src/main/resources/db/` |
| Config | Environment variables | No secrets in source code |

### Data model

* **users**: travellers, agencies and admins (`role`), bcrypt `password_hash`
* **packages**: owned by an agency user; pricing, availability, itinerary, inclusions, tips
* **bookings**: user + package + date + travellers + total + status
* **reviews**: one per user per package, only after booking
* **inquiries**: contact-form messages

## 5. Security checklist

- [x] Passwords hashed with bcrypt (cost 12); minimum strength enforced
- [x] Database credentials from environment variables only
- [x] SQL injection: prepared statements everywhere
- [x] XSS: all user data escaped; strict Content-Security-Policy
- [x] CSRF: per-session token checked on every POST, plus SameSite=Lax cookies
- [x] Session fixation: session ID rotated at login; HttpOnly cookie
- [x] Brute force: 5 failed logins locks the account name for 15 minutes
- [x] Access control: travellers see only their own bookings; agencies only their own packages
- [x] Open redirects: `next` parameter restricted to local paths
- [x] Clickjacking: `X-Frame-Options: DENY` and `frame-ancestors 'none'`
- [ ] Payments and PCI scope (Release 1.1)
- [ ] Distributed rate limiting (when running more than one app instance)

## 6. Quality

* Unit and integration tests (`mvn verify`) run the real schema against H2 in MySQL mode
* GitHub Actions CI builds and tests on every push
* End-to-end flows verified: browsing, filters, sign-up, login, booking, confirmation, cancellation, reviews, agency package creation, booking status updates, access control, CSRF and XSS

## 7. Going live checklist

1. Provision MySQL 8 (managed service recommended) and create a dedicated DB user
2. Set `DB_URL`, `DB_USER`, `DB_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`; leave `DB_SEED` off
3. Deploy the Docker image behind a TLS-terminating proxy (Nginx, Caddy, a cloud load balancer)
4. Turn on daily database backups
5. Replace demo images with licensed high-resolution photos
6. Point the domain, then check the security headers with securityheaders.com
