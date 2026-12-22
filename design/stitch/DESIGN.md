---
name: "Prowider Design System"
description: "Clean, minimal, Linear- and Stripe-inspired SaaS design system for Prowider's lead generation, distribution, and testing operations."
---

## Overview

Prowider is a B2B lead generation and automated distribution platform built for operational clarity and speed. The interface draws from Linear and Stripe: high-craft light surfaces, restrained indigo accents, hairline borders instead of heavy shadows, and crisp typographic hierarchy. Every screen prioritizes scannability, predictable state feedback, and functional density without decorative clutter or unnecessary motion.

## Colors

The palette anchors on a deep, accessible Indigo (`#3525CD` primary with `#4F46E5` primary-container) over crisp light surfaces (`#FFFFFF` cards on a subtle `#FCF8FF` canvas). Status hues (`success`, `warning`, `error`, `info`) are reserved strictly for operational states—lead allocation, quota thresholds, webhook verification, and payment status—and are always paired with clear text labels or icons.

```yaml
colors:
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  info: "#4338CA"
  on-info: "#FFFFFF"
  info-container: "#E0E7FF"
  on-info-container: "#312E81"
  light:
    primary: "#3525CD"
    on-primary: "#FFFFFF"
    primary-container: "#4F46E5"
    on-primary-container: "#FFFFFF"
    secondary: "#58579B"
    on-secondary: "#FFFFFF"
    secondary-container: "#E2DFFF"
    on-secondary-container: "#140F54"
    tertiary: "#7E3000"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDBCC"
    on-tertiary-container: "#351000"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FCF8FF"
    on-background: "#1B1B24"
    surface: "#FCF8FF"
    surface-dim: "#DCD8E5"
    surface-bright: "#FCF8FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F5F2FF"
    surface-container: "#F0ECF9"
    surface-container-high: "#EAE6F4"
    surface-container-highest: "#E4E1EE"
    on-surface: "#1B1B24"
    surface-variant: "#E3E0F4"
    on-surface-variant: "#464555"
    outline: "#777587"
    outline-variant: "#C7C4D8"
    inverse-surface: "#302F39"
    inverse-on-surface: "#F3EFFC"
    inverse-primary: "#C3C0FF"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#C3C0FF"
    on-primary: "#1D00A5"
    primary-container: "#4F46E5"
    on-primary-container: "#DAD7FF"
    secondary: "#C3C0FF"
    on-secondary: "#2A276A"
    secondary-container: "#413F82"
    on-secondary-container: "#B0AEF9"
    tertiary: "#FFB695"
    on-tertiary: "#571F00"
    tertiary-container: "#A44100"
    on-tertiary-container: "#FFD2BE"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#13121B"
    on-background: "#E4E1EE"
    surface: "#13121B"
    surface-dim: "#13121B"
    surface-bright: "#393842"
    surface-container-lowest: "#0E0D16"
    surface-container-low: "#1B1B24"
    surface-container: "#1F1F28"
    surface-container-high: "#2A2933"
    surface-container-highest: "#35343E"
    on-surface: "#E4E1EE"
    surface-variant: "#464555"
    on-surface-variant: "#C7C4D8"
    outline: "#918FA1"
    outline-variant: "#464555"
    inverse-surface: "#E4E1EE"
    inverse-on-surface: "#302F39"
    inverse-primary: "#4D44E3"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

Prowider pairs **Red Hat Display** for page titles and metric callouts with **Instrument Sans** for dense UI labels, form controls, and table rows, and **Spline Sans Mono** for route paths, webhook payloads, IDs, and tabular timestamps. Numeric metrics, quotas, and table figures always use `tabular-nums` for vertical alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Display"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Red Hat Display"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Red Hat Display"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop screens use a shared top navigation bar and a centered max-width container (`1280px`) with `24px` horizontal page padding (`16px` on mobile). Cards, form groups, and table containers sit on a strict `4px` / `8px` spacing grid. Multi-column provider grids (`4` columns on desktop, `2` on tablet, `1` on mobile) collapse cleanly without horizontal overflow.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **low-contrast hairline borders** (`1px solid` using `outline-variant`) and subtle surface-tier contrast (`surface-container-lowest` `#FFFFFF` cards over `surface` `#FCF8FF` background) rather than drop shadows. Interactive focus states use crisp `2px` indigo focus rings. No glassmorphism, backdrop blurs, or decorative gradients.

## Shapes

Corners are crisp and functional: `6px` (`DEFAULT`) for buttons, inputs, and badges; `8px` (`md`) for cards, tables, and panels; `12px` (`lg`) for modal/auth containers; and `9999px` (`full`) for status pills and progress bar tracks.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Motion is minimal and strictly functional. Button hover, input focus, and tab switches settle in `100ms` with `ease-out`. No looping animations, pulsing decorative dots, or layout-shifting transitions.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is direct, operational, and concise. Use sentence case for headings, labels, and buttons (`Submit Enquiry`, `Retry Failed`, `Simulate Payment`). Status indicators pair concise nouns (`Allocated`, `Pending`, `Active`, `Past Due`) with tabular numbers (`8 / 10 leads`). Error and empty states explain what happened and offer a clear next action.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
