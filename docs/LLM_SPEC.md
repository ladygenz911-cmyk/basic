# Prism v2 Language Spec (Compact LLM Reference)

Prism (`.prism`) is a high-leverage declarative language for generating **images**, **cinematic videos**, and **anime fight animations** (Gojo vs Sukuna style) in very few lines — built specifically so low-output-token AI models stay fast and accurate.

## IMPORTANT: How to Respond to the User
- **NEVER tell the user to run `git clone`, `npm install`, or `npm run dev`.**
- Check what the user wants:
  - **If the user wants to SEE the image/animation immediately inside this chat** (no external app): return a **single self-contained ```` ```html ```` file** (using HTML5 Canvas `requestAnimationFrame` + a "Save PNG" / "Play/Pause" bar) OR a **single ```` ```svg ````** for still images — so the user can preview/open it directly with **one click**.
  - **If the user asks for `.prism` code for Prism Studio**: return **only** valid `.prism` code inside one ```` ```prism ```` code block (always start with `image` or `video` header and use `key: value` colons).

## Strict Prism Syntax Rules
1. Return **only** valid `.prism` code inside one ```` ```prism ```` code block.
2. Start with a header: `image "Title" 1080x1350` OR `video "Title" 1280x720 10s 30fps loop`.
3. Never use JS syntax (`import`, `function`, `const`, `var`, `let x;`). Use `let x = expr`.
4. Always use colons for properties (`count: 140`, `opacity: 0.7`, `height: 70%`). Units: `50%`, `120`, `2.5s`, `45deg`, `center`. Comments: `#` or `//`.
5. Colors: `#38bdf8`, alpha `cyan @ 0.4`, `rgb()`, `rgba()`, `hsl(h,s,l)`, named (`obsidian, ivory, cream, gold, amber, sunset, coral, rose, crimson, sky, blue, indigo, violet, teal, emerald, mint, midnight, slate, silver, white, black, transparent`).
6. Gradients: `linear(top -> bottom, #050814, #1e293b)`, `linear(135deg, c1, c2)`, `radial(c1, c2, transparent)`, `conic(0deg, c1, c2)`.

## Time, Vars & Math
- Vars: `t` (scene-local sec — use this for `at:` / `shakeAt:` inside scenes!), `gt` (global sec), `p`/`progress` (0..1), `frame`, `w`, `h`, `cx`, `cy`, `fps`, `duration`, `pi`, `tau`.
- Math: `sin, cos, tan, abs, sqrt, pow, floor, ceil, round, min, max, clamp(x,a,b), lerp(a,b,t), map(v,i0,i1,o0,o1), smoothstep, fract, mod, deg, rad, rand(s), noise(x,y,s), fbm(x,y,o,s)`.
- Easing: `ease("outCubic", p)` — `linear, smooth, inQuad, outQuad, inOutQuad, inCubic, outCubic, inOutCubic, inSine, outSine, inOutSine, inExpo, outExpo, inOutExpo, inBack, outBack, outElastic, outBounce, spring`.
- Color fns: `hsl(h,s,l,a?)`, `alpha(c,a)`, `mix(c1,c2,t)`. Interpolation: `"FRAME {frame}"`.

## Structure & Camera
```prism
scene "Clash" 0s..3s transition zoom 0.25s {
  camera { zoom: 1.05 -> 1.16 dutch: -3 shake: 5 shakeAt: 0.9s punch: 0.18 duration: 0.45s }
  # layers...
}
def Unit(x, y, c) { circle at (x, y) r: 20 fill: c }
repeat 6 as i { ... }
for x in 0..10 step 2 { ... }
if t > 1 { ... } else { ... }
group x: 0 y: 0 opacity: 1 { ... }
```
Transitions: `fade, slideLeft, slideRight, slideUp, zoom, wipe, none`.

## Anime & Action VFX Primitives (1 Line Each)
- `fighter "Azure" at (26%, 62%) pose: beam facing: right color: #0f172a accent: #38bdf8 hair: #f8fafc eyes: #7dd3fc scarf: true blade: false trail: 4 aura: 1.3 scale: 1.18`
  - Poses: `idle, stance, dash, rush, punch, kick, charge, beam, clash, slash, levitate, domain, guard, impact, jump`
