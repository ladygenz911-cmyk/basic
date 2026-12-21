import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenize } from './lexer';
import { parsePrism } from './parser';
import { createEnv, evalExpr, isGradient, toNumber } from './evaluator';
import { applyEase, fbm2D, valueNoise2D } from './noise';
import { mixColors, withAlpha } from './colors';
import { PRISM_EXAMPLES } from './examples';
import { inspectLayers } from './renderer';
import { buildShotManifest, compileShotPrompt, extractMediaShots, hashShotSpec } from './shots';
import type { RenderContextState } from './types';

const baseCtx: RenderContextState = {
  t: 2,
  progress: 0.5,
  frame: 60,
  w: 1280,
  h: 720,
  fps: 30,
  bpm: 120,
  beat: 4,
  beatIndex: 4,
  beatPhase: 0.25,
  beatPulse: 0.421875,
  duration: 4,
  sceneT: 2,
  sceneProgress: 0.5,
  sceneDuration: 4,
};

test('lexer handles units, dimensions, colors, comments, arrows, and ranges', () => {
  const src = `
    # line comment
    video "Demo" 1280x720 8s 30fps 131bpm loop
    circle at (50%, 50%) r: 40 -> 80 fill: #ff9900 @ 0.5
    // slash comment
    scene "A" 0s..4s { }
  `;
  const { tokens, diagnostics } = tokenize(src);
  assert.equal(diagnostics.length, 0);
  assert.ok(tokens.some((t) => t.unit === 'dim' && t.value === '1280x720'));
  assert.ok(tokens.some((t) => t.unit === 's' && t.value === '8'));
  assert.ok(tokens.some((t) => t.type === 'color' && t.value === '#ff9900'));
  assert.ok(tokens.some((t) => t.type === 'arrow'));
  assert.ok(tokens.some((t) => t.type === 'dotdot'));
});

test('all 6 flagship v4 examples parse cleanly and old filler examples are removed', () => {
  const bannedIds = [
    'data-symphony',
    'solar-orbit',
    'product-teaser',
    'lantern-river',
    'harmonic-waves',
    'alpine-dawn',
    'kinetic-poster',
    'midnight-city-rain',
    'azure-vs-crimson',
    'eclipse-shrine',
    'hollow-reactor',
  ];
  assert.equal(PRISM_EXAMPLES.length, 6);
  for (const oldId of bannedIds) {
    assert.ok(
      !PRISM_EXAMPLES.some((ex) => ex.id === oldId),
      `Old filler example "${oldId}" should have been deleted`
    );
  }
  for (const ex of PRISM_EXAMPLES) {
    const program = parsePrism(ex.code);
    assert.deepEqual(
      program.diagnostics,
      [],
      `Example "${ex.id}" had diagnostics: ${JSON.stringify(program.diagnostics)}`
    );
    assert.equal(program.mode, ex.mode, `Mode mismatch for ${ex.id}`);
    assert.equal(program.width, ex.width, `Width mismatch for ${ex.id}`);
    assert.equal(program.height, ex.height, `Height mismatch for ${ex.id}`);
    assert.ok(program.layerCount > 0, `Expected layers in ${ex.id}`);
    const inspected = inspectLayers(program);
    assert.ok(inspected.length > 0, `Expected inspected layers in ${ex.id}`);
  }
});

test('v4 photorealistic photo, portrait, shot, and clip primitives compile clean prompts and manifests', () => {
  const code = `
    video "Photoreal Reel" 1280x720 6s 30fps loop
    scene "Opening" 0s..3s transition fade 0.3s {
      portrait "Smiling Boy" {
        src: "/assets/aistudio/image_d1242a68.png"
        subject: "joyful young boy in a plaid shirt"
        setting: "sunlit tropical garden"
        lighting: "golden hour rim light"
        camera: "85mm f/1.8"
        motion: "pushIn"
      }
      effect grade preset: "golden" strength: 0.55
      effect halation strength: 0.25 color: #ff8c42
    }
    scene "B-Roll" 3s..6s transition zoom 0.4s {
      clip "Beach Clip" {
        src: "waves.mp4"
        offset: 1s
        rate: 1.0
      }
      shot "Sunset Still" {
        subject: "coastal horizon at dusk"
        lens: "35mm"
        mood: "calm"
        style: "35mm cinema still"
      }
      effect dof amount: 4 focusY: 0.4
    }
  `;
  const prog = parsePrism(code);
  assert.deepEqual(prog.diagnostics, []);
  const shots = extractMediaShots(prog);
  assert.equal(shots.length, 3);
  assert.equal(shots[0].kind, 'portrait');
  assert.equal(shots[0].name, 'Smiling Boy');
  assert.equal(shots[0].src, '/assets/aistudio/image_d1242a68.png');
  assert.equal(shots[1].kind, 'clip');
  assert.equal(shots[2].kind, 'shot');
  assert.equal(shots[2].scene, 'B-Roll');

  const prompt = compileShotPrompt(shots[0]);
  assert.ok(prompt.includes('joyful young boy in a plaid shirt'));
  assert.ok(prompt.includes('sunlit tropical garden'));
  assert.ok(prompt.includes('85mm f/1.8'));

  assert.equal(hashShotSpec('abc'), hashShotSpec('abc'));
  assert.notEqual(hashShotSpec('abc'), hashShotSpec('abd'));

  const manifest = buildShotManifest(prog);
  assert.equal(manifest.version, '4.0');
  assert.equal(manifest.shots.length, 3);
});

