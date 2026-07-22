# Online training — agent instructions

## Always first

Read and follow [`.cursor/skills/nexa-frontend/SKILL.md`](.cursor/skills/nexa-frontend/SKILL.md) before any work. UI must use Nexa tokens in `assets/tokens.css` or `assets/tailwind.extend.js` (not both for the same controls).

## Project stack (confirmed by user rules)

- Package manager: **pnpm**
- State: **Pinia**
- Styling: **Tailwind CSS** + Nexa palette (no off-palette gradients)
- Architecture: **SOLID**; reuse existing UI components; shared UI → global `ui` folder

## Missing brand assets

- `logo-mark.png` — **not provided**; do not invent a logo
- `app-icon-tiles.png` — **not provided**; do not invent tiles
- Request real files from brand owner before shipping logo/icon UI
