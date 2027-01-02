# Travvy design system

The live source of truth is `frontend/tailwind.config.ts` (tokens) and `frontend/src/app/globals.css` (components). This page lists them so the design can be rebuilt as a Figma file.

The look combines five references chosen by the client: a sunset hero, serif headings and a search pill; a navy base with package cards; an orange accent with an overlapping photo collage; tall ovals and moving reviews; and calm tinted panels. The feeling to aim for: warm, elegant, effortless.

The logo is `brand/travvy-logo.png`; `python3 brand/make.py` makes every size from it: the full logo, a version for dark backgrounds (dark blue letters turn white), and the T alone for app icons and browser tabs.

## 1. Colour

| Token | Hex | Use |
|---|---|---|
| `cream` | `#FBF8F9` | Page background |
| `paper` | `#FFFFFF` | Cards; text on navy |
| `mist` | `#F2F6F9` | Quiet fills inside white cards |
| `line` | `#E7EDF3` | Borders, dividers |
| `ink` / `navy` | `#03233A` | Headings, main buttons, footer |
| `navy-dark` | `#031929` | Hover on navy, photo gradients |
| `ink-soft` | `#4A5663` | Body text |
| `ink-muted` | `#5F6B78` | Captions, helper text |
| `navy-wash` | `#EAF6FA` | Pale sky panels, icon tiles |
| `peach` / `peach-wash` | `#F8D6C8` / `#FDF1EB` | Warm panels, tips |
| `orange` | `#FC7515` | **Only** the search button, active filters and tabs, the Drag badge, and highlights on navy |
| `sun` | `#F5A623` | Star ratings |
| `danger` | `#C2453B` | Errors, cancel |

Text on orange is always navy: white on this orange is too hard to read.

## 2. Type

**DM Serif Display** for H1 and H2 (one weight, italics for the emphasised phrase), **Inter** for everything else.

| Style | Desktop | Phone |
|---|---|---|
| Home H1 | 72 / 1.06 | 40 |
| Page H1 | 56 / 1.08 | 40 |
| H2 | 44 / 1.12 | 30 |
| Card title | 20 semibold | 20 |
| Body | 16, large 18 | 16, large 18 |
| Label | 13 | 13 |

## 3. Shape and space

- Cards 20px radius, large panels 32px, buttons, chips and search fully round, nearby cards full ovals
- Shadows: `soft` for resting cards, `lift` (0 12px 32px navy 12%) for the search pill and hover
- Container 1240px, 104px between home page sections (64px on phones), 20px side margins on phones
- Icons: Lucide outlines, 1.5 to 1.7px. Tap targets are at least 44px.

## 4. Components

`btn-primary` (navy), `btn-orange` (search only), `btn-soft` (sky), `btn-ghost`, `btn-danger`, `chip`, `eyebrow`, `input` / `field`, `card`, `PackageCard`, `SaveButton`, `SearchPill`, `PageHeader` (band with an optional photo fading in from the right), `VehicleArt` (our own drawings, one per vehicle type), `StatusBadge`, `Stars`.

## 5. Motion

| Motion | Where | Spec |
|---|---|---|
| Headline lines rise, search pill floats up | Home, on load | done within 900 ms |
| Parallax | Hero photo and collage | each at its own speed |
| Fade up | Sections and page headers | 28px, once |
| Lift, photo zoom, arrow nudge | Card hover | 6px, 105%, 300 to 500 ms |
| City frames slide right to left | Third section of the home page | the section holds still while page scroll moves the frames; a swipe row on phones |
| Cursor arc | Whole site except the consoles, mouse only | tapered orange curve that fades at rest |
| Drift | Review rows, opposite directions | stops on hover, on focus and with the Pause button |

With reduced motion on, parallax, sliding, the cursor arc, drifting and reveals are off and the content is simply there.

## 6. Home page

1. **Navbar**: transparent, turning white on scroll. Packages, Nearby, Stays, Rentals; saved, sign in, "Plan a trip".
2. **Hero and search**: sunset beach, two-line headline, three overlapping photos. The search pill has four tabs, and each one carries its place, dates and group size into that page. On phones it is one field that opens a full-screen form.
3. **Benefits**: four short labels. The hero itself holds only the headline, photos and search.
4. **Featured packages**: style filters and three cards.
5. **Explore nearby**: "Use my location", a type-any-city box, and large frames of world cities that slide right to left and open Explore there.
6. **Stays**: one large card and up to four more.
7. **Rentals**: All, Scooters, Bikes, Cars; four cards.
8. **Reviews**: two drifting rows once there are six reviews, a plain row before that.
9. **Partners**, then **FAQ** with the planning form.
10. **Footer**: navy with a curved top edge.

## 7. Business pages

Admin, agency, hotel, rental and payout pages share one frame (`components/console/`): a navy sidebar on wide screens (the site menu on phones), four key numbers with a peach icon on the ones that need action, booking value by month (one navy series, value on hover, a table for screen readers), "Next up", and status filters above the bookings.

The pattern follows travel and hotel dashboards on Pinterest and Dribbble; the colours and type are Travvy's own.

## 8. Photos and honesty

- The site's own photos are from Unsplash and listed in `frontend/src/lib/photos.ts`.
- Converted prices always carry "≈"; totals show the rupee amount that is charged first, then the conversion. Without recent rates the currency picker is not shown.
- Reviews show the photo of the trip, never a stock portrait. Demo reviews are marked "(sample)" and exist only in the demo profile.
- Left out of the client's brief because nothing stands behind them yet: newsletter sign-up, social links and guest ratings for stays (star class is shown instead).

Screenshots: `docs/screenshots/`.
