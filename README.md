# Prism — Visual Programming Language for Images & Videos

Prism (`.prism`) is a clean, declarative programming language built to make creating **images** and **videos** effortless for both humans and AI assistants (DeepSeek, ChatGPT, Claude, Gemini).

## Why Prism?

Writing raw Canvas, SVG, or FFmpeg scripts is verbose and error-prone. Prism replaces hundreds of lines of boilerplate with expressive visual declarations:

- **One-line procedural environments**: `sky`, `stars`, `aurora`, `clouds`, `mountains`, `water`, `pineRow`, `cityline`, `particles`, `rays`, `lantern`
- **Effortless animation**: `fade`, `moveY`, `scale`, `pulse`, `bob`, `spin`, `orbit`, `typewriter`, and `from -> to` tweens with 20+ easing curves
- **Multi-scene video timelines**: `scene "Name" 0s..4s transition slideLeft 0.5s { ... }`
- **First-class gradients, loops, variables & reusable components**: `let`, `def`, `repeat`, `for`, `if`, `linear()`, `radial()`, `conic()`
- **Built-in animated charts**: `barChart`, `lineChart`, `ringChart`
- **Safe, deterministic pure-AST runtime**: zero `eval()`, frame-exact preview and export
- **Browser Studio IDE**: live preview and export to **PNG**, **JPG**, **WebM Video**, and **Storyboard PNG**

## Using Prism with DeepSeek or Any AI

1. Push this repository to GitHub.
2. Share your GitHub link with DeepSeek (or any LLM) and ask it to read `docs/LLM_SPEC.md`:
   > "Read `docs/LLM_SPEC.md` in `https://github.com/YOUR_USER/prism`. Write an 8-second Prism (`.prism`) video of a glowing alpine sunrise with gentle camera zoom and animated title text. Return only valid `.prism` code."
3. Copy the `.prism` code and paste it into **Prism Studio** (you can also generate ready-to-paste prompts in the **GitHub Kit** tab inside the app).
4. Preview instantly, edit live, and click **Export** to save your image or WebM video.

## Quick Example

```prism
video "Alpine Dawn" 1280x720 8s 30fps loop

camera {
  zoom: 1.0 -> 1.09 ease inOutSine
}

sky top: #091124 mid: #1f335c bottom: #f48c5f sun: (50%, 62%) glow: 0.9
stars count: 95 height: 48% twinkle: 1.3 seed: 42
aurora color: #4ade80 color2: #60a5fa y: 24% height: 150 speed: 0.7
mountains layers: 3 base: 70% color: #16223b fog: #f48c5f snow: true seed: 7
water y: 74% color: #0c172e shimmer: #ffd166 speed: 1.2
pineRow y: 74% count: 32 height: 70 color: #090e1a seed: 11

text "ALPINE DAWN" at (50%, 37%) size: 78 weight: 700 tracking: 10 color: #fffaf0 {
  fade: in 0.4s..1.4s out 6.7s..7.7s
  moveY: 22 -> 0 over 0.4s..1.6s ease outCubic
}

effect vignette strength: 0.42
effect letterbox ratio: 2.35
```

## Run Locally

```bash
npm install
npm run dev
```

## Test & Validate `.prism` Scripts

```bash
# Run language compiler unit tests
npx tsx --test src/prism/prism.test.ts

# Validate any .prism file from the command line
npx tsx bin/prism-check.ts path/to/script.prism
```

## Repository Structure

- `src/prism/` — Lexer, parser, safe AST evaluator, procedural renderer, syntax highlighter, and exporters
- `src/components/` — Prism Studio IDE, live canvas stage, timeline, Examples gallery, Language docs, and GitHub Kit
- `docs/LLM_SPEC.md` — Compact language specification engineered for LLMs
- `bin/prism-check.ts` — Command-line validator for `.prism` files
