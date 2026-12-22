---
name: "SECTOR ZERO — Tactical Defense UI"
description: "Grimdark, weathered industrial sci-fi design system for the SECTOR ZERO mobile tower defense game."
---

## Overview

**SECTOR ZERO** is a grimdark, dirty industrial sci-fi mobile tower defense game inspired by *StarCraft* Terran command consoles and *Alien Shooter* tactical hardware. Every surface feels like bolted gunmetal plating, riveted steel bulkheads, and high-contrast amber/emerald/cyan tactical instrumentation.

- **Audience:** Mobile strategy and tower defense players who value immediate tactical readability, crisp unit stats, and visceral mechanical feedback.
- **Visual Style:** Weathered gunmetal steel panels (`#182029`) over deep hull-black substrates (`#0a0e13` / `#10151c`), framed by 1px `#334155` machined borders, inset top specular highlights, subtle corner rivets, and diagonal yellow/black caution-stripe hazard accents. Zero neon-purple cyberpunk clutter.

## Colors

High-contrast industrial instrumentation on dark gunmetal steel. Color carries strict tactical meaning: Amber (`#f59e0b`) drives primary commands and upgrades, Tactical Green (`#22c55e`) signals active mission continuation and all-target capability, Sky Cyan (`#38bdf8` / `#0ea5e9`) identifies anti-air and cryo systems, and Alert Red (`#ef4444`) marks hull breaches, lives lost, and destructive actions.

```yaml
colors:
  background: "#0a0e13"
  on-background: "#f8fafc"
  surface: "#10151c"
  on-surface: "#f8fafc"
  surface-panel: "#182029"
  on-surface-panel: "#f8fafc"
  surface-elevated: "#1e293b"
  on-surface-elevated: "#f8fafc"
  surface-recessed: "#090d11"
  on-surface-recessed: "#f8fafc"
  muted: "#94a3b8"
  outline: "#334155"
  outline-highlight: "#475569"
  primary: "#f59e0b"
  on-primary: "#090d11"
  primary-glow: "#fde68a"
  secondary: "#22c55e"
  on-secondary: "#090d11"
  tertiary: "#38bdf8"
  on-tertiary: "#090d11"
  danger: "#ef4444"
  on-danger: "#090d11"
  danger-surface: "#450a0a"
  on-danger-surface: "#fecaca"
  rust-surface: "#2b1410"
  on-rust-surface: "#fed7aa"
  rust-outline: "#7c2d12"
  badge-gnd: "#d97706"
  on-badge-gnd: "#090d11"
  badge-air: "#0ea5e9"
  on-badge-air: "#090d11"
  badge-all: "#22c55e"
  on-badge-all: "#090d11"
  biome-mars: "#ea580c"
  biome-steel: "#64748b"
  biome-cryo: "#0284c7"
  biome-toxic: "#65a30d"
  biome-hive: "#dc2626"
```

## Typography

Bold monospace military display headers (**Fira Mono**, uppercase, wide letter-spacing) paired with clean humanist sans-serif (**Commissioner**) using `tabular-nums` for combat stats (`WAVE`, `HP`, `DMG`, `GOLD`).

```yaml
typography:
  display-lg:
    fontFamily: "Fira Mono"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: 3px
  display-lg-mobile:
    fontFamily: "Fira Mono"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 2.5px
  headline-lg:
    fontFamily: "Fira Mono"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 1.8px
  headline-md:
    fontFamily: "Fira Mono"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 1.2px
  title-sm:
    fontFamily: "Fira Mono"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 1px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Fira Mono"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 1px
  label-sm:
    fontFamily: "Fira Mono"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 14px
    letterSpacing: 0.8px
  stat-num:
    fontFamily: "Commissioner"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0.2px
```

## Layout & Spacing

Mobile-first 390×844 portrait tactical shell. A strict 4px base unit drives tight HUD density without crowding touch targets (minimum 44px height on primary buttons).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  page-margin: 16px
```

## Elevation & Depth

Depth is achieved through **machined steel layering** rather than soft drop shadows:
- Base substrate (`#0a0e13` / `#10151c`) sits behind riveted panel surfaces (`#182029`) with 1px `#334155` borders.
- Interactive buttons and panels use a 1px top inset highlight (`inset 0 1px 0 rgba(255,255,255,0.12)`) and a subtle bottom bevel shadow (`0 2px 0 #05080b`) to feel physically stamped into steel.
- Modals and drawers use a dark tactical scrim (`rgba(5, 8, 12, 0.82)`) without soft glassmorphism blur.

## Shapes

Sharp, chamfered 4px-rounded industrial hardware corners (`rounded-sm: 4px`) across buttons, cards, badges, and modal bunkers. Circular shapes (`rounded-full`) are reserved strictly for status LEDs and compact notification count pips.

```yaml
rounded:
  none: 0px
  sm: 4px
  DEFAULT: 4px
  md: 6px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Crisp, mechanical actuation. Buttons depress 1px on active press with instantaneous LED state feedback. Drawers slide up with tight deceleration.

```yaml
motion:
  state-change:
    duration: 90ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 140ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Direct, military-tactical, clipped. No fluff or marketing buzzwords.
- **Capitalisation:** Uppercase monospace for headers, buttons, sector codes, and target-mode pills (`GND`, `AIR`, `ALL`). Sentence case for short descriptions and codex notes.
- **Numbers:** Always `tabular-nums` with compact unit suffixes (`45g`, `2.15/s`, `34 DMG`, `★ 12/30`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Toggle** → `@components/toggle.html` — `toggle-standard`, `toggle-label`, `toggle-description`
