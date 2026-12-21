import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenize } from './lexer';
import { parsePrism } from './parser';
import { createEnv, evalExpr, isGradient, toNumber } from './evaluator';
import { applyEase, fbm2D, valueNoise2D } from './noise';
import { mixColors, withAlpha } from './colors';
import { PRISM_EXAMPLES } from './examples';
import { inspectLayers } from './renderer';
import type { RenderContextState } from './types';

const baseCtx: RenderContextState = {
  t: 2,
  progress: 0.5,
  frame: 60,
  w: 1280,
  h: 720,
  fps: 30,
  duration: 4,
  sceneT: 2,
  sceneProgress: 0.5,
  sceneDuration: 4,
};

test('lexer handles units, dimensions, colors, comments, arrows, and ranges', () => {
  const src = `
    # line comment
    video "Demo" 1280x720 8s 30fps loop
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

test('all built-in examples parse cleanly with zero diagnostics', () => {
  assert.ok(PRISM_EXAMPLES.length >= 6);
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

test('evaluator computes math, percentages, tweens, gradients, and string interpolation safely', () => {
  const code = `
    let a = 50%
    let b = 100 -> 200 over 0s..4s ease linear
    let c = lerp(0, 10, 0.3)
    let g = linear(top -> bottom, #000000, #ffffff)
    let label = "Frame {frame} · {t:.1f}s"
  `;
  const prog = parsePrism(code);
  assert.equal(prog.diagnostics.length, 0);
  const env = createEnv({});

  const sA = prog.statements[0];
  const sB = prog.statements[1];
  const sC = prog.statements[2];
  const sG = prog.statements[3];
  const sL = prog.statements[4];

  assert.equal(sA.kind, 'let');
  assert.equal(sB.kind, 'let');
  assert.equal(sC.kind, 'let');
  assert.equal(sG.kind, 'let');
  assert.equal(sL.kind, 'let');

  assert.equal(toNumber(evalExpr(sA.value, env, baseCtx, 'x')), 640);
  assert.equal(toNumber(evalExpr(sB.value, env, baseCtx)), 150);
  assert.equal(toNumber(evalExpr(sC.value, env, baseCtx)), 3);

  const grad = evalExpr(sG.value, env, baseCtx);
  assert.ok(isGradient(grad));
  assert.equal(grad.style, 'linear');
  assert.equal(grad.stops.length, 2);

  assert.equal(evalExpr(sL.value, env, baseCtx), 'Frame 60 · 2.0s');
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

test('v2 anime fighters, VFX layers, impact camera, and post effects parse cleanly', () => {
  const code = `
    video "V2 Clash" 1280x720 4s 30fps loop
    scene "Clash" 0s..4s transition zoom 0.25s {
      camera { zoom: 1.05 -> 1.18 dutch: -3 shake: 6 shakeAt: 0.8s punch: 0.2 duration: 0.5s }
      domain shrine color: #24070b accent: #ef4444 speed: 1.4
      speedlines at center count: 80 inner: 180 color: #ffffff @ 0.28 speed: 22
      fighter "Azure" at (18%, 62%) -> (36%, 60%) over 0s..0.9s ease outExpo pose: dash facing: right accent: #38bdf8 hair: #f8fafc scarf: true blade: true trail: 4 aura: 1.3 scale: 1.2
      aura at (50%, 60%) r: 80 height: 220 color: #38bdf8 intensity: 1.2
      beam from: (24%, 56%) to: (50%, 54%) width: 46 color: #38bdf8 core: #ffffff
      energyOrb at (50%, 54%) r: 64 color: #a855f7 core: #ffffff glow: 1.5 tendrils: 8
      lightning from: (50%, 54%) to: (18%, 22%) color: #38bdf8 width: 4 jitter: 32 branches: 3 seed: 5
      slash at (52%, 52%) angle: -24 length: 780 width: 24 color: #ef4444 progress: p
      shockwave at (50%, 54%) r: 520 width: 16 color: #a855f7 count: 3 progress: fract(t)
      explosion at (50%, 50%) r: 300 color: #f97316 core: #fef08a progress: p seed: 13
      debris at (52%, 58%) count: 32 spread: 420 color: #1e293b accent: #ef4444 progress: p gravity: 240 seed: 8
      crack at (50%, 54%) r: 340 branches: 12 color: #f8fafc @ 0.85 width: 2.8 seed: 11
      lensFlare at (50%, 54%) color: #a855f7 size: 220
      callout "CLEAVE!" at (50%, 24%) size: 84 color: #fde047 stroke: #050814 angle: -5 shake: 4
      effect bloom strength: 0.45 color: #a855f7
      effect chromatic amount: 12
      effect invert at: 0.75s duration: 0.08s
      effect impactFlash at: 0.85s duration: 0.14s color: #ffffff
    }
  `;
  const prog = parsePrism(code);
  assert.deepEqual(prog.diagnostics, []);
  assert.equal(prog.scenes.length, 1);
  const inspected = inspectLayers(prog);
  assert.ok(inspected.some((l) => l.type === 'fighter' && l.label.includes('Azure')));
  assert.ok(inspected.some((l) => l.type === 'domain'));
  assert.ok(inspected.some((l) => l.type === 'callout' && l.label.includes('CLEAVE!')));
  assert.ok(inspected.some((l) => l.type === 'effect:impactFlash'));
  assert.ok(inspected.some((l) => l.type === 'effect:invert'));
  const sceneStmt = prog.statements.find((s) => s.kind === 'scene');
  assert.ok(sceneStmt && sceneStmt.kind === 'scene');
  const invertStmt = sceneStmt.body.find((s) => s.kind === 'effect' && s.effectType === 'invert');
  const flashStmt = sceneStmt.body.find((s) => s.kind === 'effect' && s.effectType === 'impactFlash');
  assert.ok(invertStmt && invertStmt.kind === 'effect' && invertStmt.props.at?.kind === 'number' && invertStmt.props.at.value === 0.75);
  assert.ok(flashStmt && flashStmt.kind === 'effect' && flashStmt.props.at?.kind === 'number' && flashStmt.props.at.value === 0.85);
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