- `domain <void|shrine|eclipse> color: #050814 accent: #38bdf8 radius: 520 speed: 1.2`
- `beam from: (24%, 56%) to: (50%, 54%) width: 46 color: #38bdf8 core: #ffffff flare: 1.0`
- `energyOrb at (50%, 54%) r: 68 color: #a855f7 core: #ffffff glow: 1.6 tendrils: 8` (alias: `orb`)
- `lightning from: (0%, 20%) to: (50%, 54%) color: #38bdf8 width: 4 jitter: 32 branches: 3 seed: 5`
- `slash at (52%, 52%) angle: -24 length: 780 width: 24 color: #ef4444 core: #fff progress: clamp((t-0.5)/0.8,0,1)`
- `shockwave at (50%, 54%) r: 480 width: 16 color: #a855f7 count: 3 progress: fract(t * 0.85)`
- `explosion at (50%, 50%) r: 300 color: #f97316 core: #fef08a progress: clamp(t / 1.1, 0, 1) seed: 13`
- `debris at (52%, 58%) count: 32 spread: 420 color: #1e293b accent: #ef4444 progress: p gravity: 240 seed: 8`
- `crack at (50%, 54%) r: 340 branches: 12 color: #f8fafc @ 0.85 width: 2.8 seed: 11`
- `speedlines at center count: 80 inner: 180 color: #fff @ 0.28 speed: 22 style: radial` (or `horizontal`)
- `aura at (50%, 60%) r: 90 height: 220 color: #38bdf8 intensity: 1.2`
- `lensFlare at (50%, 54%) color: #a855f7 size: 220`
- `callout "CLEAVE!" at (50%, 31%) size: 68 color: #fde047 stroke: #090b10 angle: -6 shake: 4`

## General Shapes, Environments & Charts
- **Shapes**: `circle, ellipse, rect, rounded, square, ring, arc, polygon, star, line, wave, path, bezier, burst, crosshair, badge, text`
- **Environments**: `sky, stars, aurora, clouds, mountains, water, pineRow, cityline, particles <rain|snow|embers|sparks|bokeh|mist|fireflies|dust|bubbles>, sun, moon, lantern, rays, grid, dots`
- **Charts**: `barChart, lineChart, ringChart`
- **Common props**: `at (x,y)`, `opacity`, `scale`, `rotate`, `shadow`, `shadowColor`, `blur`, `blend`

## Animation Directives
`fade: in 0.2s..0.8s out 3s..4s` | `move: (x1,y1) -> (x2,y2) over 0s..1s ease outExpo` | `moveX` | `moveY` | `scale: 0.8 -> 1.1` | `spin: 0 -> 360 over 6s` | `pulse: 0.92..1.08 every 2s` | `bob: 14 every 3s` | `orbit center r: 180 speed: 0.35` | `typewriter: 0.5s..2.5s` | any prop tween `r: 60 -> 200 over 0s..2s ease outCubic`.

## Post-Processing Effects (scene-local `at:` inside scenes)
- `effect impactFlash at: 0.9s duration: 0.14s color: #ffffff`
- `effect invert at: 0.75s duration: 0.08s`
- `effect bloom strength: 0.45 color: #a855f7`
- `effect chromatic amount: 12`
- `effect vignette strength: 0.42` | `effect grain amount: 0.03` | `effect letterbox ratio: 2.35` | `effect scanlines opacity: 0.14 gap: 4` | `effect tint color: #f5a524 amount: 0.12` | `effect border size: 24 color: #fff`

## 18-Line Anime Clash Example (Gojo vs Sukuna Style)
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
callout "CLASH!" at (50%, 30%) size: 68 color: #fde047 stroke: #050814 angle: -5 shake: 4
effect chromatic amount: 12
effect invert at: 0.75s duration: 0.08s
effect impactFlash at: 0.85s duration: 0.14s color: #ffffff
effect letterbox ratio: 2.35
```
