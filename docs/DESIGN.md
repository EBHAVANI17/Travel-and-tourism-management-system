# Travvy — Design System

The live source of truth is `frontend/tailwind.config.ts` (tokens) and `frontend/src/app/globals.css` (components).
This page lists the tokens and the page anatomy so the design can be rebuilt as a Figma file (colour and text styles, components, frames).

The look follows the client's reference: an airy off-white canvas, olive greens, a lime highlight, big rounded photo panels, floating glass cards and stat boxes.

## 1. Colour styles

| Token | Hex | Use |
|---|---|---|
| cream | `#F3F2EC` | Page background |
| paper | `#FBFAF6` | Panels, cards |
| line | `#E6E4DA` | Borders, dividers |
| ink | `#1C2A20` | Headings, body text |
| ink-soft | `#4A5547` | Secondary text |
| ink-muted | `#727C6E` | Captions, helper text |
| moss | `#4E6B35` | Primary buttons, accent words, links |
| moss-dark | `#3B5428` | Testimonials band, button hover |
| moss-light | `#9CC36A` | Logo hill, decoration |
| moss-wash | `#EEF3E4` | Icon tiles, eyebrow pills |
| lime | `#D7EC7A` | Main call-to-action, contact card, "Coming soon" |
| lime-wash | `#F2F8D5` | Tips and "what happens next" boxes |
| sun | `#F0B44C` | Star ratings |
| danger | `#C2453B` | Errors, cancel |

## 2. Type

Font: **Manrope** (400–700).

| Style | Size / line | Weight |
|---|---|---|
| Display (hero) | 70 / 1.04, 48 on mobile | 600 |
| H2 section | 48 / 1.1, 36 on mobile | 600 |
| H3 card | 18–20 / 1.3 | 600 |
| Body large | 18 / 1.6 | 400 |
| Body | 15–16 / 1.6 | 400 |
| Eyebrow | 11, letter-spacing 0.18em, uppercase | 600 |

## 3. Shape, depth, spacing

- Radius: panels 40px, image cards 24px, cards 24px, inputs 16px, buttons and chips fully round
- Shadows: `soft` (resting cards), `lift` (floating cards, booking card)
- Section panels are inset 12–20px from the window edge so the cream background frames them
- 8px spacing grid; container max 1240px

## 4. Components

`btn-primary` (moss) · `btn-lime` · `btn-ghost` (outlined) · `btn-danger` · `chip` / `chip-active` · `eyebrow` pill · `input` / `field` · `card` · status badge (pending, confirmed, completed, cancelled, live, hidden) · star rating · package card (photo zoom, style chip, rating pill, lime arrow) · floating mini trip card (glass) · stat box · tall image pillar card · page header panel · alert.

## 5. Motion

| Motion | Where | Spec |
|---|---|---|
| Fade-up reveal | every section | 0.7s, ease (0.2, 0.7, 0.2, 1), 28px rise, staggered 80–120ms |
| Slow zoom | hero and page photos | 1.0 → 1.08 over 24s, alternate |
| Bob | floating trip cards | 10px up and down, 6s, offset per card |
| Count-up | stat boxes | counts to the live number when visible |
| Marquee | destination strip | 40s loop, edge fade mask |
| Image zoom | card hover | scale 1.1, 0.7s |
| Draw | booking confirmation tick | stroke draws in 0.8s |

All motion is turned off when the device asks for reduced motion.

## 6. Landing page anatomy (desktop 1440)

1. **Nav**: logo · Packages, Travel guide, How it works, For partners · Sign in · lime "Start planning" pill. Turns frosted on scroll.
2. **Hero panel**: eyebrow · "Explore India, *Travel* Smarter." · subtitle · search pill with a moss button · style chips · 4 stat boxes (live numbers) · Kerala photo faded in from the right · 3 floating glass trip cards · round "Explore all trips" button.
3. **Mission panel**: heading with an accent word · two buttons · 3 tall image cards (Plan & Book, Explore Nearby, Get Around) with icon discs and "Coming soon" lime tags.
4. **Destination marquee**.
5. **Trending trips panel**: scrollable trip cards with arrow controls · "Real trips. Real people." block · lime "Need help planning?" form.
6. **How it works**: 4 numbered step cards.
7. **The Travvy promise**: 6 icon cards.
8. **Traveller stories**: moss-dark band with review cards.
9. **For partners**: agencies (Live), hotels and rentals (Coming soon).
10. **FAQ** accordion · **Footer**.

Screenshots: `docs/screenshots/`.
