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
];

export const LLM_SPEC_MARKDOWN = `# Prism Language Specification (LLM Quick-Reference)

Prism (\`.prism\`) is a declarative, zero-boilerplate programming language for generating **images** and **videos** deterministically. Every script renders directly in Prism Studio (HTML5 Canvas) to PNG, JPG, Storyboard PNG, or WebM video.

## Rules for Generating Valid Prism Code
1. Return **only** valid \`.prism\` code inside a \`\`\`prism code block.
2. Start with \`image\` or \`video\` header:
   - Image: \`image "Title" 1080x1350\`
   - Video: \`video "Title" 1280x720 8s 30fps loop\`
3. Never use \`import\`, \`function\`, \`const\`, \`var\`, \`let x;\` (use \`let x = expr\`), JavaScript syntax, or DOM calls.
4. Comments start with \`#\` or \`//\`.
5. Use percentages (\`50%\`), pixels (\`120\`), seconds (\`2.5s\`), degrees (\`45deg\`), and \`center\`.
6. Colors support hex (\`#f5a524\`), alpha shorthand (\`gold @ 0.4\`), \`rgb(r,g,b)\`, \`rgba(r,g,b,a)\`, \`hsl(h,s,l)\`, and named colors (\`obsidian, ivory, cream, gold, amber, sunset, coral, rose, crimson, sky, blue, indigo, violet, teal, emerald, mint, midnight, slate, silver, white, black, transparent\`).
7. Gradients are first-class expressions:
   - \`linear(top -> bottom, #091124, #f48c5f)\`
   - \`linear(135deg, #0e1015, #1e293b)\`
   - \`radial(#fff3b0, #f59e0b, transparent)\`
   - \`conic(0deg, #f59e0b, #38bdf8, #f59e0b)\`

## Built-in Runtime Variables (available everywhere)
- \`t\` (seconds in current scene), \`gt\` (global video time), \`progress\` / \`p\` (0..1)
- \`frame\` (integer frame index), \`w\` / \`width\`, \`h\` / \`height\`, \`cx\`, \`cy\`, \`fps\`, \`duration\`, \`pi\`, \`tau\`

## Built-in Functions
- Math: \`sin, cos, tan, asin, acos, atan, atan2, abs, sqrt, pow, floor, ceil, round, sign, hypot, min, max, clamp(x,a,b), lerp(a,b,t), map(v,i0,i1,o0,o1), smoothstep(e0,e1,x), fract, mod, deg, rad\`
- Procedural: \`rand(seed), noise(x, y, seed), fbm(x, y, octaves, seed)\`
- Easing: \`ease("outCubic", p)\` — names: \`linear, smooth, inQuad, outQuad, inOutQuad, inCubic, outCubic, inOutCubic, inQuart, outQuart, inOutQuart, inSine, outSine, inOutSine, inExpo, outExpo, inOutExpo, inBack, outBack, inOutBack, outElastic, outBounce, spring\`
- Color: \`hsl(h,s,l,a?), rgb(r,g,b), rgba(r,g,b,a), alpha(col,a), mix(c1,c2,t)\`
- Format: \`fmt(n, digits), pad(n, len), len(arr)\`
- String interpolation inside quotes: \`"DAY {day}"\` or \`"{t:.1f}s"\`

## Structure & Control Flow
\`\`\`prism
let accent = #f5a524
background linear(top -> bottom, #0e1015, #1a2234)

camera {
  zoom: 1.0 -> 1.08 ease inOutSine
  panX: -12 -> 12 ease inOutSine
}

def Lantern(x, y, s) {
  lantern at (x, y) size: s color: accent
}

scene "Intro" 0s..4s transition fade 0.5s {
  # layers here
}

repeat 12 as i { ... }
for x in 0..10 step 2 { ... }
if t > 2 { ... } else { ... }
group x: 0 y: 0 opacity: 1 { ... }
\`\`\`
Valid scene transitions: \`fade\`, \`slideLeft\`, \`slideRight\`, \`slideUp\`, \`zoom\`, \`wipe\`, \`none\`.

## All Layer Types
- **Shapes**: \`circle\` (\`r, fill, stroke, strokeWidth\`), \`ellipse\` (\`rx, ry\`), \`rect\` / \`rounded\` / \`square\` (\`w, h, radius\`), \`ring\` (\`r, strokeWidth, color, dash\`), \`arc\` (\`r, start, end, strokeWidth, color\`), \`polygon\` (\`sides, r\`), \`star\` (\`points, r, inner\`), \`line\` (\`x1, y1, x2, y2, color, width, dash\`), \`wave\` (\`y, amp, freq, speed, phase, color, width, fillBelow\`), \`path\` / \`bezier\` (\`d\` or \`x1,y1,cx1,cy1,cx2,cy2,x2,y2\`), \`burst\` (\`count, inner, outer, color\`), \`crosshair\` (\`r, color\`), \`badge\` (\`text, size, fill, stroke, color\`)
- **Text**: \`text "Hello" at (50%, 50%) size: 64 weight: 700 font: "Plus Jakarta Sans" align: center tracking: 4 color: #fff shadow: 20\`
- **Procedural Environments**:
  - \`sky top: #091124 mid: #1f335c bottom: #f48c5f sun: (50%, 62%) sunSize: 64 glow: 0.9\`
  - \`stars count: 95 height: 50% twinkle: 1.3 seed: 42\`
  - \`aurora color: #4ade80 color2: #60a5fa y: 24% height: 150 layers: 3 speed: 0.7\`
  - \`clouds count: 6 y: 34% speed: 12 color: #fde68a @ 0.22 seed: 19\`
  - \`mountains layers: 3 base: 70% height: 210 color: #16223b fog: #f48c5f snow: true seed: 7\`
  - \`water y: 74% color: #0c172e shimmer: #ffd166 speed: 1.2\`
  - \`pineRow y: 74% count: 32 height: 70 color: #090e1a seed: 11\`
  - \`cityline y: 78% count: 24 height: 320 color: #0b101d windowColor: #fcd34d seed: 23\`
  - \`particles <rain|snow|embers|sparks|bokeh|mist|fireflies|dust|bubbles> count: 60 color: #fff speed: 40 size: 4 seed: 1\`
  - \`sun\` / \`moon\` (\`r, color, glow, phase\`), \`lantern\` (\`size, color\`), \`rays\` (\`count, length, color, speed, spread\`), \`grid\` (\`size, color, width\`), \`dots\` (\`size, r, color\`)
- **Charts**: \`barChart\` / \`lineChart\` (\`w, h, values: [...], labels: [...], color, progress\`), \`ringChart\` (\`r, value, strokeWidth, color, track\`)
- **Common properties on any layer**: \`at (x, y)\`, \`opacity\`, \`scale\`, \`rotate\`, \`shadow\`, \`shadowColor\`, \`blur\`, \`blend\`

## Animation Directives (inline or inside \`{ ... }\`)
- \`fade: in 0.4s..1.4s out 6.5s..7.5s\`
- \`move: (x1, y1) -> (x2, y2) over 0s..3s ease outCubic\`
- \`moveX: 0 -> 100 over 0s..2s ease outCubic\`
- \`moveY: 28 -> 0 over 0.4s..1.6s ease outCubic\`
- \`scale: 0.8 -> 1.1 over 0s..2s ease outBack\`
- \`spin: 0 -> 360 over 6s\`
- \`pulse: 0.92..1.08 every 2s\`
- \`bob: 14 every 3s\`
- \`orbit center r: 180 speed: 0.35 offset: 90\`
- \`typewriter: 0.5s..3.5s\`
- Property tween: \`r: 60 -> 200 over 0s..3s ease outCubic\`

## Post-Processing Effects
- \`effect vignette strength: 0.42\`
- \`effect grain amount: 0.03\`
- \`effect letterbox ratio: 2.35\`
- \`effect scanlines opacity: 0.14 gap: 4\`
- \`effect tint color: #f5a524 amount: 0.12\`
- \`effect border size: 24 color: #ffffff\`

## Complete Example
\`\`\`prism
video "Desert Dusk" 1280x720 8s 30fps loop
camera { zoom: 1.0 -> 1.08 ease inOutSine }
sky top: #130f26 mid: #4a235a bottom: #f39c6b sun: (50%, 66%) sunSize: 72 glow: 0.95
stars count: 70 height: 42% twinkle: 1.1 seed: 8
rays at (50%, 66%) count: 14 length: 580 color: #ffd166 @ 0.14 speed: 0.1
mountains layers: 3 base: 78% height: 190 color: #2b192e fog: #f39c6b seed: 12
particles dust count: 40 color: #fde68a @ 0.45 size: 2.5 speed: 12 seed: 5
text "DESERT DUSK" at (50%, 38%) size: 76 weight: 700 tracking: 10 color: #fff7ed {
  fade: in 0.4s..1.4s out 6.8s..7.8s
  moveY: 20 -> 0 over 0.4s..1.5s ease outCubic
}
effect vignette strength: 0.4
effect letterbox ratio: 2.35
\`\`\`
`;

