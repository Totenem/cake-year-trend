# Design System: Year Cake

Generated with the `taste-design` skill (`.claude/skills/taste-design`), adapted for a playful, user-content-first tool.
Dials: Creativity 7 · Density 4 · Variance 6 · Motion 5.

## 1. Visual Theme & Atmosphere
A calm, warm-paper interface that lets the user's cake be the loudest thing on screen. The chrome is quiet
(warm off-white, charcoal ink, one raspberry accent); the cake canvas carries the colour and personality.
Layouts are left-aligned and asymmetric on marketing screens, and a clean two-pane workspace (preview | controls)
in the editor. Motion is soft and weighty: springy easing, small stagger reveals, one slow floating loop on the hero cake.

## 2. Color Palette & Roles
- **Warm Paper** (#FAF6F4) — page canvas
- **Pure Surface** (#FFFFFF) — panels, sheets, inputs
- **Charcoal Plum** (#2B2024) — primary text (never pure black)
- **Dusty Mauve** (#75666B) — secondary text, hints (AA on canvas)
- **Whisper Line** (rgba(43,32,36,0.12)) — 1px borders and dividers
- **Raspberry** (#C23B6B) — the single accent: primary buttons, selection, focus ring (AA with white text)
- **Raspberry Mist** (#FBE7EE) — selected/hover tint of the accent
- Cake canvas colours (user-chosen pastels) live only inside the scene, never in the UI chrome.

## 3. Typography Rules
- **Display:** Outfit Variable — tight tracking (-0.02em), hierarchy via weight, headlines scale with `clamp()`.
- **Body:** Geist Variable — 1rem minimum, 1.55 leading, 65ch max line length.
- **Cake handwriting (scene only):** Patrick Hand — bundled so exported images look identical on every device.
- **Banned:** Inter, generic serifs, emojis in UI.

## 4. Component Stylings
- **Buttons:** pill, 44px min height, flat (no glow). Primary = Raspberry fill, secondary = outlined, tertiary = text. Active state moves 1px down.
- **Panels:** 20px radius, whisper border, soft plum-tinted shadow only where elevation matters (sheet, sticky preview).
- **Inputs:** label above, 2px focus ring in Raspberry, error text below in a tinted block.
- **Chips / swatches:** 44px hit area; selected state = Raspberry ring + mist fill.
- **Loading:** skeleton shimmer matching the preview aspect ratio — no spinners.
- **Empty states:** a composed block (icon, one line of guidance, one action).

## 5. Layout Principles
- Mobile first. Below 900px a single column with a compact sticky preview (≤ 34dvh) that never covers controls.
- 900px and up: two columns — sticky preview left (max 420px), controls right (max 560px).
- Landing: split, left-aligned hero; steps as a zig-zag list (no three-equal-cards row).
- Full-height uses `dvh`. No horizontal scroll at any width. Touch targets ≥ 44px.

## 6. Motion & Interaction
- Easing `cubic-bezier(0.2, 0.8, 0.2, 1)` (spring-like), durations 160–420ms.
- Staggered reveal on first paint; hero cake floats ±6px on a 7s loop.
- Animate `transform` and `opacity` only. Respect `prefers-reduced-motion`.

## 7. Anti-Patterns (Banned)
No emojis in UI · no Inter · no pure black · no neon glows · no purple/blue gradients · no centered hero ·
no three-equal-cards row · no invented statistics · no marketing clichés ("seamless", "elevate", "unleash") · no spinners.
