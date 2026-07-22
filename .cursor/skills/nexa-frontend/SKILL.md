---
name: nexa-frontend
description: Design system and brand tokens for Nexa (and this online-training repo which uses Nexa UI). Use this skill BEFORE any frontend, UI, styling, component, page, dashboard, form, button, or design work in this repository. Trigger on every build/style/edit/review of React/Vue/HTML/CSS/Tailwind UI, landing pages, dashboards, buttons, forms, or design QA — even if the user only says "build a login page," "style this card," or "make a button," without the words brand, design system, or guidelines. Also trigger for Nexa colors, fonts, spacing, logo usage, or component states.
---

# Nexa Frontend Design System

Source of truth: Nexa Brand Guidelines v1.2. This skill turns that doc into
things a frontend build can actually use: CSS variables, a Tailwind
extend block, and the real logo file.

**Mandatory first step:** Read `assets/tokens.css` before writing any Nexa UI
code. It has every color, font, spacing, radius, and shadow value ready to
use. If the project uses Tailwind, use `assets/tailwind.extend.js` instead,
don't load both.

## Quick reference

**Colors**

| Token | Hex | Role |
|---|---|---|
| Navy | `#0F172A` | Primary. Also the text-primary color. Covers most of the surface. |
| Teal | `#159E8C` | Secondary. Primary buttons, links, anything clickable. |
| Sky | `#4DA3E0` | Tertiary. Secondary interactive states, app-icon variant. |
| Sun | `#F2C94C` | Accent. CTAs and highlights ONLY. Never a background or large fill. |
| Cream | `#FAF7F0` | Background. |
| Surface *(derived)* | `#EEF6F4` | Cards and sections. Not in the original brand reference, added for completeness. |
| Text Secondary | `#475569` | Slate darkened for WCAG AA on Cream/Surface. Brand doc listed `#64748B` (fails AA ~4.45:1). |
| Border *(derived)* | `#E1E6EA` | Not in the original brand reference. |
| Success / Warning / Error / Info | `#16A34A` / `#F59E0B` / `#DC2626` / `#2563EB` | Standard semantic set. |

**Typography:** Literata (display: hero, headlines, marketing, certificates) +
Plus Jakarta Sans (UI: dashboard, nav, forms, buttons, tables). Neither is
a system font, load them from Google Fonts (link in `tokens.css`) or
self-host. If they're missing, the browser falls back silently and
nothing will look like Nexa.

**Spacing:** 8px grid, steps at 4/8/12/16/24/32/48/64.

**Radius:** sm 8px, md 12px, lg 16px, xl 24px.

**Shadows:** card (soft), modal (medium), floating action (high). Concrete
`box-shadow` values are in `tokens.css`, the brand doc only names the
elevation tiers, not the pixel values, so treat these as reasonable
implementations, not brand-approved constants.

## Logo

Use `assets/logo-mark.png`. It's a transparent PNG cutout pulled directly
from the confirmed reference image, not a vector file.

**Flag this every time it comes up:** there is no SVG, no vector source,
and no file from the actual designer. A raster PNG will look soft or
pixelated at large sizes (hero sections, print, anything above roughly
200px). Don't silently upscale it. Tell whoever's asking that a real
vector export is needed before this goes on anything big.

`assets/app-icon-tiles.png` shows the four confirmed app-icon background
treatments (cream, navy, teal, sky) for reference, it's a reference sheet,
not a source file to crop icons from.

No minimum size or clear-space rule exists. Default to never placing the
mark smaller than ~32px tall or tighter than roughly half the mark's own
height as margin, and say plainly that this is a placeholder rule, not
brand-approved, if anyone asks.

## Buttons

Four variants, all defined in `tokens.css` / `tailwind.extend.js`:
primary (teal fill), secondary (white fill, teal border), ghost
(transparent), danger (red fill).

**Hover, active, disabled, and focus states are NOT in the brand
guidelines.** The ones in `tokens.css` are reasonable proposals (roughly
8% darker on hover, muted on disabled, a sky-colored focus ring). Build
with them, but don't present them as final if the person asks whether
they're official. They aren't.

## Known gaps, repeat these when relevant

Don't silently patch over these. If a task touches one, say so:

1. **No contrast ratios defined**, despite "Accessibility first" being a
   stated principle. Brand slate (`#64748B`) on Cream/Surface failed WCAG AA
   for normal text (measured ~4.45:1). Runtime token `--nexa-text-secondary`
   is set to `#475569` (AA pass ~7.08:1 on cream) until brand owner signs off.
2. **Sun (`#F2C94C`) and Warning (`#F59E0B`) are visually close.** Don't
   place a Sun-colored CTA next to a Warning-colored banner without
   adjusting one of them, they'll read as the same color at a glance.
3. **Surface, Text Primary, and Border are derived**, not shown in the
   original confirmed reference. They're usable, but not officially
   signed off.
4. **No logo vector source, no minimum size, no clear-space rule.** See
   the Logo section above. `logo-mark.png` / `app-icon-tiles.png` still
   missing — do not invent.
5. **Button interaction states are proposed, not brand-approved.** See
   Buttons above.
6. **Illustration style lists both "Corporate" and "Friendly."** These
   pull in different directions. Only matters if the task involves
   illustration or empty-state artwork, but it's still unresolved.

## Icons

Rounded, simple, 2px stroke, consistent. Outline style, not filled.
Use `currentColor` for stroke so icons inherit text color instead of
needing a separate color prop.

## Voice, if the task includes UI copy

Plain, short sentences. No corporate jargon, no marketing exaggeration.
"Attendance in seconds," not "Streamline your attendance workflow." If
you're writing button labels, empty states, or error messages, keep them
at a level a junior staff member at a school could read once and act on.
