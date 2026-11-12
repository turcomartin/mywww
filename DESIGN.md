---
name: Martín Rodríguez Turco Portfolio
description: An engineering field atlas for work, systems, and evidence.
colors:
  midnight: "#05070b"
  panel: "#0b0f18"
  ink: "#f1f3f5"
  muted: "#a0aab8"
  blue: "#4e70ff"
  orange: "#ff914d"
  rule: "rgba(155, 175, 210, .23)"
typography:
  display:
    fontFamily: "Work Sans, Helvetica Neue, sans-serif"
    fontSize: "clamp(3.5rem, 7.2vw, 7.1rem)"
    fontWeight: 550
    lineHeight: 0.93
    letterSpacing: "-.065em"
  headline:
    fontFamily: "Work Sans, Helvetica Neue, sans-serif"
    fontSize: "clamp(2.75rem, 5.7vw, 5.8rem)"
    fontWeight: 520
    lineHeight: 0.98
    letterSpacing: "-.06em"
  body:
    fontFamily: "Work Sans, Helvetica Neue, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Work Sans, Helvetica Neue, sans-serif"
    fontSize: ".68rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: ".12em"
rounded:
  micro: "2px"
  small: "4px"
  medium: "8px"
spacing:
  xs: "8px"
  sm: "16px"
  md: "32px"
  lg: "48px"
  section: "clamp(5rem, 10vw, 9.5rem)"
components:
  action-primary:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.midnight}"
    typography: "Work Sans, Helvetica Neue, sans-serif; 650"
    rounded: "0"
    padding: ".75rem 1rem"
    height: "3.2rem"
  caption-panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "0"
    padding: "1rem 1.1rem 1.1rem"
---

# Design System: Martín Rodríguez Turco Portfolio

## Overview

**Creative North Star: “The Engineering Field Atlas”**

This portfolio treats engineering work as connected systems to inspect: a signal enters, a product takes shape, and evidence is recorded in the field. Near-black space gives the work room to read, while fine rules, coordinates, status marks, and compact annotations provide the language of a working atlas. Work Sans supplies a precise, contemporary voice without turning the page into a conventional corporate template.

The visual identity belongs to Martín's portfolio and remains distinct from Cepstrum.app. Blue and orange are the paired signals in the system: blue carries structural and technical emphasis; orange marks action, transition, and selected details. Real Mandelbrot contours occupy the outer edges as a quiet, evolving field behind readable content.

**Key Characteristics:**

- Dark, spacious, editorial foundation.
- Blue/orange signal accents used with restraint.
- Technical annotations, rules, and evidence-led framing.
- Fractal edge field as the signature ambient graphic.

## Colors

The palette pairs a blue-black ground and cool, high-contrast text with saturated blue and warm orange signals.

### Primary

