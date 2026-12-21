import type { PrismExample } from './types';

export const PRISM_EXAMPLES: PrismExample[] = [
  {
    id: 'golden-hour-portrait',
    title: 'Golden Hour Portrait',
    subtitle: 'Real photorealistic portrait composited inside Prism with golden-hour color grading, 35mm highlight halation, delicate grain, and clean typography.',
    mode: 'image',
    width: 1280,
    height: 720,
    duration: 1,
    fps: 30,
    tags: ['Photo', 'Portrait', 'Grading'],
    thumbnailTime: 0,
    code: `image "Golden Hour Portrait" 1280x720

portrait "Smiling Boy" {
  src: "/assets/aistudio/image_d1242a68.png"
  subject: "joyful young boy in a colorful plaid button-up shirt smiling naturally at the camera"
  setting: "sunlit tropical backyard with palm trees and soft golden bokeh"
  lighting: "golden hour natural sunlight, warm rim glow along hair and shoulders"
  camera: "85mm portrait lens, f/1.8 shallow depth of field, candid editorial photography"
  fit: cover
  focus: (48%, 34%)
  exposure: 1.03
  contrast: 1.06
  saturation: 1.08
  warmth: 0.14
}

rect at (50%, 87%) w: 1280 h: 250 fill: linear(top -> bottom, transparent, #090603 @ 0.82)
caption "GOLDEN HOUR" at (50%, 82.5%) size: 46 color: #fff8ed accent: #f59e0b stroke: #120a04 tracking: 6
text "85MM F/1.8  ·  35MM FILM GRADE" at (50%, 91%) size: 17 weight: 600 tracking: 4 color: #fde68a font: mono

effect grade preset: "golden" strength: 0.52
effect halation strength: 0.24 color: #ff8c42
effect vignette strength: 0.24
effect grain amount: 0.012`,
  },
  {
    id: 'summer-memory-reel',
    title: 'Summer Memory — Cinema Reel',
    subtitle: 'Multi-scene photorealistic video edit with smooth Ken Burns camera push-in, pan motion, zoom transition, warm-to-cinema color grades, and letterbox captions.',
    mode: 'video',
    width: 1280,
    height: 720,
    duration: 6,
    fps: 30,
    tags: ['Video', 'Cinema', 'Photo'],
    thumbnailTime: 1.4,
    code: `video "Summer Memory — Cinema Reel" 1280x720 6s 30fps 108bpm loop

scene "Opening Light" 0s..3s transition fade 0.35s {
  shot "Garden Smile" {
    src: "/assets/aistudio/image_d1242a68.png"
    subject: "smiling boy outdoors under palm trees"
    lighting: "soft late-afternoon golden sun"
    camera: "50mm prime, natural handheld drift"
    motion: "pushIn"
    focus: (48%, 34%)
    fit: cover
    warmth: 0.18
  }
  rect at (50%, 86%) w: 1280 h: 200 fill: linear(top -> bottom, transparent, #080604 @ 0.66)
  caption "SUMMER MEMORIES" at (50%, 79%) size: 44 color: #fff7ed accent: #f59e0b stroke: #120a04 tracking: 5 at: 0.2s end: 2.8s
  effect grade preset: "golden" strength: 0.55
  effect halation strength: 0.22 color: #ff7e3d
}

scene "Close Frame" 3s..6s transition zoom 0.45s {
  shot "Portrait Close" {
    src: "/assets/aistudio/image_d1242a68.png"
    subject: "tight candid portrait with sunlit hair rim"
    camera: "85mm telephoto, shallow bokeh"
    motion: "kenBurns"
    zoom: 1.18 -> 1.3 ease inOutSine
    focus: (46%, 30%)
    fit: cover
    contrast: 1.08
  }
  rect at (50%, 84%) w: 1280 h: 190 fill: linear(top -> bottom, transparent, #06090e @ 0.64)
  caption "CAPTURED  IN  LIGHT" at (50%, 78%) size: 42 color: #e0f2fe accent: #fb923c stroke: #080b12 tracking: 5 at: 0.25s end: 2.8s
  effect grade preset: "teal-orange" strength: 0.48
  effect halation strength: 0.26 color: #ff6b35
}

effect vignette strength: 0.28
effect letterbox ratio: 2.35
effect grain amount: 0.01`,
  },
  {
    id: 'editorial-magazine-cover',
    title: 'Editorial Cover — Print Layout',
    subtitle: 'Vertical 1080×1350 magazine layout layering crisp vector borders, ruled lines, and typography directly over a real portrait photograph.',
    mode: 'image',
    width: 1080,
    height: 1350,
    duration: 1,
    fps: 30,
    tags: ['Editorial', 'Poster', 'Photo'],
    thumbnailTime: 0,
    code: `image "Editorial Cover — Print Layout" 1080x1350

portrait "Cover Subject" {
  src: "/assets/aistudio/image_d1242a68.png"
  subject: "smiling young boy in plaid shirt, editorial portrait cover"
  setting: "sunlit outdoor tropical trees with golden highlights"
  lighting: "soft natural backlight and warm reflector fill"
  camera: "85mm f/1.4, medium format editorial portrait"
  fit: cover
  focus: (47%, 34%)
  exposure: 1.02
  contrast: 1.08
  saturation: 1.04
}

rect at (50%, 10%) w: 1080 h: 280 fill: linear(top -> bottom, #0b0d12 @ 0.62, transparent)
rect at (50%, 88%) w: 1080 h: 360 fill: linear(top -> bottom, transparent, #090806 @ 0.78)
rect at (50%, 50%) w: 1000 h: 1270 fill: transparent stroke: #fff8ed @ 0.55 strokeWidth: 2

text "SOLSTICE" at (50%, 11%) size: 112 weight: 800 tracking: 14 color: #fff8ed
line from: (8%, 16.5%) to: (92%, 16.5%) stroke: #fff8ed @ 0.45 width: 1.5
text "ISSUE 09  ·  NATURAL LIGHT PORTRAITS" at (50%, 18.8%) size: 18 weight: 600 tracking: 6 color: #fde68a font: mono

text "Golden Afternoons" at (10%, 83%) size: 54 weight: 700 color: #fff8ed align: left
text "Inside candid daylight photography & 35mm color science." at (10%, 88%) size: 24 weight: 400 color: #e2e8f0 align: left
line from: (10%, 91.5%) to: (34%, 91.5%) stroke: #f59e0b width: 3
text "PRISM V4  ·  REAL MEDIA ENGINE" at (10%, 94%) size: 16 weight: 600 tracking: 4 color: #cbd5e1 align: left font: mono

effect grade preset: "editorial" strength: 0.45
effect vignette strength: 0.22
effect grain amount: 0.01`,
  },
  {
    id: 'noir-cinema-still',
    title: 'Silver Gelatin — Noir Frame',
    subtitle: 'High-contrast monochrome film still transforming a real color photo with silver-halide contrast, soft depth blur, 2.35 letterbox, and cinema grain.',
    mode: 'image',
    width: 1280,
    height: 720,
    duration: 1,
    fps: 30,
    tags: ['Noir', 'Film', 'Photo'],
    thumbnailTime: 0,
    code: `image "Silver Gelatin — Noir Frame" 1280x720

shot "Noir Portrait" {
  src: "/assets/aistudio/image_d1242a68.png"
  subject: "candid portrait rendered in high-contrast black and white silver gelatin film"
  lighting: "dramatic sunlit window highlights, deep velvet shadows"
  camera: "50mm vintage Leica lens, fine monochrome film grain"
  fit: cover
  focus: (47%, 35%)
  contrast: 1.18
  exposure: 1.04
}

rect at (50%, 80%) w: 1280 h: 220 fill: linear(top -> bottom, transparent, #050507 @ 0.86)
text "ACT I  ·  A BRIGHTER DAY" at (50%, 75.5%) size: 22 weight: 700 tracking: 8 color: #f8fafc font: mono
text "SILVER GELATIN 400  ·  2.35:1 ANAMORPHIC" at (50%, 81%) size: 14 weight: 600 tracking: 5 color: #e2e8f0 font: mono

effect grade preset: "noir" strength: 0.92
effect dof amount: 3.5 focusY: 0.38
effect vignette strength: 0.38
effect grain amount: 0.024
effect letterbox ratio: 2.35`,
  },
  {
    id: 'ai-shot-blueprint',
    title: 'AI Shot Sheet — Prompt Mode',
    subtitle: 'Pure declarative photorealistic shot specification with zero boxes or stick-figures: inspect compiled prompts, copy JSON manifest, or drop any photo right onto the frame.',
    mode: 'image',
    width: 1280,
    height: 720,
    duration: 1,
    fps: 30,
    tags: ['Shot', 'Prompt', 'Manifest'],
    thumbnailTime: 0,
    code: `image "AI Shot Sheet — Prompt Mode" 1280x720

shot "Rooftop Sunset" {
  subject: "a young traveler wearing a denim jacket looking out over a sunlit coastal city skyline"
  setting: "concrete rooftop terrace with warm string lights and ocean horizon"
  lighting: "deep amber sunset rim light with soft blue twilight fill"
  camera: "35mm cinema prime, f/2.0, natural skin texture, filmic dynamic range"
  lens: "35mm"
  mood: "hopeful nostalgic"
  style: "photorealistic 35mm cinema still, shot on Kodak Vision3 500T"
  aspect: "16:9"
}

effect vignette strength: 0.25`,
  },
  {
    id: 'limitless-amv',
    title: 'Limitless vs Shrine — AMV',
    subtitle: 'Stylized beat-synced anime/vector showcase proving Prism handles both real photorealistic media and procedural 3D/AMV overlays.',
    mode: 'video',
    width: 1280,
    height: 720,
    duration: 14,
    fps: 30,
    tags: ['AMV', '3D', 'Vector'],
    thumbnailTime: 3.8,
    code: `video "Limitless vs Shrine — AMV" 1280x720 14s 30fps 131bpm loop

let cyan = #38bdf8
let violet = #a855f7
let crimson = #ef4444
let gold = #fbbf24

scene "Prison Realm" 0s..2.6s transition fade 0.25s {
  camera { zoom: 1.0 -> 1.14 ease outCubic }
  domain void color: #05040f accent: violet speed: 1.3
  speedlines at center count: 56 inner: 210 color: violet @ 0.22 speed: 18
  cube3d at (28%, 50%) size: 88 color: #2e1065 accent: #c084fc spin: 1.15 eyes: true {
    fade: out 1.15s..1.55s
  }
  closeup gojo at (54%, 56%) scale: 1.05 accent: cyan secondary: violet aura: 1.35 intensity: 1.25 mood: calm {
    fade: in 0.75s..1.25s
  }
  lightning from: (0%, 24%) to: (38%, 50%) color: cyan width: 3.2 jitter: 28 branches: 2 seed: 4
  particles embers count: 38 color: #bae6fd @ 0.72 speed: 68 size: 3.2 seed: 11
  caption "SEALED  IN  INFINITY" at (50%, 78%) size: 42 color: #ffffff accent: cyan stroke: #05060b tracking: 5 at: 0.1s end: 2.5s
  effect beatFlash strength: 0.14 color: cyan
  effect chromatic amount: 2 beat: true
  effect impactFrame at: 1.95s duration: 0.08s threshold: 132
}

scene "The Strongest" 2.6s..5.2s transition flash 0.22s {
  camera { zoom: 1.02 -> 1.12 ease inOutSine dutch: -2 shakeAt: 1.4s punch: 0.14 duration: 0.38s }
  splitFace left: crimson right: cyan
  speedlines at center count: 72 inner: 260 color: #ffffff @ 0.18 speed: 24
  inkSplatter at (50%, 50%) r: 390 color: #050408 @ 0.52 count: 28 seed: 17
  caption "WOULD YOU LOSE?" at (50%, 78%) size: 48 color: #fef08a accent: crimson stroke: #060406 tracking: 4 at: 0.15s end: 1.25s
  caption "Nah, I'd win." at (50%, 78%) size: 54 color: #e0f2fe accent: cyan stroke: #04070f tracking: 2 at: 1.35s end: 2.55s
  effect halftone size: 12 opacity: 0.18 color: #050508
  effect glitch at: 1.22s duration: 0.16s amount: 16
  effect chromatic amount: 2.5 beat: true
  effect impactFlash at: 1.32s duration: 0.12s color: #ffffff
}

scene "Shinjuku Rush" 5.2s..8.2s transition slash 0.24s {
  camera { zoom: 1.0 -> 1.18 ease inCubic shake: 4 shakeAt: 2.1s punch: 0.18 duration: 0.4s }
  city3d top: #060716 bottom: #2a0f42 accent: violet tower: #0f172a speed: 2.1 ruins: true tilt: -5
  speedlines at center count: 84 inner: 170 color: #e9d5ff @ 0.26 speed: 34
  vortex at (50%, 48%) r: 86 progress: clamp(t / 2.2, 0, 1)
  lightning from: (12%, 18%) to: (50%, 48%) color: crimson width: 4 jitter: 34 branches: 3 seed: 9
  lightning from: (88%, 18%) to: (50%, 48%) color: cyan width: 4 jitter: 34 branches: 3 seed: 15
  particles embers count: 55 color: #c084fc @ 0.85 speed: 120 size: 3.6 seed: 7
  caption "REVERSAL RED  +  LAPSE BLUE" at (50%, 78%) size: 36 color: #f8fafc accent: violet stroke: #07030f tracking: 4 at: 0.2s end: 2.9s
  effect zoomBlur strength: 0.14 samples: 4
  effect chromatic amount: 3 beat: true
  effect impactFrame at: 2.2s duration: 0.1s threshold: 126
}

scene "Hollow Purple" 8.2s..11.2s transition glitch 0.2s {
  camera { zoom: 1.08 -> 1.24 ease outExpo dutch: 3 shake: 7 shakeAt: 0.7s punch: 0.24 duration: 0.55s }
  city3d top: #090314 bottom: #3b0764 accent: #c084fc tower: #130b24 speed: 2.8 ruins: true tilt: 4
  crack at (50%, 48%) r: 440 branches: 14 color: #f8fafc @ 0.85 width: 3 seed: 21
  smoke at (18%, 74%) size: 165 color: #8c624d shadow: #2d1b18 accent: #d8b4fe count: 18 seed: 8 progress: clamp(t / 1.4, 0, 1)
  smoke at (82%, 74%) size: 165 color: #7a5248 shadow: #28151a accent: #e9d5ff count: 18 seed: 19 progress: clamp(t / 1.4, 0, 1)
  vortex at (50%, 48%) r: 122 progress: clamp(0.65 + t * 0.25, 0, 1)
  shockwave at (50%, 48%) r: 580 width: 18 color: #e9d5ff count: 3 progress: fract(t * 0.9)
  debris at (50%, 54%) count: 42 spread: 520 color: #0f172a accent: violet progress: clamp(t / 1.8, 0, 1) gravity: 180 seed: 12
  inkSplatter at (50%, 48%) r: 460 color: #050208 @ 0.48 count: 32 seed: 29
  callout "HOLLOW PURPLE" at (50%, 24%) size: 64 color: #f5d0fe stroke: #0a0214 angle: -3 shake: 5
  effect bloom strength: 0.36 color: violet
  effect chromatic amount: 3.5 beat: true
  effect impactFrame at: 0.55s duration: 0.1s threshold: 135 invert: true
  effect impactFlash at: 0.68s duration: 0.14s color: #ffffff
}

scene "Malevolent Shrine" 11.2s..14s transition flash 0.22s {
  camera { zoom: 1.0 -> 1.1 ease outCubic shakeAt: 0.9s punch: 0.14 duration: 0.4s }
  shrine x: 50% y: 52% accent: crimson dark: #2a060b scale: 0.92
  dharmaWheel at (50%, 26%) r: 125 tilt: 62 color: gold spokes: 8 spin: 0.9 glow: 1.25
  cleaveGrid count: 12 color: crimson core: #ffffff seed: 13
  inkSplatter at (50%, 56%) r: 420 color: #080204 @ 0.44 count: 24 seed: 5
  fighter "Sukuna" at (50%, 66%) pose: domain facing: right color: #0e0406 accent: crimson hair: #1f0a10 eyes: gold aura: 1.35 scale: 1.08
  particles embers count: 52 color: #fb7185 @ 0.85 speed: 75 size: 3.4 seed: 3
  callout "MALEVOLENT SHRINE" at (50%, 76%) size: 54 color: #fef08a stroke: #090204 angle: -2 shake: 3
  effect halftone size: 12 opacity: 0.16 color: #080204
  effect beatFlash strength: 0.16 color: crimson
  effect chromatic amount: 2.5 beat: true
}

effect vignette strength: 0.38
effect letterbox ratio: 2.35`,
  },
];
