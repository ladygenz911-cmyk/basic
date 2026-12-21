# Prism v2 — High-Leverage Visual Language for Images, Videos & Anime VFX

Prism (`.prism`) is a compact, declarative programming language built so both humans and low-output-token AI assistants (DeepSeek, ChatGPT, Claude, Gemini) can create **advanced images, cinematic videos, and Gojo-vs-Sukuna-style anime fight animations** in just 15–30 lines of code.

## What Makes Prism v2 Powerful

- **1-line anime action & VFX primitives**: `fighter` (15 articulated cel-shaded poses with scarf, blade, aura & afterimages), `domain` (`void`, `shrine`, `eclipse`), `beam`, `energyOrb`, `lightning`, `slash`, `shockwave`, `explosion`, `debris`, `crack`, `speedlines`, `aura`, `lensFlare`, `callout`
- **Sakuga impact engine**: scene-local `effect impactFlash`, `effect invert`, `effect bloom`, `effect chromatic`, plus camera `dutch` tilt, `punch` zoom, and impact-timed `shakeAt`
- **One-line procedural environments**: `sky`, `stars`, `aurora`, `clouds`, `mountains`, `water`, `pineRow`, `cityline`, `particles`, `rays`, `lantern`
- **Multi-scene video timelines**: `scene "Name" 0s..4s transition zoom 0.25s { ... }`
- **Built-in animated charts, loops & components**: `barChart`, `lineChart`, `ringChart`, `let`, `def`, `repeat`, `for`, `if`
- **Safe, deterministic pure-AST runtime**: zero `eval()`, frame-exact preview and export to **PNG**, **JPG**, **WebM Video**, and **Storyboard PNG**

## Using Prism with DeepSeek or Any AI

1. Push this repository to GitHub.
2. Share your GitHub link with DeepSeek (or any LLM) and ask it to read `docs/LLM_SPEC.md`:
   > "Read `docs/LLM_SPEC.md` in `https://github.com/YOUR_USER/prism`. Write a 10-second multi-scene Prism (`.prism`) anime fight video with dashing slashes, opposing energy beams, crackling lightning, domain expansion, and impact flash frames. Return only valid `.prism` code."
3. Copy the `.prism` code and paste it into **Prism Studio** (or build prompts in the **GitHub Kit** tab).
4. Preview live and click **Export** to save your image or WebM video.

## Quick Example — Anime Beam Clash (18 Lines)

```prism
video "Hollow Clash" 1280x720 4s 30fps loop
camera { zoom: 1.06 -> 1.18 ease inOutSine dutch: -2 shake: 5 shakeAt: 0.8s punch: 0.2 duration: 0.5s }
domain void color: #070514 accent: #a855f7 speed: 1.6
speedlines at center count: 80 inner: 190 color: #e2e8f0 @ 0.28 speed: 26
fighter "Azure" at (17%, 63%) pose: beam facing: right color: #0f172a accent: #38bdf8 hair: #f8fafc scarf: true aura: 1.4 scale: 1.16
fighter "Crimson" at (83%, 63%) pose: clash facing: left color: #1a090d accent: #ef4444 hair: #f87171 aura: 1.4 scale: 1.16
beam from: (24%, 56%) to: (50%, 54%) width: 46 color: #38bdf8 core: #ffffff
beam from: (76%, 56%) to: (50%, 54%) width: 46 color: #ef4444 core: #fef08a
energyOrb at (50%, 54%) r: 68 color: #a855f7 core: #ffffff glow: 1.6 tendrils: 8
crack at (50%, 54%) r: 340 branches: 12 color: #f8fafc @ 0.85 width: 2.8 seed: 11
lightning from: (50%, 54%) to: (18%, 22%) color: #38bdf8 width: 4 jitter: 36 branches: 3 seed: 5
lightning from: (50%, 54%) to: (82%, 18%) color: #ef4444 width: 4 jitter: 36 branches: 3 seed: 14
shockwave at (50%, 54%) r: 520 width: 16 color: #a855f7 count: 3 progress: fract(t * 0.85)
callout "CLASH!" at (50%, 22%) size: 80 color: #fde047 stroke: #050814 angle: -5 shake: 4
effect chromatic amount: 12
effect invert at: 0.75s duration: 0.08s
effect impactFlash at: 0.85s duration: 0.14s color: #ffffff
effect letterbox ratio: 2.35
```

## Run, Test & Validate

```bash
npm install
npm run dev
npx tsx --test src/prism/prism.test.ts
npx tsx bin/prism-check.ts path/to/script.prism
```

## Repository Structure

- `src/prism/` — Lexer, parser, safe AST evaluator, anime VFX engine, procedural renderer, syntax highlighter, and exporters
- `src/components/` — Prism Studio IDE, live canvas stage, timeline, Examples gallery, Language docs, and GitHub Kit
- `docs/LLM_SPEC.md` — Compact, low-token language specification engineered for LLMs
- `bin/prism-check.ts` — Command-line validator for `.prism` files
