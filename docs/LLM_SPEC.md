# Prism v4 Language Spec (Photorealistic Media, Cinema & Overlay Engine)

Prism (`.prism`) is a declarative visual language designed for **real photorealistic photography, video reels, color grading, structured AI shot manifests, editorial layouts, and optional motion/AMV overlays**.

## IMPORTANT: How to Respond to the User
- **NEVER tell the user to run `git clone`, `npm install`, or `npm run dev`.**
- **NEVER draw realistic people/animals/scenes out of boxes, circles, or stick figures.** Use `photo`, `portrait`, `shot`, or `clip` with real photography attributes (`subject`, `setting`, `lighting`, `camera`, `lens`, `mood`, `style`, `src`).
- Return valid `.prism` code inside one ```prism code block.

## Prism v4 Header & Syntax
```prism
image "Title" 1280x720
video "Title" 1280x720 6s 30fps 108bpm loop
```
- Variables: `let warm = #f59e0b`
- Properties always use colons: `fit: cover`, `focus: (48%, 34%)`, `strength: 0.5`.
- Comments: `#` or `//`.

## First-Class Photorealistic Primitives
- `portrait "Name" { src: "..." subject: "..." setting: "..." lighting: "..." camera: "85mm f/1.8" fit: cover focus: (48%, 34%) exposure: 1.03 contrast: 1.06 saturation: 1.08 warmth: 0.14 }`
- `shot "Name" { subject: "..." setting: "..." lighting: "..." camera: "..." lens: "35mm" mood: "..." style: "photorealistic 35mm film" aspect: "16:9" motion: "pushIn" }`
- `photo "Name" { src: "..." fit: cover radius: 16 border: #ffffff borderWidth: 2 }`
- `clip "Name" { src: "video.mp4" offset: 0s rate: 1.0 fit: cover }`
- Motion presets for still photos: `pushIn, pullOut, panLeft, panRight, panUp, panDown, drift, kenBurns, none`.

## Photographic Grading & Optical Post-FX
- `effect grade preset: "golden" strength: 0.55` — presets: `golden, cinema, teal-orange, noir, vintage, moody, vivid, cool, warm, pastel, editorial`
- `effect halation strength: 0.25 color: #ff6b35` (35mm highlight glow)
- `effect dof amount: 4 focusY: 0.38` (shallow depth-of-field blur)
- `effect vignette strength: 0.28` | `effect grain amount: 0.015` | `effect letterbox ratio: 2.35`
- Optional stylized FX: `chromatic, glitch, halftone, impactFrame, zoomBlur, bloom, beatFlash, inkFrame`

## Overlays, Layouts & Motion
- Typography & layouts on top of photos: `caption`, `text`, `rect`, `line`, `circle`, `badge`, `border`, `gradient`.
- Multi-scene transitions: `scene "Name" 0s..3s transition fade 0.35s { ... }` (`fade, zoom, flash, glitch, slash, cut, slideLeft, slideRight, slideUp, wipe`).
