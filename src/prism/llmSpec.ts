/**
 * Complete documentation, LLM specification, README, and Prompt Builder
 * designed so users can push this repo to GitHub and give its URL directly
 * to DeepSeek, ChatGPT, Claude, or Gemini to generate images and videos in Prism.
 */

export interface ReferenceSection {
  id: string;
  title: string;
  description: string;
  items: Array<{ name: string; signature: string; note: string }>;
  example: string;
}

export const LANGUAGE_REFERENCE: ReferenceSection[] = [
  {
    id: 'headers',
    title: 'Program Header',
    description: 'Declare whether you are building a still image or an animated video, along with resolution, duration, FPS, and looping.',
    items: [
      { name: 'image', signature: 'image "Title" 1080x1350', note: 'Static high-resolution artwork or poster.' },
      { name: 'video', signature: 'video "Title" 1280x720 8s 30fps loop', note: 'Deterministic timeline animation exported to WebM or PNG storyboard.' },
      { name: 'background', signature: 'background linear(top -> bottom, #0b132b, #f48c5f)', note: 'Solid color or gradient fill behind all layers.' },
      { name: 'let', signature: 'let accent = #f5a524', note: 'Reusable variables for colors, positions, or math.' },
    ],
    example: `video "Sunset Intro" 1280x720 6s 30fps loop
let gold = #ffd166
background linear(top -> bottom, #0f172a, #7c2d12)
text "HELLO PRISM" at center size: 72 weight: 700 color: gold`,
  },
  {
    id: 'shapes',
    title: 'Geometric Primitives & Text',
    description: 'Position shapes using pixels, percentages (50%), center, or live math expressions with t.',
    items: [
      { name: 'circle / ellipse', signature: 'circle at (50%, 50%) r: 80 fill: #f5a524', note: 'Supports fill, stroke, strokeWidth, shadow, blur, opacity.' },
      { name: 'rect / rounded / square', signature: 'rounded at center w: 320 h: 120 radius: 20 fill: #1e293b', note: 'Centered at (x, y) by default for effortless layout.' },
      { name: 'ring / arc', signature: 'arc at center r: 120 start: 0 end: 240 color: #ffd166 strokeWidth: 8', note: 'Ideal for loaders, posters, and celestial orbits.' },
      { name: 'polygon / star', signature: 'star at center points: 5 r: 70 inner: 30 fill: gold', note: 'Regular polygons and multi-point stars.' },
      { name: 'line / wave / path', signature: 'wave y: 50% amp: 50 freq: 2 speed: 1.2 color: #38bdf8', note: 'Lines, harmonic sine waves, and SVG path data (d:).' },
      { name: 'text', signature: 'text "Frame {frame}" at center size: 64 weight: 700 tracking: 4', note: 'Supports {var} interpolation, font, align, outline, typewriter.' },
    ],
    example: `image "Geometric Emblem" 1000x1000
background #0e1015
ring at center r: 260 color: #f5a524 @ 0.4 strokeWidth: 2
star at center points: 8 r: 150 inner: 60 fill: linear(top -> bottom, #ffd166, #d97706)
text "PRISM" at (50%, 82%) size: 54 weight: 700 tracking: 12 color: #f8fafc`,
  },
  {
    id: 'environments',
    title: 'Procedural Environments',
    description: 'One-line layers that paint rich skies, landscapes, weather, particles, and lighting deterministically.',
    items: [
      { name: 'sky', signature: 'sky top: #091124 mid: #1e3557 bottom: #f48c5f sun: (50%, 60%)', note: 'Atmospheric sky gradient with optional glowing sun.' },
      { name: 'stars / aurora / clouds', signature: 'aurora color: #4ade80 y: 24% height: 140 layers: 3', note: 'Twinkling starfields, flowing northern lights, drifting clouds.' },
      { name: 'mountains / pineRow', signature: 'mountains layers: 3 base: 70% color: #16223b fog: #f48c5f snow: true', note: 'Multi-layer parallax ridges with fog and tree silhouettes.' },
      { name: 'water / cityline', signature: 'cityline y: 78% count: 24 height: 320 windowColor: #fcd34d', note: 'Rippling reflective water and lit building skylines.' },
      { name: 'particles', signature: 'particles rain count: 140 color: #bae6fd speed: 500', note: 'Types: rain, snow, embers, sparks, bokeh, mist, fireflies, dust, bubbles.' },
      { name: 'rays / burst / lantern', signature: 'rays at (50%, 60%) count: 14 length: 600 color: gold @ 0.14', note: 'Volumetric god rays, radial bursts, and glowing lanterns.' },
    ],
    example: `video "Northern Night" 1280x720 6s 30fps loop
sky top: #060913 mid: #13213c bottom: #1e3a5f
stars count: 120 twinkle: 1.4
aurora color: #34d399 color2: #60a5fa y: 28% height: 160
mountains layers: 2 base: 78% color: #0f172a fog: #38bdf8 snow: true
particles snow count: 80 speed: 42`,
  },
  {
    id: 'animation',
    title: 'Animation, Tweens & Easing',
    description: 'Animate any property with arrows (from -> to), inline directives (fade, moveY, scale, orbit), or math using t.',
    items: [
      { name: 'Tween', signature: '100 -> 500 over 0s..3s ease outCubic', note: 'Works on numbers, colors, and camera zoom/pan.' },
      { name: 'fade', signature: 'fade: in 0.4s..1.4s out 6s..7s', note: 'Automatic opacity fade-in and fade-out windows.' },
      { name: 'move / moveX / moveY', signature: 'moveY: 32 -> 0 over 0s..1.2s ease outBack', note: 'Offsets layer position relative to at.' },
      { name: 'pulse / bob / spin', signature: 'pulse: 0.92..1.08 every 2s', note: 'Effortless looping secondary motion.' },
      { name: 'orbit', signature: 'orbit center r: 180 speed: 0.35 offset: 90', note: 'Revolves a layer continuously around a point.' },
      { name: 'typewriter', signature: 'typewriter: 0.4s..3.2s', note: 'Reveals text layers character by character.' },
    ],
    example: `video "Smooth Motion" 1280x720 4s 30fps loop
background #0e1015
circle at (25%, 50%) -> (75%, 50%) over 0s..4s ease inOutCubic r: 54 fill: #f5a524 pulse: 0.9..1.1 every 1.2s
text "EASING" at (50%, 28%) size: 48 color: #f8fafc typewriter: 0.3s..2.2s`,
  },
  {
    id: 'scenes',
    title: 'Scenes, Loops & Components',
    description: 'Organize multi-scene videos with transitions, reuse visual parts with def, and build intricate art with repeat and for.',
    items: [
      { name: 'scene', signature: 'scene "Intro" 0s..3s transition fade 0.5s { ... }', note: 'Transitions: fade, slideLeft, slideRight, slideUp, zoom, wipe, none.' },
      { name: 'camera', signature: 'camera { zoom: 1 -> 1.1, panX: -12 -> 12 }', note: 'Cinematic zoom, pan, rotate, and shake.' },
      { name: 'def', signature: 'def Card(x, y, c) { rounded at (x, y) w: 120 h: 80 fill: c }', note: 'Reusable parameterized component blocks.' },
      { name: 'repeat / for / if', signature: 'repeat 12 as i { ... }', note: 'Generate grids, mandalas, lantern fields, or dynamic series.' },
    ],
    example: `video "Ring Mandala" 1080x1080 6s 30fps loop
background #0e1015
repeat 12 as i {
  let a = i * 30 + t * 20
  let x = cx + cos(rad(a)) * 220
  let y = cy + sin(rad(a)) * 220
  circle at (x, y) r: 28 fill: hsl(i * 30, 80%, 62%) @ 0.85
}`,
  },
  {
    id: 'charts-effects',
    title: 'Data Charts & Post Effects',
    description: 'Turn numbers into animated visual stories and finish every frame with subtle film grading.',
    items: [
      { name: 'barChart', signature: 'barChart at center values: [20, 48, 82] labels: ["A","B","C"]', note: 'Staggered rounded bars with automatic axis scaling.' },
      { name: 'lineChart', signature: 'lineChart at center values: [12, 34, 29, 74] progress: p', note: 'Smooth area gradient curve with reveal progress.' },
      { name: 'ringChart', signature: 'ringChart at center r: 90 value: 78 color: #f5a524', note: 'Clean circular KPI progress gauge.' },
      { name: 'effect vignette / grain', signature: 'effect vignette strength: 0.42', note: 'Also supports letterbox, scanlines, tint, and border.' },
    ],
    example: `video "Metrics Card" 1280x720 4s 30fps loop
background #0f131b
let p = clamp(t / 2, 0, 1)
barChart at center w: 720 h: 360 values: [32, 64, 58, 92] labels: ["Q1", "Q2", "Q3", "Q4"] color: #f5a524 progress: p
effect vignette strength: 0.35`,
  },
  {
    id: 'anime-vfx',
    title: 'Anime Fighters & Action VFX',
    description: 'Create Gojo vs Sukuna-scale fight choreography in just a few lines — built specifically so humans and low-token AI models stay fast and expressive.',
    items: [
      { name: 'fighter', signature: 'fighter "Azure" at (26%, 62%) pose: dash facing: right accent: #38bdf8 trail: 4 blade: true', note: 'Poses: idle, stance, dash, punch, kick, charge, beam, clash, slash, guard, levitate, domain, impact, jump.' },
      { name: 'domain', signature: 'domain shrine color: #24070b accent: #ef4444 radius: 520', note: 'Backdrops: void (cosmic vortex), shrine (crimson eclipse + torii), eclipse.' },
      { name: 'beam / energyOrb', signature: 'beam from: (24%, 56%) to: (50%, 54%) width: 46 color: #38bdf8', note: 'Opposing energy beams and swirling plasma power spheres.' },
      { name: 'lightning / slash', signature: 'slash at center angle: -24 length: 780 width: 24 color: #ef4444 progress: p', note: 'Flickering recursive lightning bolts and tapering cleave slash arcs.' },
      { name: 'shockwave / explosion / debris / crack', signature: 'shockwave at center r: 480 color: #a855f7 count: 3 progress: p', note: 'Impact rings, smoke/fire blasts, flying rocks, and dimensional cracks.' },
      { name: 'speedlines / callout / lensFlare', signature: 'callout "CLEAVE!" at (50%, 25%) size: 84 color: #fde047 shake: 5', note: 'Radial or horizontal manga speedlines, heavy-stroke SFX, and anamorphic flares.' },
      { name: 'impactFlash / invert / chromatic / bloom', signature: 'effect impactFlash at: 3.1s duration: 0.14s color: #ffffff', note: 'Sakuga flash frames, inverted hit frames, RGB edge split, and glow.' },
    ],
    example: `video "Clash Scene" 1280x720 4s 30fps loop
camera { zoom: 1.05 -> 1.16 dutch: -3 shakeAt: 1.2s punch: 0.18 duration: 0.45s }
domain void color: #050814 accent: #38bdf8
speedlines at center count: 72 inner: 190 color: #fff @ 0.28
fighter "A" at (18%, 63%) pose: beam facing: right accent: #38bdf8 hair: #f8fafc aura: 1.4
fighter "B" at (82%, 63%) pose: clash facing: left accent: #ef4444 hair: #f87171 aura: 1.4
beam from: (25%, 56%) to: (50%, 54%) width: 44 color: #38bdf8
beam from: (75%, 56%) to: (50%, 54%) width: 44 color: #ef4444
energyOrb at (50%, 54%) r: 64 color: #a855f7 glow: 1.5
effect impactFlash at: 1.2s duration: 0.12s
effect chromatic amount: 10`,
  },
];