- **Signal Blue** (#4e70ff): Headline emphasis, links, status indicators, and structural marks.
- **Signal Orange** (#ff914d): Primary actions, punctuation, live status, and selected details. Use alongside blue as a signal, not as a broad background wash.

### Neutral

- **Midnight Field** (#05070b): Page ground and scrollbar track.
- **Panel Ink** (#0b0f18): Recessed caption and technical display surfaces.
- **Instrument White** (#f1f3f5): Primary text and high-priority content.
- **Field Gray** (#a0aab8): Supporting text and annotations; lighter grays are used where contrast or hierarchy calls for them.
- **Survey Rule** (rgba(155, 175, 210, .23)): Section dividers and quiet boundaries.

**The Signal Pair Rule.** Blue and orange identify meaningful states and navigation; keep long-form reading text neutral.

## Typography

**Display Font:** Work Sans (with Helvetica Neue, sans-serif fallback)
**Body Font:** Work Sans (with Helvetica Neue, sans-serif fallback)
**Label/Mono Font:** Work Sans; no separate monospace family is established.

**Character:** A single variable sans family keeps the system cohesive. Large, tightly tracked headings bring editorial confidence; small uppercase labels act like instrument readouts and field notes.

### Hierarchy

- **Display** (550, `clamp(3.5rem, 7.2vw, 7.1rem)`, `.93` line-height): Name-led hero statement.
- **Headline** (520, `clamp(2.75rem, 5.7vw, 5.8rem)`, `.98` line-height): Section titles.
- **Title** (520, generally `clamp(1.4rem, 2.3vw, 2rem)` through `clamp(3rem, 5vw, 5rem)`, 1–1.2 line-height): Project and organization titles.
- **Body** (400, `1rem`, `1.6` line-height): General reading copy; constrain individual copy blocks to roughly 35–72 characters where the composition does so.
- **Label** (500–650, `.57rem`–`.78rem`, `.08em`–`.13em` tracking, often uppercase): Coordinates, dates, status, and technical metadata.

**The Readout Rule.** Tight tracking and uppercase belong to short labels; keep prose in sentence case and comfortable line lengths.

## Layout

Use a centered content measure of `min(100% - 3.5rem, 82rem)` on wide screens, narrowing to `min(100% - 2rem, 82rem)` below 640px. The page alternates generous section openings with compact, ruled evidence rows. Desktop compositions pair narrative with a caption or project artifact; at tablet and phone widths, project material stacks and copy remains the reading priority. Section padding is fluid (`clamp(5rem, 10vw, 9.5rem)`) and reduces to `4.7rem` on small screens. Keep the side field behind the content and preserve clear text contrast.

## Elevation & Depth

Depth is mostly tonal and atmospheric: translucent dark panels, fine borders, subtle radial fields, and the side fractal field. Shadows are used sparingly to separate the caption specimen from the scene and to give panels a little spatial presence, rather than to imply a generic card stack.

### Shadow Vocabulary

- **Caption lift** (`0 24px 90px rgba(1,3,8,.35)`): The hero caption specimen.
- **Specimen lift** (`0 16px 45px rgba(0,0,0,.38)`): The caption inset inside the selected-work illustration.

## Shapes

The form language is mostly square and instrument-like: panels and actions use crisp corners, thin strokes, and deliberate alignment. Small circular marks signal status; orbital ellipses and irregular Mandelbrot contours provide the recurring organic geometry. Focus outlines use a small 2px radius and a 2px orange stroke offset by 5px. Do not round every container into a card.

## Components

### Buttons

Actions feel direct and compact, with an editorial link as the quiet counterpart to the filled control.

- **Shape:** Square corners on action links.
- **Primary:** Orange field, midnight text, `.75rem 1rem` padding, `3.2rem` minimum height, 650 weight.
- **Hover / Focus:** Primary warms to `#ffad76`; actions lift by 2px on hover. Keyboard focus uses the shared orange outline.
- **Text action:** No filled surface; light text shifts to orange on hover.

### Cards / Containers

Technical specimens are framed display surfaces, not a repeated generic card pattern.

- **Corner Style:** Square by default.
- **Background:** Translucent midnight or panel ink.
- **Shadow Strategy:** Subtle lift for the caption specimen only; see Elevation & Depth.
- **Border:** Thin cool-blue-gray stroke, typically 1px.
- **Internal Padding:** Around `1rem`; use responsive inner spacing for caption content.

### Navigation

The header uses a compact wordmark, simple text links, and a clearly orange LinkedIn contact path. Links are muted at rest and brighten on hover. At phone widths, navigation wraps into a full-width row beneath the wordmark.

### Mandelbrot Field

The signature ambient graphic renders genuine Mandelbrot contours as blue-to-orange edge tendrils over the full viewport, behind the site shell. Its contours fade inward to keep content readable. Pointer position and page scroll cause subtle drift; the field pauses when outside the viewport and becomes static when reduced motion is preferred. If WebGL or shader setup is unavailable, a low-resolution static canvas fallback preserves the visual cue.

## Do's and Don'ts

### Do:

- **Do** use `#05070b` as the page ground and Work Sans as the shared type family.
- **Do** use `#4e70ff` and `#ff914d` for meaningful emphasis and system signals.
- **Do** frame work with clear evidence labels, restrained rules, and generous negative space.
- **Do** keep the fractal field behind content, subtle, and responsive to reduced-motion settings.
- **Do** keep Cepstrum's own brand separate from the portfolio identity.

### Don't:

- **Don't** turn the page into a generic grid of rounded cards.
- **Don't** put bright fractal detail behind dense copy or compromise text contrast.
- **Don't** use blue and orange as competing large-area fills.
- **Don't** introduce a separate display or mono typeface without a system-level reason.