test('parser parses multi-scene videos, transitions, defs, loops, and camera', () => {
  const code = `
    video "Multi" 1920x1080 9s 30fps loop
    let accent = #f5a524
    camera { zoom: 1 -> 1.1 }
    def Dot(x, y) {
      circle at (x, y) r: 10 fill: accent
    }
    scene "One" 0s..4s transition fade 0.5s {
      repeat 5 as i {
        Dot(i * 40, 200)
      }
    }
    scene "Two" 4s..9s transition slideLeft 0.6s {
      for x in 0..10 step 2 {
        rect at (x * 50, 300) w: 20 h: 20 fill: #ffffff
      }
    }
  `;
  const prog = parsePrism(code);
  assert.equal(prog.diagnostics.length, 0);
  assert.equal(prog.scenes.length, 2);
  assert.equal(prog.scenes[0].name, 'One');
  assert.equal(prog.scenes[1].transition, 'slideLeft');
  assert.equal(prog.duration, 9);
  assert.deepEqual(prog.variableNames, ['accent']);
  assert.deepEqual(prog.componentNames, ['Dot']);
});

test('parser reports clear diagnostics on invalid syntax with line numbers', () => {
  const bad = `image "Broken" 800x600\nunknownThing at center\ncircle { r: 40`;
  const prog = parsePrism(bad);
  assert.ok(prog.diagnostics.length >= 2);
  assert.equal(prog.diagnostics[0].line, 2);
  assert.ok(prog.diagnostics[0].message.includes('unknownThing'));
});

test('evaluator computes math, percentages, tweens, gradients, beat vars, and interpolation safely', () => {
  const code = `
    let a = 50%
    let b = 100 -> 200 over 0s..4s ease linear
    let c = lerp(0, 10, 0.3)
    let g = linear(top -> bottom, #000000, #ffffff)
    let label = "Frame {frame} · {t:.1f}s · B{beatIndex}"
    let bval = bpm + beat + beatPhase + beatPulse
  `;
  const prog = parsePrism(code);
  assert.equal(prog.diagnostics.length, 0);
  const env = createEnv({});

  const sA = prog.statements[0];
  const sB = prog.statements[1];
  const sC = prog.statements[2];
  const sG = prog.statements[3];
  const sL = prog.statements[4];
  const sBeat = prog.statements[5];

  assert.equal(sA.kind, 'let');
  assert.equal(sB.kind, 'let');
  assert.equal(sC.kind, 'let');
  assert.equal(sG.kind, 'let');
  assert.equal(sL.kind, 'let');
  assert.equal(sBeat.kind, 'let');

  assert.equal(toNumber(evalExpr(sA.value, env, baseCtx, 'x')), 640);
  assert.equal(toNumber(evalExpr(sB.value, env, baseCtx)), 150);
  assert.equal(toNumber(evalExpr(sC.value, env, baseCtx)), 3);

  const grad = evalExpr(sG.value, env, baseCtx);
  assert.ok(isGradient(grad));
  assert.equal(grad.style, 'linear');
  assert.equal(grad.stops.length, 2);

  assert.equal(evalExpr(sL.value, env, baseCtx), 'Frame 60 · 2.0s · B4');
  assert.ok(Math.abs(toNumber(evalExpr(sBeat.value, env, baseCtx)) - (120 + 4 + 0.25 + 0.421875)) < 1e-6);
});

test('noise, easing, and color helpers are deterministic', () => {
  assert.equal(valueNoise2D(1.5, 2.3, 42), valueNoise2D(1.5, 2.3, 42));
  assert.equal(fbm2D(0.8, 1.1, 4, 7), fbm2D(0.8, 1.1, 4, 7));
  assert.equal(applyEase('linear', 0.4), 0.4);
  assert.ok(applyEase('outCubic', 0.5) > 0.5);
  assert.equal(applyEase('inOutSine', 0), 0);
  assert.equal(applyEase('inOutSine', 1), 1);
  assert.equal(withAlpha('#ffffff', 0.5), 'rgba(255, 255, 255, 0.5)');
  assert.equal(mixColors('#000000', '#ffffff', 0.5), 'rgba(128, 128, 128, 1)');
});

