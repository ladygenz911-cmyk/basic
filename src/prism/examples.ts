import type { PrismExample } from './types';

export const PRISM_EXAMPLES: PrismExample[] = [
  {
    id: 'azure-vs-crimson',
    title: 'Azure vs Crimson',
    subtitle: 'Four-scene anime duel with articulated fighters, slashes, beam clash, lightning, and domain expansion.',
    mode: 'video',
    width: 1280,
    height: 720,
    duration: 10,
    fps: 30,
    tags: ['Anime', 'Fight', 'VFX'],
    thumbnailTime: 6.1,
    code: `video "Azure vs Crimson" 1280x720 10s 30fps loop

let cyan = #38bdf8
let violet = #a855f7
let crimson = #ef4444
let gold = #fde047

scene "Standoff" 0s..2.2s transition fade 0.35s {
  camera { zoom: 1.0 -> 1.12 ease inOutSine }
  domain void color: #050814 accent: cyan speed: 0.9
  speedlines at center count: 48 inner: 290 color: #ffffff @ 0.14 speed: 12
  lightning from: (0%, 20%) to: (48%, 54%) color: cyan width: 3 jitter: 28 branches: 2 seed: 3
  lightning from: (100%, 22%) to: (52%, 54%) color: crimson width: 3 jitter: 28 branches: 2 seed: 9
  particles embers count: 42 color: crimson @ 0.7 speed: 52 size: 3.5 seed: 4

  fighter "Azure" at (26%, 62%) pose: levitate facing: right color: #0f172a accent: cyan hair: #f8fafc eyes: #7dd3fc scarf: true aura: 1.2 scale: 1.18
  fighter "Crimson" at (74%, 62%) pose: domain facing: left color: #1a090d accent: crimson hair: #f87171 eyes: #fde047 aura: 1.2 scale: 1.18

  text "LIMITLESS  VS  SHRINE" at (50%, 24%) size: 22 weight: 700 tracking: 8 color: #f8fafc @ 0.9 {
    fade: in 0.2s..0.8s
  }
}

scene "Cleave & Dash" 2.2s..4.8s transition zoom 0.25s {
  camera { zoom: 1.08 dutch: -4 shakeAt: 0.9s punch: 0.16 duration: 0.45s }
  domain shrine color: #24070b accent: crimson speed: 1.4
  speedlines at center count: 80 inner: 150 color: #ffffff @ 0.32 speed: 22 style: horizontal

  fighter "Azure" at (18%, 62%) -> (44%, 60%) over 0s..0.9s ease outExpo pose: dash facing: right color: #0f172a accent: cyan hair: #f8fafc trail: 4 aura: 1.4 scale: 1.22
  fighter "Crimson" at (76%, 60%) -> (58%, 60%) over 0s..0.9s ease outExpo pose: slash facing: left color: #1a090d accent: crimson hair: #f87171 blade: true trail: 3 aura: 1.3 scale: 1.22

  slash at (52%, 52%) angle: -24 length: 780 width: 24 color: crimson progress: clamp((t - 0.5) / 0.8, 0, 1)
  slash at (50%, 56%) angle: 32 length: 640 width: 16 color: cyan progress: clamp((t - 0.9) / 0.7, 0, 1)
  debris at (52%, 58%) count: 32 spread: 420 color: #1e293b accent: crimson progress: clamp((t - 0.8) / 1.5, 0, 1) gravity: 240 seed: 8
  shockwave at (52%, 54%) r: 440 width: 16 color: crimson count: 3 progress: clamp((t - 0.85) / 0.9, 0, 1)
  callout "CLEAVE!" at (50%, 31%) size: 68 color: gold stroke: #090b10 angle: -6 shake: 4

  effect impactFlash at: 0.9s duration: 0.14s color: #ffffff
  effect chromatic amount: 10
}

scene "Hollow Clash" 4.8s..7.8s transition fade 0.2s {
  camera { zoom: 1.06 -> 1.18 ease inOutSine dutch: 2 shake: 6 shakeAt: 0.8s punch: 0.2 duration: 0.6s }
  domain void color: #070514 accent: violet speed: 1.6
  speedlines at center count: 88 inner: 190 color: #e2e8f0 @ 0.28 speed: 26

  fighter "Azure" at (17%, 63%) pose: beam facing: right color: #0f172a accent: cyan hair: #f8fafc scarf: true aura: 1.4 scale: 1.16
  fighter "Crimson" at (83%, 63%) pose: clash facing: left color: #1a090d accent: crimson hair: #f87171 aura: 1.4 scale: 1.16

  beam from: (24%, 56%) to: (50%, 54%) width: 46 color: cyan core: #ffffff flare: 1.0
  beam from: (76%, 56%) to: (50%, 54%) width: 46 color: crimson core: #fef08a flare: 1.0
  energyOrb at (50%, 54%) r: 68 color: violet core: #ffffff glow: 1.6 tendrils: 8
  crack at (50%, 54%) r: 340 branches: 12 color: #f8fafc @ 0.85 width: 2.8 seed: 11
  lightning from: (50%, 54%) to: (18%, 22%) color: cyan width: 4 jitter: 36 branches: 3 seed: 5
  lightning from: (50%, 54%) to: (82%, 18%) color: crimson width: 4 jitter: 36 branches: 3 seed: 14
  shockwave at (50%, 54%) r: 520 width: 16 color: violet count: 3 progress: fract(t * 0.85)
  lensFlare at (50%, 54%) color: violet size: 220

  effect bloom strength: 0.45 color: violet
  effect chromatic amount: 12
  effect invert at: 0.75s duration: 0.08s
  effect impactFlash at: 0.85s duration: 0.14s color: #ffffff
}

scene "Domain Expand" 7.8s..10s transition zoom 0.3s {
  camera { zoom: 1.0 -> 1.08 ease outCubic }
  domain eclipse color: #050814 accent: cyan radius: 520 speed: 1.2
  particles embers count: 60 color: cyan @ 0.8 speed: 60 size: 3.4 seed: 22
  crack at (50%, 50%) r: 420 branches: 10 color: cyan @ 0.65 width: 2.2 seed: 19
  fighter "Azure" at (50%, 62%) pose: domain facing: right color: #0b1120 accent: cyan hair: #f8fafc scarf: true aura: 1.3 scale: 1.32
  explosion at (50%, 50%) r: 340 color: violet core: cyan progress: clamp(t / 1.1, 0, 1) seed: 13
  callout "INFINITE VOID" at (50%, 30%) size: 64 color: #f8fafc stroke: #050814 angle: -3 shake: 2
}

effect vignette strength: 0.4
effect letterbox ratio: 2.35`,
  },
  {
    id: 'eclipse-shrine',
    title: 'Eclipse Shrine',
    subtitle: 'High-impact anime keyframe poster with crimson eclipse, torii domain, cracks, and glowing warrior.',
    mode: 'image',
    width: 1080,
    height: 1350,
    duration: 1,
    fps: 30,
    tags: ['Anime', 'Poster', 'Domain'],
    thumbnailTime: 0,
    code: `image "Eclipse Shrine" 1080x1350

domain shrine color: #1b060a accent: #ef4444 radius: 740 x: 50% y: 48%
crack at (50%, 40%) r: 420 branches: 12 color: #fecaca @ 0.55 width: 2.4 seed: 7
lightning from: (12%, 18%) to: (50%, 44%) color: #ef4444 width: 4 jitter: 36 branches: 3 seed: 4
lightning from: (88%, 22%) to: (50%, 44%) color: #f97316 width: 3.5 jitter: 34 branches: 2 seed: 12

slash at (50%, 52%) angle: -32 length: 920 width: 26 color: #ef4444 core: #fff7ed progress: 0.62
particles embers count: 75 color: #fb923c @ 0.85 size: 4 speed: 0 seed: 9

fighter "Shrine" at (50%, 66%) pose: domain facing: right color: #090507 accent: #ef4444 hair: #f8fafc eyes: #fde047 scarf: true blade: true aura: 1.4 scale: 1.85

lensFlare at (50%, 42%) color: #ef4444 size: 240
callout "DOMAIN" at (50%, 16%) size: 112 color: #fef08a stroke: #0a0406 angle: -3 shake: 0
text "CRIMSON SANCTUARY  ·  PRISM V2" at (50%, 91%) size: 22 weight: 600 tracking: 6 color: #fecaca @ 0.88 font: mono

effect vignette strength: 0.48
effect grain amount: 0.032`,
  },
  {
    id: 'hollow-reactor',
    title: 'Hollow Reactor',
    subtitle: 'High-energy sci-fi VFX loop with plasma orb, crackling lightning arcs, shockwaves, and anamorphic flare.',
    mode: 'video',
    width: 1280,
    height: 720,
    duration: 6,
    fps: 30,
    tags: ['VFX', 'Sci-Fi', 'Loop'],
    thumbnailTime: 1.8,
    code: `video "Hollow Reactor" 1280x720 6s 30fps loop

domain void color: #060814 accent: #38bdf8 speed: 1.1
grid size: 70 color: #38bdf8 @ 0.08
speedlines at center count: 52 inner: 210 color: #38bdf8 @ 0.16 speed: 16

repeat 6 as i {
  let ang = i * 60 + t * 38
  let tx = cx + cos(rad(ang)) * 310
  let ty = cy + sin(rad(ang)) * 220
  lightning from: (cx, cy) to: (tx, ty) color: hsl(195 + i * 18, 90%, 64%) width: 3.2 jitter: 28 branches: 2 seed: i * 13 + 3
}

ring at center r: 220 color: #38bdf8 @ 0.45 strokeWidth: 3 dash: [18, 12] spin: 0 -> 360 over 6s
ring at center r: 170 color: #a855f7 @ 0.55 strokeWidth: 2.5 dash: [8, 8] spin: 360 -> 0 over 6s
energyOrb at center r: 84 color: #a855f7 core: #e0f2fe glow: 1.5 tendrils: 8
shockwave at center r: 460 width: 12 color: #38bdf8 count: 3 progress: fract(t * 0.55)
lensFlare at center color: #38bdf8 size: 230

effect bloom strength: 0.42 color: #7c3aed
effect vignette strength: 0.45`,
  },
  {
    id: 'alpine-dawn',
    title: 'Alpine Dawn',
    subtitle: 'Atmospheric sunrise landscape with aurora, mountains, lake reflections, and god rays.',
    mode: 'video',
    width: 1280,
    height: 720,
    duration: 8,
    fps: 30,
    tags: ['Landscape', 'Atmosphere', 'Loop'],
    thumbnailTime: 3.4,
    code: `video "Alpine Dawn" 1280x720 8s 30fps loop

let horizon = #f48c5f
let gold = #ffd166

camera {
  zoom: 1.0 -> 1.09 ease inOutSine
  panY: 8 -> -8 ease inOutSine
}

sky top: #091124 mid: #1f335c bottom: horizon sun: (50%, 62%) sunSize: 66 glow: 0.9
stars count: 95 height: 48% twinkle: 1.3 seed: 42
aurora color: #4ade80 color2: #60a5fa y: 24% height: 150 layers: 3 speed: 0.7
clouds count: 6 y: 34% speed: 12 color: #fde68a @ 0.22 seed: 19
rays at (50%, 62%) count: 16 length: 620 color: gold @ 0.14 speed: 0.12 spread: 0.06
mountains layers: 3 base: 70% height: 215 color: #16223b fog: horizon snow: true seed: 7
water y: 74% color: #0c172e shimmer: gold speed: 1.2
pineRow y: 74% count: 32 height: 70 color: #090e1a seed: 11
particles mist count: 32 color: #ffffff @ 0.14 speed: 16 size: 78 seed: 25
particles fireflies count: 24 color: gold @ 0.75 size: 3.2 speed: 14 seed: 88

text "ALPINE DAWN" at (50%, 37%) size: 78 weight: 700 tracking: 10 color: #fffaf0 shadow: 26 shadowColor: #091124 {
  fade: in 0.4s..1.4s out 6.7s..7.7s
  moveY: 22 -> 0 over 0.4s..1.6s ease outCubic
}

text "BUILT IN PRISM" at (50%, 46%) size: 18 weight: 500 tracking: 6 color: #fde68a @ 0.92 {
  fade: in 1.0s..2.0s out 6.5s..7.4s
}

effect vignette strength: 0.42
effect letterbox ratio: 2.35
effect grain amount: 0.025`,
  },
  {
    id: 'product-teaser',
    title: 'Launch Teaser',
    subtitle: 'Three-scene teaser video featuring crossfade, slide, and zoom transitions.',
    mode: 'video',
    width: 1280,
    height: 720,
    duration: 9,
    fps: 30,
    tags: ['Multi-Scene', 'Motion', 'Title'],
    thumbnailTime: 4.5,
    code: `video "Launch Teaser" 1280x720 9s 30fps loop

let accent = #f5a524
let ink = #0e1015
let snow = #f8fafc

scene "Opening" 0s..3s transition fade 0.5s {
  background linear(top -> bottom, #0e1015, #181e2c)
  dots size: 44 r: 1.5 color: #ffffff @ 0.12
  ring at center r: 140 -> 240 over 0s..3s ease outCubic strokeWidth: 2 color: accent @ 0.55
  ring at center r: 90 -> 175 over 0s..3s ease outCubic strokeWidth: 1.5 color: #ffffff @ 0.25

  text "DESIGN" at (50%, 44%) size: 92 weight: 700 tracking: 12 color: snow {
    fade: in 0.2s..0.9s
    moveY: 36 -> 0 over 0.2s..1.1s ease outExpo
  }
  text "IN PLAIN CODE" at (50%, 56%) size: 24 weight: 500 tracking: 6 color: accent {
    fade: in 0.7s..1.4s
  }
}

scene "Showcase" 3s..6s transition slideLeft 0.55s {
  background linear(135deg, #10141f, #1e2433)
  grid size: 64 color: #ffffff @ 0.06
  rays at (50%, 50%) count: 18 length: 580 color: accent @ 0.12 speed: 0.22

  repeat 8 as i {
    let ang = i * 45 + t * 28
    let rx = cx + cos(rad(ang)) * 210
    let ry = cy + sin(rad(ang)) * 130
    rounded at (rx, ry) w: 54 h: 54 radius: 14 fill: hsl(34 + i * 6, 86%, 58%) @ 0.88 rotate: ang
  }

  circle at center r: 86 fill: ink stroke: accent strokeWidth: 3 pulse: 0.94..1.06 every 1.6s
  text "PRISM" at center size: 34 weight: 700 tracking: 5 color: snow
}

scene "Outro" 6s..9s transition zoom 0.6s {
  background radial(#1e2433, #0b0d13)
  particles embers count: 45 color: accent @ 0.75 speed: 46 size: 3.4 seed: 12

  text "MAKE IT MOVE." at (50%, 46%) size: 78 weight: 700 tracking: 4 color: snow {
    fade: in 0.2s..0.9s
    scale: 0.9 -> 1.0 over 0.2s..1.2s ease outBack
  }
  badge at (50%, 60%) text: "IMAGES  ·  VIDEO  ·  CODE" size: 16 fill: accent @ 0.18 stroke: accent @ 0.65 color: #fde68a {
    fade: in 0.7s..1.4s
  }
}

effect vignette strength: 0.38`,
  },
  {
    id: 'kinetic-poster',
    title: 'Solaris Poster',
    subtitle: 'Editorial vertical poster built with geometric arcs, grids, and clean typography.',
    mode: 'image',
    width: 1080,
    height: 1350,
    duration: 1,
    fps: 30,
    tags: ['Poster', 'Typography', 'Print'],
    thumbnailTime: 0,
    code: `image "Solaris Poster" 1080x1350

let bg = #0f1219
let warm = #f59e0b
let cream = #f5f0e6
let rust = #d95d39

background linear(top -> bottom, #141824, #0d1016)
dots size: 36 r: 1.5 color: cream @ 0.08

# Poster frame lines
rect at (50%, 50%) w: 940 h: 1210 fill: none stroke: cream @ 0.18 strokeWidth: 2
line x1: 70 y1: 185 x2: 1010 y2: 185 color: cream @ 0.16 width: 1.5
line x1: 70 y1: 1135 x2: 1010 y2: 1135 color: cream @ 0.16 width: 1.5

# Top editorial header
text "ISSUE 01  ·  VISUAL COMPUTING" at (50%, 126) size: 22 weight: 500 tracking: 6 color: cream @ 0.72

# Centerpiece solar composition
circle at (50%, 595) r: 305 fill: radial(warm @ 0.35, transparent)
circle at (50%, 595) r: 210 fill: linear(top -> bottom, #ffd166, rust)

repeat 5 as i {
  ring at (50%, 595) r: 245 + i * 34 color: cream @ (0.28 - i * 0.045) strokeWidth: 1.6
}

arc at (50%, 595) r: 265 start: 220 end: 40 color: warm strokeWidth: 5
arc at (50%, 595) r: 332 start: 35 end: 185 color: cream @ 0.75 strokeWidth: 3

# Horizon cut-line overlay
rect at (50%, 735) w: 620 h: 165 fill: #0f131b @ 0.96
repeat 6 as i {
  let ly = 678 + i * 24
  let lw = 420 - i * 48
  line x1: 540 - lw / 2 y1: ly x2: 540 + lw / 2 y2: ly color: warm @ (0.85 - i * 0.12) width: 4
}

# Main title
text "SOLARIS" at (50%, 965) size: 128 weight: 700 tracking: 14 color: cream
text "LIGHT, GEOMETRY & DETERMINISTIC MOTION" at (50%, 1048) size: 22 weight: 500 tracking: 4 color: warm

# Footer colophon
text "1080 × 1350  ·  PRISM LANGUAGE SPECIFICATION" at (50%, 1196) size: 18 weight: 400 tracking: 4 color: cream @ 0.58 font: mono

effect grain amount: 0.032
effect vignette strength: 0.32`,
  },
  {
    id: 'midnight-city-rain',
    title: 'Midnight Rain',
    subtitle: 'Moody skyline silhouette with flickering windows, moonlit clouds, and falling rain.',
    mode: 'video',
    width: 1280,
    height: 720,
    duration: 10,
    fps: 30,
    tags: ['City', 'Rain', 'Cinematic'],
    thumbnailTime: 4.0,
    code: `video "Midnight Rain" 1280x720 10s 30fps loop

camera {
  panX: -14 -> 14 ease inOutSine
  zoom: 1.02 -> 1.07 ease inOutSine
}

sky top: #060913 mid: #111b33 bottom: #263554
stars count: 80 height: 40% twinkle: 1.2 seed: 77
moon at (78%, 22%) r: 46 color: #e2e8f0 glow: 0.85 phase: 0.38 skyColor: #0d1528
clouds count: 7 y: 24% speed: 16 color: #94a3b8 @ 0.2 seed: 31

# Soft city horizon glow
circle at (45%, 78%) r: 420 fill: radial(#f59e0b @ 0.22, transparent)

cityline y: 78% count: 24 height: 320 color: #0b101d windowColor: #fcd34d seed: 23
water y: 78% color: #070b14 shimmer: #fbbf24 speed: 1.8

# Diagonal street rain
particles rain count: 150 color: #bae6fd @ 0.55 speed: 520 seed: 9
particles bokeh count: 18 color: #fbbf24 @ 0.16 speed: 10 size: 32 seed: 51

text "AFTER MIDNIGHT" at (50%, 28%) size: 54 weight: 700 tracking: 10 color: #f1f5f9 shadow: 24 shadowColor: #060913 {
  fade: in 0.5s..1.6s out 8.5s..9.6s
}

effect vignette strength: 0.52
effect letterbox ratio: 2.25
effect grain amount: 0.03`,
  },
  {
    id: 'lantern-river',
    title: 'Lantern River',
    subtitle: 'Tranquil twilight scene with floating golden lanterns generated by a single loop.',
    mode: 'image',
    width: 1280,
    height: 720,
    duration: 1,
    fps: 30,
    tags: ['Illustration', 'Loop', 'Warm'],
    thumbnailTime: 0,
    code: `image "Lantern River" 1280x720

let gold = #ffd166
let amber = #f59e0b

sky top: #0b1026 mid: #261c45 bottom: #c2644f
stars count: 110 height: 55% seed: 5
moon at (22%, 22%) r: 38 color: #fff7ed glow: 0.75
mountains layers: 2 base: 68% height: 150 color: #1b1533 fog: #c2644f seed: 14
water y: 69% color: #120e24 shimmer: gold speed: 0.4

# Procedural sky lanterns with deterministic scatter
repeat 26 as i {
  let lx = 60 + rand(i * 11.3) * 1160
  let ly = 90 + rand(i * 23.7) * 380
  let sz = 10 + rand(i * 7.1) * 18
  lantern at (lx, ly) size: sz color: amber
}

# Soft glowing embers near the water
particles embers count: 40 color: gold @ 0.6 size: 3.5 speed: 0 seed: 3

# Foreground hero lantern
lantern at (52%, 44%) size: 42 color: amber
lantern at (36%, 56%) size: 28 color: #fb923c

effect vignette strength: 0.44
effect grain amount: 0.025`,
  },
  {
    id: 'solar-orbit',
    title: 'Solar System',
    subtitle: 'Animated celestial diagram with orbiting planets, rings, and a live day counter.',
    mode: 'video',
    width: 1280,
    height: 720,
    duration: 12,
    fps: 30,
    tags: ['Science', 'Math', 'Animation'],
    thumbnailTime: 3.0,
    code: `video "Solar System" 1280x720 12s 30fps loop

background radial(#131a2e, #07090f)
stars count: 160 height: 100% twinkle: 1.0 seed: 9

# Orbit tracks
repeat 5 as i {
  let r = 110 + i * 56
  ring at center r: r color: #ffffff @ 0.14 strokeWidth: 1.2 dash: [4, 6]
}

# Sun
sun at center r: 44 color: #fbbf24 glow: 1.0

# Orbiting planets
circle orbit center r: 110 speed: 0.42 offset: 20 r: 9 fill: #cbd5e1
circle orbit center r: 166 speed: 0.28 offset: 140 r: 13 fill: #f59e0b
circle orbit center r: 222 speed: 0.21 offset: 240 r: 16 fill: #38bdf8 shadow: 14 shadowColor: #38bdf8
circle orbit center r: 278 speed: 0.14 offset: 60 r: 12 fill: #ef4444
group orbit center r: 334 speed: 0.09 offset: 310 {
  ring at (0, 0) r: 26 color: #fde68a @ 0.6 strokeWidth: 4
  circle at (0, 0) r: 17 fill: #eab308
}

# Editorial labels
let day = floor(t * 30.4)
text "ORBITAL MECHANICS" at (170, 56) size: 18 weight: 600 tracking: 3 color: #f8fafc align: left
text "DAY {day}" at (1190, 56) size: 18 weight: 500 tracking: 2 color: #fbbf24 align: right font: mono

effect vignette strength: 0.36`,
  },
  {
    id: 'data-symphony',
    title: 'Quarterly Pulse',
    subtitle: 'Animated bar chart, trend curve, and KPI ring with staggered easing.',
    mode: 'video',
    width: 1280,
    height: 720,
    duration: 6,
    fps: 30,
    tags: ['Data', 'Chart', 'Business'],
    thumbnailTime: 3.5,
    code: `video "Quarterly Pulse" 1280x720 6s 30fps loop

background linear(top -> bottom, #0f131b, #141926)
grid size: 80 color: #ffffff @ 0.035

# Header
text "Annual Output Growth" at (110, 86) size: 42 weight: 700 color: #f8fafc align: left
text "Units shipped by quarter  ·  FY 2026" at (110, 128) size: 18 weight: 400 color: #94a3b8 align: left

# Animated growth value
let p = clamp(t / 2.6, 0, 1)
let pct = floor(lerp(0, 86, ease("outCubic", p)))

# Ring KPI on the right
ringChart at (1040, 385) r: 112 value: pct strokeWidth: 20 color: #f5a524 track: #ffffff @ 0.1
text "{pct}%" at (1040, 382) size: 54 weight: 700 color: #f8fafc font: mono
text "TARGET MET" at (1040, 428) size: 14 weight: 600 tracking: 3 color: #94a3b8

# Bar chart on the left
barChart at (485, 425) w: 680 h: 360 values: [38, 54, 49, 76, 84, 96] labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"] color: linear(top -> bottom, #ffd166, #d97706) progress: p

# Subtle bottom divider
line x1: 110 y1: 662 x2: 1170 y2: 662 color: #ffffff @ 0.12 width: 1
text "Generated deterministically with Prism" at (110, 684) size: 14 color: #64748b align: left font: mono`,
  },
  {
    id: 'harmonic-waves',
    title: 'Harmonic Field',
    subtitle: 'Flowing multi-layered sine ribbons and luminous bokeh orbs.',
    mode: 'video',
    width: 1280,
    height: 720,
    duration: 8,
    fps: 30,
    tags: ['Abstract', 'Audio', 'Loop'],
    thumbnailTime: 2.2,
    code: `video "Harmonic Field" 1280x720 8s 30fps loop

background radial(#1b2238, #0b0e17)
particles bokeh count: 22 color: #f5a524 @ 0.12 speed: 12 size: 48 seed: 44

repeat 9 as i {
  let offset = i * 0.48
  let hue = 28 + i * 16
  wave y: 50% + (i - 4) * 18 amp: 58 + i * 5 freq: 1.8 + i * 0.18 speed: 1.1 phase: offset color: hsl(hue, 88%, 62%) @ 0.62 width: 2.8
}

circle at center r: 62 fill: radial(#fef3c7 @ 0.45, transparent) pulse: 0.9..1.18 every 2.0s
ring at center r: 165 color: #ffffff @ 0.12 strokeWidth: 1.4
text "RESONANCE" at (50%, 84%) size: 22 weight: 600 tracking: 10 color: #f1f5f9 @ 0.85

effect vignette strength: 0.42
effect grain amount: 0.028`,
  },
];