export const LLM_SPEC_MARKDOWN = `# Prism v2 Language Spec (Compact LLM Reference)

Prism (\`.prism\`) is a high-leverage declarative language for generating **images**, **cinematic videos**, and **anime fight animations** (Gojo vs Sukuna style) in very few lines — built specifically so low-output-token AI models stay fast and accurate.

## IMPORTANT: How to Respond to the User
- **NEVER tell the user to run \`git clone\`, \`npm install\`, or \`npm run dev\`.**
- Check what the user wants:
  - **If the user wants to SEE the image/animation immediately inside this chat** (no external app): return a **single self-contained \`\`\`html file** (using HTML5 Canvas \`requestAnimationFrame\` + a "Save PNG" / "Play/Pause" bar) OR a **single \`\`\`svg** for still images — so the user can preview/open it directly with **one click**.
  - **If the user asks for \`.prism\` code for Prism Studio**: return **only** valid \`.prism\` code inside one \`\`\`prism code block (always start with \`image\` or \`video\` header and use \`key: value\` colons).

## Strict Prism Syntax Rules
1. Return **only** valid \`.prism\` code inside one \`\`\`prism code block.
2. Start with a header: \`image "Title" 1080x1350\` OR \`video "Title" 1280x720 10s 30fps loop\`.
3. Never use JS syntax (\`import\`, \`function\`, \`const\`, \`var\`, \`let x;\`). Use \`let x = expr\`.
4. Always use colons for properties (\`count: 140\`, \`opacity: 0.7\`, \`height: 70%\`). Units: \`50%\`, \`120\`, \`2.5s\`, \`45deg\`, \`center\`. Comments: \`#\` or \`//\`.
5. Colors: \`#38bdf8\`, alpha \`cyan @ 0.4\`, \`rgb()\`, \`rgba()\`, \`hsl(h,s,l)\`, named (\`obsidian, ivory, cream, gold, amber, sunset, coral, rose, crimson, sky, blue, indigo, violet, teal, emerald, mint, midnight, slate, silver, white, black, transparent\`).
6. Gradients: \`linear(top -> bottom, #050814, #1e293b)\`, \`linear(135deg, c1, c2)\`, \`radial(c1, c2, transparent)\`, \`conic(0deg, c1, c2)\`.

## Time, Vars & Math
- Vars: \`t\` (scene-local sec — use this for \`at:\` / \`shakeAt:\` inside scenes!), \`gt\` (global sec), \`p\`/\`progress\` (0..1), \`frame\`, \`w\`, \`h\`, \`cx\`, \`cy\`, \`fps\`, \`duration\`, \`pi\`, \`tau\`.
- Math: \`sin, cos, tan, abs, sqrt, pow, floor, ceil, round, min, max, clamp(x,a,b), lerp(a,b,t), map(v,i0,i1,o0,o1), smoothstep, fract, mod, deg, rad, rand(s), noise(x,y,s), fbm(x,y,o,s)\`.
- Easing: \`ease("outCubic", p)\` — \`linear, smooth, inQuad, outQuad, inOutQuad, inCubic, outCubic, inOutCubic, inSine, outSine, inOutSine, inExpo, outExpo, inOutExpo, inBack, outBack, outElastic, outBounce, spring\`.
- Color fns: \`hsl(h,s,l,a?)\`, \`alpha(c,a)\`, \`mix(c1,c2,t)\`. Interpolation: \`"FRAME {frame}"\`.

## Structure & Camera
\`\`\`prism
scene "Clash" 0s..3s transition zoom 0.25s {
  camera { zoom: 1.05 -> 1.16 dutch: -3 shake: 5 shakeAt: 0.9s punch: 0.18 duration: 0.45s }
  # layers...
}
def Unit(x, y, c) { circle at (x, y) r: 20 fill: c }
repeat 6 as i { ... }
for x in 0..10 step 2 { ... }
if t > 1 { ... } else { ... }
group x: 0 y: 0 opacity: 1 { ... }
\`\`\`
Transitions: \`fade, slideLeft, slideRight, slideUp, zoom, wipe, none\`.

## Anime & Action VFX Primitives (High-Leverage — 1 Line Each!)
- \`fighter "Azure" at (26%, 62%) pose: beam facing: right color: #0f172a accent: #38bdf8 hair: #f8fafc eyes: #7dd3fc scarf: true blade: false trail: 4 aura: 1.3 scale: 1.18\`
  - Poses: \`idle, stance, dash, rush, punch, kick, charge, beam, clash, slash, levitate, domain, guard, impact, jump\`
- \`domain <void|shrine|eclipse> color: #050814 accent: #38bdf8 radius: 520 speed: 1.2\`
- \`beam from: (24%, 56%) to: (50%, 54%) width: 46 color: #38bdf8 core: #ffffff flare: 1.0\`
- \`energyOrb at (50%, 54%) r: 68 color: #a855f7 core: #ffffff glow: 1.6 tendrils: 8\` (alias: \`orb\`)
- \`lightning from: (0%, 20%) to: (50%, 54%) color: #38bdf8 width: 4 jitter: 32 branches: 3 seed: 5\`
- \`slash at (52%, 52%) angle: -24 length: 780 width: 24 color: #ef4444 core: #fff progress: clamp((t-0.5)/0.8,0,1)\`
- \`shockwave at (50%, 54%) r: 480 width: 16 color: #a855f7 count: 3 progress: fract(t * 0.85)\`
- \`explosion at (50%, 50%) r: 300 color: #f97316 core: #fef08a progress: clamp(t / 1.1, 0, 1) seed: 13\`
- \`debris at (52%, 58%) count: 32 spread: 420 color: #1e293b accent: #ef4444 progress: p gravity: 240 seed: 8\`
- \`crack at (50%, 54%) r: 340 branches: 12 color: #f8fafc @ 0.85 width: 2.8 seed: 11\`
- \`speedlines at center count: 80 inner: 180 color: #fff @ 0.28 speed: 22 style: radial\` (or \`horizontal\`)
- \`aura at (50%, 60%) r: 90 height: 220 color: #38bdf8 intensity: 1.2\`
- \`lensFlare at (50%, 54%) color: #a855f7 size: 220\`
- \`callout "CLEAVE!" at (50%, 31%) size: 68 color: #fde047 stroke: #090b10 angle: -6 shake: 4\`

## General Shapes, Environments & Charts
- **Shapes**: \`circle, ellipse, rect, rounded, square, ring, arc, polygon, star, line, wave, path, bezier, burst, crosshair, badge, text\`
- **Environments**: \`sky, stars, aurora, clouds, mountains, water, pineRow, cityline, particles <rain|snow|embers|sparks|bokeh|mist|fireflies|dust|bubbles>, sun, moon, lantern, rays, grid, dots\`
- **Charts**: \`barChart, lineChart, ringChart\`
- **Common props**: \`at (x,y)\`, \`opacity\`, \`scale\`, \`rotate\`, \`shadow\`, \`shadowColor\`, \`blur\`, \`blend\`

## Animation Directives
\`fade: in 0.2s..0.8s out 3s..4s\` | \`move: (x1,y1) -> (x2,y2) over 0s..1s ease outExpo\` | \`moveX\` | \`moveY\` | \`scale: 0.8 -> 1.1\` | \`spin: 0 -> 360 over 6s\` | \`pulse: 0.92..1.08 every 2s\` | \`bob: 14 every 3s\` | \`orbit center r: 180 speed: 0.35\` | \`typewriter: 0.5s..2.5s\` | any prop tween \`r: 60 -> 200 over 0s..2s ease outCubic\`.

## Post-Processing Effects (scene-local \`at:\` inside scenes)
- \`effect impactFlash at: 0.9s duration: 0.14s color: #ffffff\`
- \`effect invert at: 0.75s duration: 0.08s\`
- \`effect bloom strength: 0.45 color: #a855f7\`
- \`effect chromatic amount: 12\`
- \`effect vignette strength: 0.42\` | \`effect grain amount: 0.03\` | \`effect letterbox ratio: 2.35\` | \`effect scanlines opacity: 0.14 gap: 4\` | \`effect tint color: #f5a524 amount: 0.12\` | \`effect border size: 24 color: #fff\`

## 16-Line Anime Clash Example (Gojo vs Sukuna Style)
\`\`\`prism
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
callout "CLASH!" at (50%, 30%) size: 68 color: #fde047 stroke: #050814 angle: -5 shake: 4
effect chromatic amount: 12
effect invert at: 0.75s duration: 0.08s
effect impactFlash at: 0.85s duration: 0.14s color: #ffffff
effect letterbox ratio: 2.35
\`\`\`
`;