export const README_MARKDOWN = `# Prism — Visual Programming Language for Images & Videos

Prism (\`.prism\`) is an ultra-clean, declarative programming language built to make creating **images** and **videos** effortless for both humans and AI models (DeepSeek, ChatGPT, Claude, Gemini).

## Why Prism?
Writing raw Canvas, SVG, or FFmpeg scripts is error-prone. Prism replaces hundreds of lines of boilerplate with clear, readable visual declarations:
- One-line procedural environments (\`sky\`, \`mountains\`, \`aurora\`, \`water\`, \`cityline\`, \`particles\`, \`rays\`)
- Effortless animations (\`fade\`, \`moveY\`, \`scale\`, \`pulse\`, \`orbit\`, \`typewriter\`, \`->\` tweens)
- Multi-scene videos with transitions (\`fade\`, \`slideLeft\`, \`slideRight\`, \`slideUp\`, \`zoom\`, \`wipe\`)
- First-class gradients, variables, reusable \`def\` components, loops, and data charts
- Safe, deterministic pure-AST runtime (zero \`eval()\`, frame-exact export)
- Built-in Studio IDE with live preview and export to **PNG**, **JPG**, **WebM Video**, and **Storyboard Sheets**

## Using Prism with DeepSeek / Any AI
1. Push this repository to GitHub.
2. Give your AI assistant the repository link along with \`docs/LLM_SPEC.md\`:
   > "Read \`docs/LLM_SPEC.md\` in my repo \`https://github.com/YOUR_USER/prism\`. Create an 8-second Prism (\`.prism\`) video of a glowing neon-free mountain sunrise with gentle camera zoom and animated title text. Return only valid \`.prism\` code."
3. Copy the returned \`.prism\` script and paste it into **Prism Studio**.
4. Preview live, tweak anything in seconds, and click **Export** to save your PNG, JPG, or WebM video.

## Running Locally
\`\`\`bash
npm install
npm run dev
\`\`\`

## Running Unit Tests & Validating \`.prism\` Files
\`\`\`bash
npx tsx --test src/prism/prism.test.ts
npx tsx bin/prism-check.ts path/to/your-script.prism
\`\`\`

## Repository Layout
- \`src/prism/\` — Lexer, parser, safe AST evaluator, Canvas renderer, syntax highlighter, and exporters
- \`docs/LLM_SPEC.md\` — Compact, token-efficient language specification engineered for LLMs
- \`bin/prism-check.ts\` — CLI validator for \`.prism\` scripts
`;

