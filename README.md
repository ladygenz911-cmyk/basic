# Prism v4 — Photorealistic Media & Cinema Visual Language

Prism (`.prism`) is a declarative language for **real photography, graded video reels, editorial print layouts, structured AI shot prompts/manifests, and optional motion/AMV overlays**.

## Why Prism v4?
- **No box-men for realistic subjects**: Declare real `photo`, `portrait`, `shot`, and `clip` layers with `subject`, `setting`, `lighting`, `camera`, `lens`, `mood`, `style`, and `focus`.
- **Real Media Compositing**: Drag & drop any real PNG/JPG/WebP photo or MP4/WebM video right onto the live canvas, apply real 35mm color grades (`golden`, `cinema`, `teal-orange`, `noir`, `vintage`, `editorial`), warm highlight `halation`, shallow `dof`, Ken Burns camera moves, captions, and vector frames.
- **Provider-Agnostic AI Shot Manifests**: Every `shot`/`portrait` compiles into a clean photorealistic prompt and JSON manifest you can copy straight into any image/video generator (Flux, ComfyUI, Midjourney, Veo, Gemini, etc.) — no locked-in paid API required.
- **Full Overlay & AMV Support**: Boxes, lines, magazine layouts, and beat-synced anime/3D VFX layer seamlessly on top of real photos and videos.

## Running Locally & Testing
```bash
npm install
npm run dev
npx tsx --test src/prism/prism.test.ts
```