test('v3 sakuga primitives, 131bpm header, AMV transitions, and pixel post-FX parse cleanly', () => {
  const code = `
    video "V3 Sakuga" 1280x720 10s 30fps 131bpm loop
    scene "Cube" 0s..2.5s transition flash 0.2s {
      cube3d at (28%, 50%) size: 86 color: #2e1065 accent: #c084fc spin: 1.1 eyes: true
      closeup gojo at (56%, 58%) scale: 1.02 accent: #38bdf8 mood: calm
      caption "SEALED" at (50%, 78%) size: 42 accent: #38bdf8 at: 0.2s end: 2.2s
      effect beatFlash strength: 0.2 color: #38bdf8
      effect chromatic amount: 6 beat: true
    }
    scene "VS" 2.5s..5s transition slash 0.22s {
      splitFace left: #ef4444 right: #38bdf8
      crosshatch color: #050508 spacing: 18 angle: -34 opacity: 0.22
      inkSplatter at (50%, 50%) r: 400 color: #050408 @ 0.5 count: 28 seed: 17
      effect glitch at: 1.0s duration: 0.14s amount: 18
      effect halftone size: 12 opacity: 0.2 color: #050508
    }
    scene "City" 5s..7.5s transition glitch 0.2s {
      city3d top: #060716 bottom: #2a0f42 accent: #a855f7 tower: #0f172a speed: 2.2 ruins: true tilt: -5
      vortex at (50%, 48%) r: 96 progress: clamp(t / 2, 0, 1)
      smoke at (22%, 72%) size: 140 color: #b47448 shadow: #4c2614 accent: #fdba74
      effect zoomBlur strength: 0.18 samples: 4
      effect impactFrame at: 1.2s duration: 0.1s threshold: 130 invert: true
    }
    scene "Shrine" 7.5s..10s transition cut 0s {
      shrine x: 50% y: 52% accent: #ef4444 dark: #2a060b scale: 0.92
      dharmaWheel at (50%, 26%) r: 125 tilt: 62 color: #fbbf24 spokes: 8 spin: 0.9
      cleaveGrid count: 16 color: #ef4444 core: #ffffff seed: 13
      effect inkFrame thickness: 14 color: #050408
    }
  `;
  const prog = parsePrism(code);
  assert.deepEqual(prog.diagnostics, []);
  assert.equal(prog.bpm, 131);
  assert.equal(prog.scenes.length, 4);
  assert.equal(prog.scenes[0].transition, 'flash');
  assert.equal(prog.scenes[1].transition, 'slash');
  assert.equal(prog.scenes[2].transition, 'glitch');
  assert.equal(prog.scenes[3].transition, 'cut');

  const inspected = inspectLayers(prog);
  for (const expectedType of [
    'cube3d',
    'closeup',
    'caption',
    'splitFace',
    'crosshatch',
    'inkSplatter',
    'city3d',
    'vortex',
    'smoke',
    'shrine',
    'dharmaWheel',
    'cleaveGrid',
    'effect:beatFlash',
    'effect:glitch',
    'effect:halftone',
    'effect:zoomBlur',
    'effect:impactFrame',
    'effect:inkFrame',
  ]) {
    assert.ok(
      inspected.some((l) => l.type.toLowerCase() === expectedType.toLowerCase()),
      `Expected layer type "${expectedType}" in inspected layers`
    );
  }
});

test('forgiving parser handles DeepSeek shorthand output with zero diagnostics', async () => {
  const deepSeekScript = `
// Prism Visual Language - Mountain Sunrise
scene "Mountain Sunrise" 0s..4s {
  background linear(180deg, #07111f 0%, #ff8a5b 100%)
  stars count 140 opacity 0.7
  aurora color #4dffb8 opacity 0.18
  sun at (0.5, 0.48) radius 0.07 color #ffd166 glow 0.55
  mountains color #17213a height 0.55
  water color #0a1b2e y 0.72 opacity 0.9
}
`;
  const prog = parsePrism(deepSeekScript);
  assert.deepEqual(prog.diagnostics, []);
  assert.equal(prog.mode, 'video');
  assert.equal(prog.title, 'Mountain Sunrise');
  assert.equal(prog.duration, 4);

  const { encodePrismCode, decodePrismCode } = await import('./shareLink');
  const encoded = encodePrismCode(deepSeekScript);
  assert.equal(decodePrismCode(encoded), deepSeekScript);
});
