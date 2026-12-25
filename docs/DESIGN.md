# Travvy — Design System & Landing Page Spec

This is the design source of truth. It is written so it can be rebuilt one-to-one as a Figma file
(styles, components and frames). The live implementation is in `tourism/src/main/webapp/assets/css/travvy.css`.

## 1. Brand

* **Name:** Travvy
* **Personality:** warm, trustworthy, adventurous, like a well-travelled friend
* **Logo mark:** rounded square in deep teal, sunset sun (coral-to-amber gradient), teal mountain, white wave line (`assets/img/logo-mark.svg`)

## 2. Colour styles

| Token | Hex | Use |
|---|---|---|
| Ink | `#0F2A30` | Body text, dark buttons |
| Ink 2 | `#3D5358` | Secondary text |
| Muted | `#6B7F84` | Captions, helper text |
| Teal 900 | `#0B2F35` | Footer, stats band |
| Teal 800 | `#0E3B43` | Hero sky top, dark sections |
| Teal 600 | `#1F6F6B` | Links, eyebrow on cards |
| Teal 400 | `#2BB3A3` | Focus rings, accents, live dot |
| Coral | `#FF7A59` | Primary CTA |
| Coral 600 | `#F05A38` | CTA hover, prices |
| Sun | `#FFB86B` | Highlights, ratings, hero italic |
| Sand | `#F7F1E8` | Alternate section background |
| Line | `#E3E8E8` | Borders, dividers |
| Success / Warning / Danger | `#1E9E6A` / `#C98A00` / `#D64545` | Booking status |

## 3. Type styles

| Style | Font | Size / line height | Weight |
|---|---|---|---|
| Display H1 | Fraunces | 60 / 1.15 (mobile 36) | 700 |
| H2 | Fraunces | 40 / 1.15 (mobile 28) | 700 |
| H3 | Fraunces | 20 / 1.2 | 600 |
| Lead | Plus Jakarta Sans | 18 / 1.6 | 400 |
| Body | Plus Jakarta Sans | 16 / 1.6 | 400 |
| Label | Plus Jakarta Sans | 14 / 1.4 | 600 |
| Eyebrow | Plus Jakarta Sans | 12, uppercase, letter-spacing 12% | 700 |

## 4. Layout and effects

* Container 1200 px, 20 px side margins; 12-column grid with 24 px gutters
* Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96, 112
* Radius: 10 (small), 16 (medium), 24 (cards), 32 (feature panels), pill
* Shadows: sm `0 2 8 / 6%`, md `0 8 24 / 10%`, lg `0 24 60 / 18%` (ink colour)
* Breakpoints: 1024 (stack hero and splits), 820 (mobile nav, single column), 520 (small phones)

## 5. Components

| Component | Variants / states |
|---|---|
| Button | Primary (coral), Dark (teal), Ghost (outline), Danger; sizes sm / md / lg; hover lifts by 2 px with a shadow |
| Chip | Default, Active (ink), Glass (on photos) |
| Package card | 16:10 image with zoom on hover, category chip, rating pill, location and duration eyebrow, title, summary, price and CTA footer; card lifts 6 px on hover |
| Search bar | 3 fields + CTA in a white pill on the hero; fields tint sand on hover/focus |
| Feature tile | Gradient icon square, title, text; border turns teal on hover |
| Step card | Large coral number, title, text |
| Testimonial | Stars, quote, avatar initial, name and trip |
| Booking card | Price, date, travellers, phone, requests, live total (bumps on change), assurances |
| Status badge | Pending, Confirmed, Completed, Cancelled |
| Toast | Success / Error, slides in, auto-dismisses after 6 s |
| Form field | Default, focus (teal ring), error alert |
| Star rating input | 5 stars, hover fills preceding stars |

## 6. Landing page frames (desktop 1440, mobile 390)

1. **Nav**: transparent over the hero, turns frosted white after 40 px of scroll
2. **Hero** (100vh): illustrated SVG scene (teal-to-sunset sky, rising sun, layered hills, wave, dotted flight path with an animated plane). Left: pill badge, H1 with italic highlight, lead, search bar, trust row. Right: three floating destination photo cards and a "Booking confirmed" badge, tilting in 3D with the pointer
3. **Stats band**: 4 numbers that count up when scrolled into view
4. **Destination marquee**: endless scrolling names on sand
5. **Trending trips**: category chips and a 3-column package card grid
6. **How it works**: 4 step cards on sand
7. **Travvy promise**: copy on the left, 6 feature tiles on the right
8. **Traveller stories**: 3 testimonials on dark teal
9. **For agencies**: benefits list, CTAs and a tilted partner-console preview
10. **FAQ**: accordion
11. **Contact**: copy and enquiry form card
12. **Footer**: 4 columns on Teal 900

## 7. Motion

| Interaction | Spec |
|---|---|
| Scroll reveal | Fade up 28 px, 800 ms, ease `cubic-bezier(.2,.7,.2,1)`, 80 ms stagger between siblings |
| Hero scene | Sun rises (3 s), hills slide up (1.6 s, staggered), wave drifts (6 s loop), plane follows the flight path (14 s loop) |
| Floating cards | Bob 14 px, 6–7 s loops, offset delays |
| Count-up | 1.4 s, ease-out cubic |
| Card hover | Lift 6 px, image scale 1.08 over 800 ms |
| Detail hero | Slow Ken Burns zoom, 20 s alternate |
| Confirmation | Circle then tick stroke draw (0.8 s + 0.5 s) |
| Reduced motion | Every animation off when the OS asks for reduced motion |

## 8. Accessibility

* Text contrast meets WCAG AA on all backgrounds
* Visible focus ring (Sun, 3 px) on every interactive element
* Skip link, semantic landmarks, labelled form fields, `aria-expanded` on the mobile menu
* Ratings have text alternatives; decorative images use empty `alt`