export const README_MARKDOWN = `# Prism v2 — High-Leverage Visual Language for Images, Videos & Anime VFX

Prism (\`.prism\`) is a compact, declarative language designed so humans and low-output-token AI assistants (DeepSeek, ChatGPT, Claude, Gemini) can create **advanced images, cinematic videos, and Gojo-vs-Sukuna-style anime fight animations** in just 15–30 lines of code.

## Important Note About Chat AIs (DeepSeek, etc.)
Text-only chat AIs **cannot output binary PNG/MP4 files directly in chat** from a GitHub link alone — they only output text/code. You have **two zero-setup ways** to see your image or video immediately:
1. **Instant Preview Inside DeepSeek Chat**: ask DeepSeek to follow \`docs/LLM_SPEC.md\` and return a **single self-contained HTML5 Canvas file** (or **SVG** for images) — click DeepSeek's Download/Preview button and it opens directly in your browser with Play/Pause and Save PNG. No \`npm install\`, no cloning!
2. **One-Click Prism Studio**: open your hosted Prism Studio link, paste any \`.prism\` script (even shorthand syntax without colons!), and export **PNG**, **JPG**, **Storyboard**, **Standalone HTML**, **WebM Video**, or a **Live Render Link** (\`#prism=...\`) that auto-renders on open.

## What Makes Prism v2 Powerful
- **1-Line Anime Action & VFX Primitives**: \`fighter\` (15 articulated cel-shaded poses with scarf/blade/afterimages), \`domain\` (\`void\`, \`shrine\`, \`eclipse\`), \`beam\`, \`energyOrb\`, \`lightning\`, \`slash\`, \`shockwave\`, \`explosion\`, \`debris\`, \`crack\`, \`speedlines\`, \`aura\`, \`lensFlare\`, \`callout\`
- **Sakuga Impact Engine**: scene-local \`effect impactFlash\`, \`effect invert\`, \`effect bloom\`, \`effect chromatic\`, plus camera \`dutch\` tilt, \`punch\` zoom, and impact-timed \`shakeAt\`
- **Forgiving AI-Friendly Parser**: accepts both strict (\`count: 140\`) and shorthand (\`count 140\`, CSS \`0%/100%\` gradient stops, normalized \`0..1\` coordinates)
- **Auto-Render Share Links**: share \`#prism=<encoded>\` URLs that open, render, and play immediately with zero copy-paste
- **Safe, Deterministic Pure-AST Runtime**: zero \`eval()\`, frame-exact preview & export

## Running Locally & Validating
\`\`\`bash
npm install
npm run dev
npx tsx --test src/prism/prism.test.ts
npx tsx bin/prism-check.ts path/to/your-script.prism
\`\`\`
`;

