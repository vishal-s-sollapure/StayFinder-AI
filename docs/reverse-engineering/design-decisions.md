# Design & Engineering Decisions

## 1. Visual Identity & Colour System

To establish a distinct Indian hospitality identity rather than imitating Airbnb's high-contrast white/coral aesthetic, StayFinder AI adopts an earthy, editorial palette:

| Token | Hex | Role |
| --- | --- | --- |
| Warm Ivory | `#F8F5EF` | Primary canvas background, warm paper tone |
| Charcoal | `#292722` | Primary typography, high-contrast buttons, structural ink |
| Terracotta | `#A65F45` (and `#8A4932` dark variant) | Signature brand accent, active states, accessible text links |
| Sand | `#D8C7B0` | Subtle borders, chips, surface separation |
| Sage | `#657563` (and `#4A5748` dark variant) | Nature/calm accents and preview status pills |

**Accessibility decision:** Pure `#A65F45` against `#F8F5EF` sits slightly below `4.5:1` for small body text. Therefore, primary solid buttons use `#292722` (Charcoal) with `#F8F5EF` text (`>13:1`), while small terracotta text links use the deeper `#8A4932` shade (`>5.3:1`) to maintain WCAG AA legibility.

---

## 2. Original Regional Artwork Over Fragile External URLs

In Phase 2, rather than hotlinking third-party stock photos that can break offline, fail CORS/CSP checks, or misrepresent demonstration stays as real listings, each destination uses bespoke architectural SVG illustrations (`client/src/assets/StayArtwork.tsx`). Real verified photography will be introduced via managed storage when live host onboarding is built.

---

## 3. Honest Demonstration Data Policy

- Every seeded property and destination carries `isDemoData: true`.
- API responses expose `meta.isDemoData: true`.
- The UI renders a clear `DemoNoticeBanner` and `"Demo Stay"` badges so no visitor mistakes demonstration inventory for live bookable properties.

---

## 4. No Fake AI or Premature Booking Flows

- **No simulated LLM chat:** The AI Stay Assistant section explains upcoming capabilities (natural-language stay matching, seasonal context, INR budgeting) without fake chat boxes or hardcoded "AI" replies.
- **No dead buttons:** All navigation links, city chips, filters, and search forms execute real client/API actions. Booking, payment, and authentication buttons are intentionally omitted until Phases 3–5.

---

## 5. Independent Frontend & Backend Workspaces

Keeping `client/package.json` and `server/package.json` self-contained (with root `package.json` acting only as a convenience runner) ensures **Vercel** can build `client/` directly and **Render** can build/run `server/` without workspace hoisting friction.
