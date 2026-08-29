# gPOS — DESIGN.md (Single Source of Truth)

Design tokens for gPOS. Every screen, component, and style decision MUST derive
from this file. Do NOT introduce new colors, fonts, or radii ad hoc — edit this
file first, then apply. Goal: a calm, warm, functional cashier UI that does not
read as default AI output (no blue/indigo, no Inter, no rounded-2xl, no
transition-all, no emoji icons).

## Aesthetic direction
**"Dense, calm, warm-functional."** A real cashier tool, not a marketing landing
page. Screens are intentionally dense. Hierarchy comes from spacing and
background shift, not from borders and shadows.

## Color — Opsi 1 "Hijau Teduh"
Brand hues are capped at 3. Semantic colors are SEPARATE from brand hues.

| Token          | Hex       | Use                                  |
|----------------|-----------|--------------------------------------|
| `--brand`      | `#2F6B4F` | Header bar, primary buttons, active   |
| `--brand-ink`  | `#1F2A24` | Body text, headings                  |
| `--surface`    | `#F7F4EE` | App background (warm off-white)      |
| `--surface-2`  | `#EFEAE0` | Card / panel lift (3–5% darker)      |
| `--accent`     | `#C2773A` | Checkout / key action / highlight    |
| `--border`     | `#DAD2C4` | Hairline only (used sparingly)       |

Semantic (kept out of brand palette):
| Token             | Hex       | Use                     |
|-------------------|-----------|-------------------------|
| `--ok`            | `#2E7D32` | Paid / success          |
| `--warn`          | `#B26A00` | Pending / warning       |
| `--error`         | `#C0392B` | Failed / void / refund  |

Rules:
- NEVER use pure `#fff` or `#000` backgrounds. Always tint warm.
- Dominant brand ≈60%, neutral ≈30%, accent ≈10% of any screen.
- Accent is reserved for THE primary action per screen, not decoration.

## Typography
Pairing (NOT Inter, NOT Roboto, NOT Poppins):
- Display / headings: **Space Grotesk**
- Body / UI: **Public Sans**
- Load via `next/font/google`, self-hosted at build.

Scale (mathematical, ×1.25 app scale):
- `display` 28px / 700 · `h1` 22px / 600 · `h2` 18px / 600
- `body` 16px / 400 · `small` 13px / 400 · `caption` 12px / 500

Numerics: all prices/quantities use `font-variant-numeric: tabular-nums` and
`Rupiah` formatting `Rp 12.345`. Never let digits jitter.

## Radius & Spacing (8pt grid)
- Radius: `--r-lg` 8px, `--r-md` 6px. NO `rounded-2xl` (16px).
- Spacing scale (multiples of 8, 4 as half-step): 4 / 8 / 16 / 24 / 32 / 48.
- NEVER use 13px / 37px / odd values.
- Proximity: inside component < between components < between sections.

## Elevation & Cards
- Cards are BORDERLESS by default. Separate via: (1) whitespace, (2) bg shift
  to `--surface-2`, (3) soft shadow `0 1px 2px rgba(31,42,36,.06)`.
- Border only if all three fail; use `--border` hairline, never flat gray box.

## Motion
- Property-specific only: `transform` / `opacity`, never `transition-all`.
- Duration: 150–250ms. Easing `cubic-bezier(0.22, 1, 0.36, 1)`.
- Honor `prefers-reduced-motion: reduce` — disable non-essential motion.

## Components & Icons
- Icons: **Lucide** (SVG, `currentColor`). NO emoji as icons (🚀🔒✨).
- Touch targets: min 48×48px on cashier controls. `text-base`/`text-lg`.
- Mobile cart = bottom-sheet (Sheet component), not a side panel.

## Required states (AI often forgets these)
Every screen/component ships with: empty, loading (skeleton), error (clear
message + retry), disabled.

## Accessibility
- APCA contrast: Lc ≥75 body text, ≥45 large/bold, ≥30 non-text (icons/borders).
- Visible focus ring on every interactive element.
- Labels in Bahasa Indonesia.

## Anti-slop CI guard
A lint script fails the build if it finds: `Inter`/`Poppins`/`Geist` font
references, `transition-all`, `rounded-2xl`, hex `#3B82F6`/`#6366F1` (blue/indigo
primary), or emoji-as-icon patterns. See AGENTS.md.