export function buildAiPrompt(options: {
  repoUrl: string;
  goal: string;
  mode: 'image' | 'video';
  resolution: string;
  durationSec: number;
  styleNotes: string;
  includeInlineSpec: boolean;
  outputFormat?: 'prism' | 'instant-html';
}): string {
  const cleanUrl = options.repoUrl.trim() || 'https://github.com/YOUR_USERNAME/prism';
  const goalText = options.goal.trim() || 'An epic anime duel with dashing slashes, opposing energy beams, crackling lightning, impact flash frames, and a domain expansion finale';
  const outputFormat = options.outputFormat ?? 'prism';
  const [wStr, hStr] = options.resolution.split('x');
  const wNum = parseInt(wStr || '1280', 10);
  const hNum = parseInt(hStr || '720', 10);

  if (outputFormat === 'instant-html') {
    return [
      `Do NOT tell me to run git clone, npm install, or npm run dev.`,
      `Create a single, 100% self-contained HTML file that renders immediately when opened in any browser (no external libraries or APIs):`,
      ``,
      `Visual goal (${options.mode}, ${wNum}x${hNum}${options.mode === 'video' ? `, ${options.durationSec}s looping animation` : ''}):`,
      `"${goalText}"`,
      options.styleNotes.trim() ? `Style direction: ${options.styleNotes.trim()}` : '',
      ``,
      `Requirements:`,
      `- Output ONE complete \`\`\`html code block with full HTML5 Canvas rendering (100% inline JS/CSS).`,
      `- Include a crisp dark viewing frame, Play/Pause button${options.mode === 'video' ? `, smooth 60fps requestAnimationFrame loop (${options.durationSec}s)` : ''}, and a "Save PNG" button.`,
      `- Use rich gradients, atmospheric glow, crisp silhouettes, and cinematic composition.`,
      `- Output ONLY the \`\`\`html code block. No setup instructions.`,
    ].filter(Boolean).join('\n');
  }

  const headerSpec =
    options.mode === 'video'
      ? `video "Title" ${options.resolution} ${options.durationSec}s 30fps loop`
      : `image "Title" ${options.resolution}`;

  const intro = options.includeInlineSpec
    ? `You are writing code in the Prism v2 visual programming language (.prism) defined below.\n`
    : `Read the Prism v2 specification at ${cleanUrl}/blob/main/docs/LLM_SPEC.md before writing code.\n`;

  const lines = [
    intro.trim(),
    '',
    `Task: Create a high-impact Prism ${options.mode} for:`,
    `"${goalText}"`,
    '',
    `Requirements:`,
    `- Start with: ${headerSpec}`,
    `- Always use colons for properties (e.g. count: 140, opacity: 0.7) and percentages/pixels.`,
    `- Keep code compact using Prism's 1-line primitives (fighter, domain, beam, energyOrb, lightning, slash, shockwave, speedlines, sky, mountains, particles, etc.).`,
    options.styleNotes.trim() ? `- Style direction: ${options.styleNotes.trim()}` : '',
    options.mode === 'video'
      ? `- Use multi-scene choreography or dynamic camera zoom/dutch/punch/shakeAt with scene-local impactFlash/invert frames.`
      : `- Focus on dramatic composition, contrast, depth, and clean typography.`,
    `- Do NOT tell me to run npm install or git clone.`,
    `- Output ONLY valid .prism code inside a single \`\`\`prism code block. No JavaScript or prose.`,
  ].filter(Boolean);

  if (options.includeInlineSpec) {
    lines.push('', '---', '', LLM_SPEC_MARKDOWN.trim());
  }

  return lines.join('\n');
}