export function buildAiPrompt(options: {
  repoUrl: string;
  goal: string;
  mode: 'image' | 'video';
  resolution: string;
  durationSec: number;
  styleNotes: string;
  includeInlineSpec: boolean;
}): string {
  const cleanUrl = options.repoUrl.trim() || 'https://github.com/YOUR_USERNAME/prism';
  const goalText = options.goal.trim() || 'A cinematic mountain sunrise with drifting clouds, glowing lake reflections, and an animated title reveal';
  const headerSpec =
    options.mode === 'video'
      ? `video "Title" ${options.resolution} ${options.durationSec}s 30fps loop`
      : `image "Title" ${options.resolution}`;

  const intro = options.includeInlineSpec
    ? `You are writing code in the Prism visual programming language (.prism) defined below.\n`
    : `Read the Prism language specification at ${cleanUrl}/blob/main/docs/LLM_SPEC.md before writing code.\n`;

  const lines = [
    intro.trim(),
    '',
    `Task: Create a stunning Prism ${options.mode} for:`,
    `"${goalText}"`,
    '',
    `Requirements:`,
    `- Start the script with a header like: ${headerSpec}`,
    `- Use rich layering, balanced composition, clean typography, and tasteful colors.`,
    options.styleNotes.trim() ? `- Style direction: ${options.styleNotes.trim()}` : '',
    options.mode === 'video'
      ? `- Use smooth motion (camera zoom/pan, fade in/out, easing curves, or multi-scene transitions).`
      : `- Focus on sharp geometric/editorial composition and visual depth.`,
    `- Output ONLY valid .prism code inside a single \`\`\`prism code block. Do not use JavaScript or HTML.`,
  ].filter(Boolean);

  if (options.includeInlineSpec) {
    lines.push('', '---', '', LLM_SPEC_MARKDOWN.trim());
  }

  return lines.join('\n');
}
