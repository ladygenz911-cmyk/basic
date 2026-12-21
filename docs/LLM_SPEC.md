# Prism Language Specification (LLM Quick-Reference)

Prism (`.prism`) is a declarative, zero-boilerplate programming language for generating **images** and **videos** deterministically. Every script renders directly in Prism Studio (HTML5 Canvas) to PNG, JPG, Storyboard PNG, or WebM video.

## Rules for Generating Valid Prism Code

1. Output **only** valid `.prism` code inside a single ```` ```prism ```` code block.
2. Start with a header:
   - Image: `image "Title" 1080x1350`
   - Video: `video "Title" 1280x720 8s 30fps loop`
3. Never use `import`, `function`, `var`, `document`, `window`, or JavaScript syntax.
4. Comments start with `#` or `//`.
5. Units: percentages (`50%`), pixels (`120`), seconds (`2.5s`), milliseconds (`500ms`), degrees (`45deg`), `center`.
6. Colors: hex (`#f5a524`), alpha modifier (`gold @ 0.4`), `rgb(r,g,b)`, `rgba(r,g,b,a)`, `hsl(h,s,l)`, named colors (`obsidian, ivory, cream, gold, amber, sunset, coral, rose, crimson, sky, blue, indigo, violet, teal, emerald, mint, midnight, slate, silver, white, black, transparent`).
7. Gradients:
   - `linear(top -> bottom, #091124, #f48c5f)`
   - `linear(135deg, #0e1015, #1e293b)`
   - `radial(#fff3b0, #f59e0b, transparent)`
   - `conic(0deg, #f59e0b, #38bdf8, #f59e0b)`

## Built-in Variables

`t` (scene seconds), `gt` (global video seconds), `progress`/`p` (0..1), `frame`, `w`/`width`, `h`/`height`, `cx`, `cy`, `fps`, `duration`, `pi`, `tau`.

## Built-in Functions

- **Math**: `sin, cos, tan, asin, acos, atan, atan2, abs, sqrt, pow, floor, ceil, round, sign, hypot, min, max, clamp(x,a,b), lerp(a,b,t), map(v,i0,i1,o0,o1), smoothstep(e0,e1,x), fract, mod, deg, rad`
- **Procedural**: `rand(seed), noise(x, y, seed), fbm(x, y, octaves, seed)`
- **Easing**: `ease("outCubic", p)` — `linear, smooth, inQuad, outQuad, inOutQuad, inCubic, outCubic, inOutCubic, inQuart, outQuart, inOutQuart, inSine, outSine, inOutSine, inExpo, outExpo, inOutExpo, inBack, outBack, inOutBack, outElastic, outBounce, spring`
- **Color**: `hsl(h,s,l,a?), rgb(r,g,b), rgba(r,g,b,a), alpha(col,a), mix(c1,c2,t)`
- **Strings**: `fmt(n, digits), pad(n, len), len(arr)` and interpolation `"DAY {day}"`

## Structure & Control Flow

```prism
let accent = #f5a524
background linear(top -> bottom, #0e1015, #1a2234)

camera {
  zoom: 1.0 -> 1.08 ease inOutSine
  panX: -12 -> 12 ease inOutSine
}

def Badge(x, y, label) {
  badge at (x, y) text: label fill: accent @ 0.2 stroke: accent
}

scene "Intro" 0s..4s transition fade 0.5s {
  # layers...
}

repeat 12 as i { ... }
for x in 0..10 step 2 { ... }
if t > 2 { ... } else { ... }
group x: 0 y: 0 opacity: 1 { ... }
```

Transitions: `fade`, `slideLeft`, `slideRight`, `slideUp`, `zoom`, `wipe`, `none`.

## Layer Types

- **Shapes**: `circle`, `ellipse`, `rect`, `rounded`, `square`, `ring`, `arc`, `polygon`, `star`, `line`, `wave`, `path`, `bezier`, `burst`, `crosshair`, `badge`
- **Text**: `text "Hello" at (50%, 50%) size: 64 weight: 700 font: "Plus Jakarta Sans" align: center tracking: 4 color: #fff shadow: 20`
- **Environments**: `sky`, `stars`, `aurora`, `clouds`, `mountains`, `water`, `pineRow`, `cityline`, `particles <rain|snow|embers|sparks|bokeh|mist|fireflies|dust|bubbles>`, `sun`, `moon`, `lantern`, `rays`, `grid`, `dots`
- **Charts**: `barChart`, `lineChart`, `ringChart`
- **Common properties**: `at (x, y)`, `opacity`, `scale`, `rotate`, `shadow`, `shadowColor`, `blur`, `blend`

## Animations

- `fade: in 0.4s..1.4s out 6.5s..7.5s`
- `move: (x1, y1) -> (x2, y2) over 0s..3s ease outCubic`
- `moveX: 0 -> 100 over 0s..2s ease outCubic`
- `moveY: 28 -> 0 over 0.4s..1.6s ease outCubic`
- `scale: 0.8 -> 1.1 over 0s..2s ease outBack`
- `spin: 0 -> 360 over 6s`
- `pulse: 0.92..1.08 every 2s`
- `bob: 14 every 3s`
- `orbit center r: 180 speed: 0.35 offset: 90`
- `typewriter: 0.5s..3.5s`
- Inline property tween: `r: 60 -> 200 over 0s..3s ease outCubic`

## Post Effects

- `effect vignette strength: 0.42`
- `effect grain amount: 0.03`
- `effect letterbox ratio: 2.35`
- `effect scanlines opacity: 0.14 gap: 4`
- `effect tint color: #f5a524 amount: 0.12`
- `effect border size: 24 color: #ffffff`
