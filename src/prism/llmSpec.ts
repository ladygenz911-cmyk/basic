/**
 * Complete Prism v4 documentation, LLM specification, README, and Prompt Builder.
 * Prism v4 is a photorealistic media & cinema visual language: real photos, real
 * video clips, optical color grading, film halation, Ken Burns camera motion,
 * structured AI shot manifests, and vector/typography/AMV overlays on top.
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
    id: 'photorealistic-media',
    title: 'Prism v4 — Real Photos, Portraits & Video Clips',
    description: 'First-class photorealistic primitives. Compose real photographs and MP4/WebM video clips directly with focal-point framing, Ken Burns motion, and optical adjustments — or write structured AI shot specs that export clean prompts/JSON manifests for Flux, ComfyUI, Midjourney, Veo, or Gemini.',
    items: [
      { name: 'photo / portrait', signature: 'portrait "Hero" { src: "/assets/boy.png" fit: cover focus: (48%, 34%) warmth: 0.14 }', note: 'Real photo layer with focal-point cropping (never clips heads), exposure, contrast, saturation, blur, sepia, grayscale, radius, border.' },
      { name: 'shot', signature: 'shot "Name" { subject: "..." setting: "..." lighting: "..." camera: "85mm f/1.8" }', note: 'Structured photographic shot declaration. Attach src for instant compositing, or copy its compiled prompt / JSON manifest for any AI image generator.' },
      { name: 'clip / videoShot', signature: 'clip "B-Roll" { src: "clip.mp4" offset: 0s rate: 1.0 fit: cover }', note: 'Real MP4/WebM video frame compositing synced to the Prism timeline and exportable to graded WebM.' },
      { name: 'motion / kenBurns', signature: 'motion: "pushIn" | "pullOut" | "panLeft" | "panRight" | "drift" | "kenBurns"', note: 'Smooth animated camera moves over still photographs for cinematic reels.' },
    ],
    example: `image "Golden Hour Portrait" 1280x720
portrait "Smiling Boy" {
  src: "/assets/aistudio/image_d1242a68.png"
  subject: "smiling young boy in plaid shirt under palm trees"
  lighting: "golden hour natural sunlight"
  camera: "85mm f/1.8 shallow depth of field"
  fit: cover
  focus: (48%, 34%)
  warmth: 0.14
}
caption "GOLDEN HOUR" at (50%, 84%) size: 46 accent: #f59e0b
effect grade preset: "golden" strength: 0.52
effect halation strength: 0.24`,
  },
  {
    id: 'grading-optics',
    title: 'Color Grading, Film Halation & Optical FX',
    description: 'Real pixel-level cinema color science layered over photographs, videos, or motion graphics.',
    items: [
      { name: 'grade / lut', signature: 'effect grade preset: "golden" strength: 0.55', note: 'Presets: golden, cinema, teal-orange, noir, vintage, moody, vivid, cool, warm, pastel, editorial.' },
      { name: 'halation', signature: 'effect halation strength: 0.26 color: #ff6b35', note: 'Real highlight-threshold 35mm film halation glow around bright sunlit edges.' },
      { name: 'dof / tiltShift', signature: 'effect dof amount: 4 focusY: 0.38', note: 'Shallow depth-of-field edge blur preserving crisp focus along the subject plane.' },
      { name: 'vignette / grain / letterbox', signature: 'effect letterbox ratio: 2.35', note: 'Optical vignette, fine film grain, and anamorphic 2.35:1 cinema bars.' },
    ],
    example: `image "Noir Frame" 1280x720
shot "Portrait" { src: "/assets/aistudio/image_d1242a68.png" fit: cover focus: (47%, 35%) }
effect grade preset: "noir" strength: 0.92
effect dof amount: 3.5 focusY: 0.38
effect grain amount: 0.024
effect letterbox ratio: 2.35`,
  },
  {
    id: 'scenes-camera',
    title: 'Multi-Scene Timeline, Transitions & Overlays',
    description: 'Sequence real photos, video clips, titles, editorial boxes, ruled lines, and BPM-synced effects.',
    items: [
      { name: 'scene', signature: 'scene "Close Frame" 3s..6s transition zoom 0.45s { ... }', note: 'Transitions: fade, zoom, flash, glitch, slash, cut, slideLeft, slideRight, slideUp, wipe, none.' },
      { name: 'camera', signature: 'camera { zoom: 1.0 -> 1.16 ease inOutSine dutch: -2 }', note: 'Global or scene-scoped camera zoom, tilt, and impact shake.' },
      { name: 'text / caption / rect / line', signature: 'caption "SUMMER" at (50%, 80%) size: 44 accent: #f59e0b', note: 'Boxes, lines, borders, gradients, and kinetic subtitles layer cleanly over any real photo or video.' },
      { name: 'repeat / for / if / def', signature: 'repeat 8 as i { ... }', note: 'Procedural layout systems, reusable cover frames, and animated overlays.' },
    ],
    example: `video "Summer Reel" 1280x720 6s 30fps loop
scene "Wide" 0s..3s transition fade 0.35s {
  shot "Garden" { src: "/assets/aistudio/image_d1242a68.png" motion: "pushIn" focus: (48%, 34%) }
  caption "SUMMER MEMORIES" at (50%, 79%) size: 44 accent: #f59e0b
}
scene "Close" 3s..6s transition zoom 0.45s {
  shot "Close" { src: "/assets/aistudio/image_d1242a68.png" zoom: 1.18 -> 1.3 focus: (46%, 30%) }
  effect grade preset: "teal-orange" strength: 0.5
}
effect letterbox ratio: 2.35`,
  },
  {
    id: 'stylized-vfx',
    title: 'Optional Stylized VFX & AMV Primitives',
    description: 'When you DO want stylized motion graphics, manga posters, or anime AMV effects on top of or without photos.',
    items: [
      { name: 'closeup / splitFace / fighter', signature: 'closeup gojo at (50%, 56%) scale: 1.05 accent: #38bdf8', note: 'Stylized vector anime character elements.' },
      { name: 'city3d / cube3d / shrine / vortex', signature: 'city3d top: #060716 bottom: #2a0f42 accent: #a855f7', note: 'Perspective 3D wireframe/shaded backdrops and energy cores.' },
      { name: 'chromatic / glitch / impactFrame / halftone', signature: 'effect chromatic amount: 3 beat: true', note: 'Real pixel-buffer RGB split, slice glitch, B&W threshold frames, and Ben-Day screening.' },
    ],
    example: `image "Impact Cut" 1280x720
splitFace left: #ef4444 right: #38bdf8
effect halftone size: 12 opacity: 0.18 color: #050408
effect chromatic amount: 3`,
  },
];

export const LLM_SPEC_MARKDOWN = `# Prism v4 Language Spec (Photorealistic Media, Cinema & Overlay Engine)

Prism (\`.prism\`) is a declarative visual language designed for **real photorealistic photography, video reels, color grading, structured AI shot manifests, editorial layouts, and optional motion/AMV overlays**.

## IMPORTANT: How to Respond to the User
- **NEVER tell the user to run \`git clone\`, \`npm install\`, or \`npm run dev\`.**
- **NEVER draw realistic people/animals/scenes out of boxes, circles, or stick figures.** Use \`photo\`, \`portrait\`, \`shot\`, or \`clip\` with real photography attributes (\`subject\`, \`setting\`, \`lighting\`, \`camera\`, \`lens\`, \`mood\`, \`style\`, \`src\`).
- Return valid \`.prism\` code inside one \`\`\`prism code block.

## Prism v4 Header & Syntax
\`\`\`prism
image "Title" 1280x720
video "Title" 1280x720 6s 30fps 108bpm loop
\`\`\`
- Variables: \`let warm = #f59e0b\`
- Properties always use colons: \`fit: cover\`, \`focus: (48%, 34%)\`, \`strength: 0.5\`.
- Comments: \`#\` or \`//\`.

## First-Class Photorealistic Primitives
- \`portrait "Name" { src: "..." subject: "..." setting: "..." lighting: "..." camera: "85mm f/1.8" fit: cover focus: (48%, 34%) exposure: 1.03 contrast: 1.06 saturation: 1.08 warmth: 0.14 }\`
- \`shot "Name" { subject: "..." setting: "..." lighting: "..." camera: "..." lens: "35mm" mood: "..." style: "photorealistic 35mm film" aspect: "16:9" motion: "pushIn" }\`
- \`photo "Name" { src: "..." fit: cover radius: 16 border: #ffffff borderWidth: 2 }\`
- \`clip "Name" { src: "video.mp4" offset: 0s rate: 1.0 fit: cover }\`
- Motion presets for still photos: \`pushIn, pullOut, panLeft, panRight, panUp, panDown, drift, kenBurns, none\`.

## Photographic Grading & Optical Post-FX
- \`effect grade preset: "golden" strength: 0.55\` — presets: \`golden, cinema, teal-orange, noir, vintage, moody, vivid, cool, warm, pastel, editorial\`
- \`effect halation strength: 0.25 color: #ff6b35\` (35mm highlight glow)
- \`effect dof amount: 4 focusY: 0.38\` (shallow depth-of-field blur)
- \`effect vignette strength: 0.28\` | \`effect grain amount: 0.015\` | \`effect letterbox ratio: 2.35\`
- Optional stylized FX: \`chromatic, glitch, halftone, impactFrame, zoomBlur, bloom, beatFlash, inkFrame\`

## Overlays, Layouts & Motion
- Typography & layouts on top of photos: \`caption\`, \`text\`, \`rect\`, \`line\`, \`circle\`, \`badge\`, \`border\`, \`gradient\`.
- Multi-scene transitions: \`scene "Name" 0s..3s transition fade 0.35s { ... }\` (\`fade, zoom, flash, glitch, slash, cut, slideLeft, slideRight, slideUp, wipe\`).
`;

export const README_MARKDOWN = `# Prism v4 — Photorealistic Media & Cinema Visual Language

Prism (\`.prism\`) is a declarative language for **real photography, graded video reels, editorial print layouts, structured AI shot prompts/manifests, and optional motion/AMV overlays**.

## Why Prism v4?
- **No box-men for realistic subjects**: Declare real \`photo\`, \`portrait\`, \`shot\`, and \`clip\` layers with \`subject\`, \`setting\`, \`lighting\`, \`camera\`, \`lens\`, \`mood\`, \`style\`, and \`focus\`.
- **Real Media Compositing**: Drag & drop any real PNG/JPG/WebP photo or MP4/WebM video right onto the live canvas, apply real 35mm color grades (\`golden\`, \`cinema\`, \`teal-orange\`, \`noir\`, \`vintage\`, \`editorial\`), warm highlight \`halation\`, shallow \`dof\`, Ken Burns camera moves, captions, and vector frames.
- **Provider-Agnostic AI Shot Manifests**: Every \`shot\`/\`portrait\` compiles into a clean photorealistic prompt and JSON manifest you can copy straight into any image/video generator (Flux, ComfyUI, Midjourney, Veo, Gemini, etc.) — no locked-in paid API required.
- **Full Overlay & AMV Support**: Boxes, lines, magazine layouts, and beat-synced anime/3D VFX layer seamlessly on top of real photos and videos.

## Running Locally & Testing
\`\`\`bash
npm install
npm run dev
npx tsx --test src/prism/prism.test.ts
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
  const goalText = options.goal.trim() || 'A candid golden-hour outdoor portrait of a smiling boy in a plaid shirt with sunlit palm tree bokeh, 85mm f/1.8 lens, warm halation, and editorial typography';
  const outputFormat = options.outputFormat ?? 'prism';
  const [wStr, hStr] = options.resolution.split('x');
  const wNum = parseInt(wStr || '1280', 10);
  const hNum = parseInt(hStr || '720', 10);

  if (outputFormat === 'instant-html') {
    return [
      `Do NOT tell me to run git clone, npm install, or npm run dev.`,
      `Write a clean photorealistic prompt AND a Prism v4 shot manifest JSON for:`,
      `"${goalText}" (${options.mode}, ${wNum}x${hNum}${options.mode === 'video' ? `, ${options.durationSec}s` : ''})`,
      options.styleNotes.trim() ? `Style notes: ${options.styleNotes.trim()}` : '',
      `Do NOT generate box-men or stick figures with Canvas/SVG. Output a ready-to-use image/video generation prompt and structured JSON shot spec.`,
    ].filter(Boolean).join('\n');
  }

  const headerSpec =
    options.mode === 'video'
      ? `video "Title" ${options.resolution} ${options.durationSec}s 30fps loop`
      : `image "Title" ${options.resolution}`;

  const intro = options.includeInlineSpec
    ? `You are writing code in the Prism v4 visual language (.prism) defined below.\n`
    : `Read the Prism v4 specification at ${cleanUrl}/blob/main/docs/LLM_SPEC.md before writing code.\n`;

  const lines = [
    intro.trim(),
    '',
    `Task: Create a photorealistic Prism v4 ${options.mode} script for:`,
    `"${goalText}"`,
    '',
    `Requirements:`,
    `- Start with: ${headerSpec}`,
    `- Use real media/shot primitives (photo, portrait, shot, clip) with subject, setting, lighting, camera, lens, mood, style, focus, and fit.`,
    `- NEVER try to draw realistic people or scenes using circles, rects, or stick figures.`,
    `- Apply real cinema color grading (effect grade preset: "golden"|"cinema"|"teal-orange"|"noir"|"editorial"), effect halation, effect dof, effect vignette, and effect grain.`,
    `- Layer crisp editorial typography, captions, or thin vector borders cleanly on top.`,
    options.styleNotes.trim() ? `- Style direction: ${options.styleNotes.trim()}` : '',
    `- Output ONLY valid .prism code inside a single \`\`\`prism code block.`,
  ].filter(Boolean);

  if (options.includeInlineSpec) {
    lines.push('', '---', '', LLM_SPEC_MARKDOWN.trim());
  }

  return lines.join('\n');
}
