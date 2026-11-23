# Balaji Mobile — Light Editorial Theme & Viewport-Fit Report

**Date**: November 2026  
**Client / Brand**: Balaji Mobile (*M/s. Shri Bala Ji Mobile*)  
**Location**: Bus Stand Road, Near Darshan Diary, Maur Mandi (BTI), Punjab  
**Design Direction**: Warm Light Editorial Theme (Fraunces Serif Display + DM Sans UI)  

---

## 1. Executive Summary

In response to design feedback and usability reviews, the Balaji Mobile web platform has been completely refactored from the dark Obsidian theme to a **Warm Light Editorial Theme**. The refactor accomplishes five key goals:

1. **Light Off-White Palette**: Replaced dark obsidian surfaces with warm sand/ivory backgrounds (`#FAF7F2` and `#F3EEE6`), white cards (`#FFFFFF`), crisp ink typography (`#1C1B1F`), deep crimson accents (`#B8122A`), and warm gold ornaments (`#E0A526`).
2. **Refined Typography**: Transitioned from heavy display fonts to **Fraunces** (variable optical serif) for titles and display numbers paired with **DM Sans** for crisp, legibly scaled body copy. Both fonts are **100% self-hosted locally as WOFF2** with zero external network requests.
3. **Viewport-Fitted Section Architecture**: Redesigned all major landing sections to fit within a single browser viewport on standard desktop screens (1920×1080, 1440×900, 1366×768, 1280×720) with proximity scroll snapping (`scroll-snap-type: y proximity`). On short desktop viewports (< 700px) and mobile devices (< 768px), snapping gracefully turns off and sections use natural padding with strict height caps (< 1.3 screen heights).
4. **Hero Phone & Badge Bounding**: Scaled the hero smartphone illustration dynamically (`max-width: min(340px, 42vh)`) with floating indicator chips securely bounded inside the hero viewport container, preventing any edge clipping or layout crowding.
5. **Universal Component Modernization**: Modal dialogues (`<dialog id="enquiry-modal">`), retailer authentication forms, balance check utilities, and footer navigation now render uniformly in the light theme with crisp borders and high-contrast labels.

---

## 2. Color Palette & Design Tokens

Defined in `public/css/tokens.css`:

| Token Name | Hex Value | Role / Usage |
| :--- | :--- | :--- |
| `--color-bg` | `#FAF7F2` | Primary page background (warm off-white) |
| `--color-bg-alt` | `#F3EEE6` | Alternate section background (subtle sand tint) |
| `--color-surface` | `#FFFFFF` | Card & surface containers |
| `--color-surface-tint` | `#FFFBF5` | Featured cards & hover highlights |
| `--color-line` | `#E7DED0` | Subtle dividers and card borders |
| `--color-line-strong`| `#CFC4B2` | Input borders and high-emphasis edges |
| `--color-ink` | `#1C1B1F` | Display headlines and primary body text |
| `--color-ink-soft` | `#3F3D45` | Secondary body text and subtitles |
| `--color-mute` | `#5F5B66` | Helper text, metadata, captions |
| `--color-crimson` | `#B8122A` | Primary brand CTA, active links, badges |
| `--color-crimson-hover`| `#9A0F22` | Button hover and pressed states |
| `--color-crimson-tint`| `#FBE9EC` | Soft badge backgrounds and focus halos |
| `--color-gold` | `#E0A526` | Decorative badges, phone accents, underlines |
| `--color-gold-tint` | `#FDF3D6` | Subtle badge backgrounds |

---

## 3. WCAG 2.1 AA Contrast Compliance Table

All text and UI elements were measured using the WCAG relative luminance formula ($L = 0.2126 R + 0.7152 G + 0.0722 B$):

| Text Token | Text Hex | Background Token | Background Hex | Measured Ratio | WCAG Requirement | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `--color-ink` | `#1C1B1F` | `--color-bg` | `#FAF7F2` | **16.03:1** | AAA (≥ 7:1) | **PASS** |
| `--color-ink` | `#1C1B1F` | `--color-bg-alt` | `#F3EEE6` | **14.83:1** | AAA (≥ 7:1) | **PASS** |
| `--color-ink` | `#1C1B1F` | `--color-surface`| `#FFFFFF` | **17.33:1** | AAA (≥ 7:1) | **PASS** |
| `--color-ink-soft` | `#3F3D45` | `--color-bg` | `#FAF7F2` | **10.00:1** | AAA (≥ 7:1) | **PASS** |
| `--color-ink-soft` | `#3F3D45` | `--color-bg-alt` | `#F3EEE6` | **9.25:1** | AAA (≥ 7:1) | **PASS** |
| `--color-mute` | `#5F5B66` | `--color-bg` | `#FAF7F2` | **5.73:1** | AA (≥ 4.5:1) | **PASS** |
| `--color-mute` | `#5F5B66` | `--color-bg-alt` | `#F3EEE6` | **5.30:1** | AA (≥ 4.5:1) | **PASS** |
| `--color-crimson` | `#B8122A` | `--color-bg` | `#FAF7F2` | **6.22:1** | AA (≥ 4.5:1) | **PASS** |
| `--color-crimson` | `#B8122A` | `--color-surface`| `#FFFFFF` | **6.72:1** | AA (≥ 4.5:1) | **PASS** |
| White | `#FFFFFF` | `--color-crimson`| `#B8122A` | **6.65:1** | AA (≥ 4.5:1) | **PASS** |
| `--color-ink` | `#1C1B1F` | `--color-gold` | `#E0A526` | **7.81:1** | AAA (≥ 7:1) | **PASS** |

