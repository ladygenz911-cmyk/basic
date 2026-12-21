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
