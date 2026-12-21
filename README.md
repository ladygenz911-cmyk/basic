# Prism v2 — High-Leverage Visual Language for Images, Videos & Anime VFX

Prism (`.prism`) is a compact, declarative language built so both humans and low-output-token AI assistants (DeepSeek, ChatGPT, Claude, Gemini) can create **advanced images, cinematic videos, and Gojo-vs-Sukuna-style anime fight animations** in just 15–30 lines of code.

## Why DeepSeek Gives Code Instead of an Image/Video (Important!)

Text-only chat AIs like **DeepSeek** cannot render binary PNG/MP4 files directly inside chat just from reading a GitHub repo link. You have **two zero-setup ways** to see your visual right away without cloning or running `npm run dev`:

1. **Instant Preview Inside DeepSeek Chat**: Ask DeepSeek to output a **single self-contained HTML5 Canvas file** (or **SVG** for images) — click Download/Preview in DeepSeek and it plays/renders right in your browser with Play/Pause and Save PNG!
2. **One-Click Prism Studio**: Open your hosted Prism Studio link, paste any `.prism` script (even shorthand syntax without colons!), and click **Export** for **PNG**, **JPG**, **WebM Video**, **Storyboard PNG**, **Standalone HTML**, or **Copy Live Render Link** (`#prism=...`) that auto-renders on open.

## What Makes Prism v2 Powerful

- **1-line anime action & VFX primitives**: `fighter` (15 articulated cel-shaded poses with scarf, blade, aura & afterimages), `domain` (`void`, `shrine`, `eclipse`), `beam`, `energyOrb`, `lightning`, `slash`, `shockwave`, `explosion`, `debris`, `crack`, `speedlines`, `aura`, `lensFlare`, `callout`
- **Sakuga impact engine**: scene-local `effect impactFlash`, `effect invert`, `effect bloom`, `effect chromatic`, plus camera `dutch` tilt, `punch` zoom, and impact-timed `shakeAt`
- **Forgiving AI-friendly parser**: supports both strict `key: value` and shorthand syntax (`count 140`, CSS `0%/100%` gradient stops, normalized `0..1` coordinates)
- **Auto-render share links**: `#prism=<encoded>` opens, renders, and plays automatically with zero copy-paste
- **Safe, deterministic pure-AST runtime**: zero `eval()`

## Run, Test & Validate

```bash
npm install
npm run dev
npx tsx --test src/prism/prism.test.ts
npx tsx bin/prism-check.ts path/to/script.prism
```