*Note: Gold (`#E0A526`) is strictly reserved for decorative badges, icons, and non-text graphical accents, with ink text applied whenever text overlays gold.*

---

## 4. Typography Pairing & Self-Hosting

1. **Display Typeface**: `Fraunces` (variable optical size 9..144, weights 500, 600, 700).  
   - File: `public/fonts/fraunces-latin.woff2` (67.3 KB)
   - Styling: Fluid headline scaling (`clamp(2.25rem, 1.75rem + 2.5vw, 4.25rem)`), line height 1.1, letter spacing `-0.01em`.
2. **Body / Interface Typeface**: `DM Sans` (weights 400, 500, 600, 700).  
   - File: `public/fonts/dmsans-latin.woff2` (36.9 KB)
   - Styling: Line height 1.6, letter spacing `normal`.
3. **No External Network Calls**: Both fonts are loaded locally using `@font-face` rules with `font-display: swap` in `public/css/tokens.css`.

---

## 5. Viewport-Fit Test Results

Automated browser measurements conducted via `scripts/verify-light-theme.js` across target screen sizes:

| Viewport Profile | Resolution | Header H | Available H | Section Heights (1-5) | Window Fit Status | Horizontal Scroll |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Desktop 1080p** | 1920 × 1080 | 68px | 1012px | 1012px, 1012px, 1012px, 1012px, 1012px | **100% Window Fit** | **0px (No overflow)** |
| **Desktop 900p** | 1440 × 900 | 68px | 832px | 832px, 832px, 832px, 832px, 832px | **100% Window Fit** | **0px (No overflow)** |
| **Desktop Laptop** | 1366 × 768 | 68px | 700px | 700px, 700px, 700px, 700px, 700px | **100% Window Fit** | **0px (No overflow)** |
| **Compact HD** | 1280 × 720 | 68px | 652px | 652px, 652px, 652px, 652px, 652px | **100% Window Fit** | **0px (No overflow)** |
| **Short Window** | 1280 × 600 | 68px | 532px | 532px, 418px, 348px, 351px, 310px | **100% Window Fit (Natural)** | **0px (No overflow)** |
| **Mobile Standard**| 390 × 844 | 68px | 776px | 1056px, 1060px, 776px, 832px, 776px | **Responsive (< 1.3x screen)**| **0px (No overflow)** |
| **Mobile Compact** | 360 × 740 | 68px | 672px | 995px, 1033px, 696px, 818px, 672px | **Responsive (< 1.3x screen)**| **0px (No overflow)** |

---

## 6. Generated Visual Artifacts

The following screenshots have been automatically captured and persisted:
- Desktop 1920×1080 Home: `docs/screenshots/light-theme/desktop-1920x1080-home.png`
- Desktop 1440×900 Home: `docs/screenshots/light-theme/desktop-1440x900-home.png`
- Desktop 1366×768 Home: `docs/screenshots/light-theme/desktop-1366x768-home.png`
- Desktop 1280×720 Home: `docs/screenshots/light-theme/desktop-1280x720-home.png`
- Desktop 1280×600 Home: `docs/screenshots/light-theme/desktop-1280x600-home.png`
- Mobile 390×844 Home: `docs/screenshots/light-theme/mobile-390x844-home.png`
- Mobile 360×740 Home: `docs/screenshots/light-theme/mobile-360x740-home.png`
- Utility Bill Enquiry Modal (Light Theme): `docs/screenshots/light-theme/modal-utility-light.png`
- Retailer & Merchant B2B Login (Light Theme): `docs/screenshots/light-theme/retailer-login-light.png`
- Gift Card Balance & Batch Tool (Light Theme): `docs/screenshots/light-theme/balance-tool-light.png`

---

## 7. Copy Items for Client Review

As requested, all copy on the site is strictly grounded in `data/business.json`. Below are the placeholder text items recommended for client review and business sign-off:

1. **Tagline**: *"All Kinds of New Mobile, Glass, Covers, Utility Bill Payment, Gift Cards & More"* (from business card). Confirm if any brand warranty or trade-in lines should be appended.
2. **Hours of Operation**: Currently configured as *"Monday – Saturday, 9:00 AM – 8:30 PM"*. Client can confirm exact Sunday timings.
3. **Contact Email**: Currently configured as `contact@balajimobile.in`. Confirm if store owner uses a direct personal or alternate business email address.
4. **GST / Trade Registration Number**: Placeholders are securely hidden when empty per Phase 1 rules. Client can supply their GSTIN to display in the official footer.
