/**
 * Advanced Anime, Action & Cinema VFX rendering library for Prism v2.
 * Provides articulated anime fighters, jagged recursive lightning, crescent slashes,
 * energy orbs, opposing beams, shockwaves, explosions, debris, dimensional cracks,
 * domain expansion backdrops, speedlines, anamorphic lens flares, and manga callouts.
 */
import { withAlpha } from './colors';
import { applyEase, clamp, lerp, mulberry32 } from './noise';

export interface FighterSpec {
  x: number;
  y: number;
  pose: string;
  facing: 'left' | 'right';
  scale: number;
  color: string;
  accent: string;
  hair: string;
  eyes: string;
  skin: string;
  scarf: boolean;
  aura: number;
  trail: number;
  blade: boolean;
  t: number;
  opacity: number;
}

interface Vec2 {
  x: number;
  y: number;
}

interface PoseJoints {
  torsoLean: number;
  headTilt: number;
  hipDrop: number;
  lShoulder: Vec2;
  lElbow: Vec2;
  lHand: Vec2;
  rShoulder: Vec2;
  rElbow: Vec2;
  rHand: Vec2;
  lKnee: Vec2;
  lFoot: Vec2;
  rKnee: Vec2;
  rFoot: Vec2;
  coatFlare: number;
  hoverY: number;
  handGlow: number;
  handGlowTarget: 'both' | 'front' | 'back' | 'none';
}

function getPoseJoints(pose: string, t: number): PoseJoints {
  const breath = Math.sin(t * 3.1) * 2.5;
  const sway = Math.sin(t * 2.4) * 3;
  const p = pose.toLowerCase();

  // Base neutral standing joints (facing right, origin at center of hips)
  const base: PoseJoints = {
    torsoLean: 0.04,
    headTilt: 0,
    hipDrop: 0,
    lShoulder: { x: -10, y: -48 + breath },
    lElbow: { x: -24, y: -22 + breath },
    lHand: { x: -14, y: -2 + breath },
    rShoulder: { x: 10, y: -48 + breath },
    rElbow: { x: 24, y: -22 + breath },
    rHand: { x: 28, y: -4 + breath },
    lKnee: { x: -16, y: 28 },
    lFoot: { x: -24, y: 66 },
    rKnee: { x: 16, y: 28 },
    rFoot: { x: 22, y: 66 },
    coatFlare: 0.35 + Math.sin(t * 4) * 0.08,
    hoverY: 0,
    handGlow: 0,
    handGlowTarget: 'none',
  };

  if (p === 'stance' || p === 'ready') {
    return {
      ...base,
      torsoLean: 0.2,
      hipDrop: 10,
      lElbow: { x: -20, y: -32 + breath },
      lHand: { x: 6, y: -44 + breath },
      rElbow: { x: 22, y: -36 + breath },
      rHand: { x: 42, y: -28 + breath },
      lKnee: { x: -28, y: 22 },
      lFoot: { x: -46, y: 58 },
      rKnee: { x: 24, y: 22 },
      rFoot: { x: 42, y: 58 },
      coatFlare: 0.55 + Math.sin(t * 6) * 0.12,
      handGlow: 0.35,
      handGlowTarget: 'front',
    };
  }

  if (p === 'dash' || p === 'rush') {
    return {
      ...base,
      torsoLean: 0.58,
      headTilt: -0.25,
      hipDrop: 14,
      lElbow: { x: -42, y: -36 },
      lHand: { x: -72, y: -24 },
      rElbow: { x: 16, y: -28 },
      rHand: { x: 44, y: -18 },
      lKnee: { x: -38, y: 18 },
      lFoot: { x: -74, y: 42 },
      rKnee: { x: 30, y: 14 },
      rFoot: { x: 12, y: 54 },
      coatFlare: 1.05,
      hoverY: -8 + Math.sin(t * 14) * 3,
      handGlow: 0.5,
      handGlowTarget: 'front',
    };
  }

  if (p === 'punch' || p === 'strike') {
    return {
      ...base,
      torsoLean: 0.42,
      headTilt: -0.15,
      hipDrop: 12,
      lElbow: { x: -28, y: -26 },
      lHand: { x: -46, y: -14 },
      rElbow: { x: 46, y: -44 },
      rHand: { x: 86, y: -42 },
      lKnee: { x: -32, y: 24 },
      lFoot: { x: -58, y: 58 },
      rKnee: { x: 30, y: 20 },
      rFoot: { x: 44, y: 56 },
      coatFlare: 0.9,
      handGlow: 1.0,
      handGlowTarget: 'front',
    };
  }

  if (p === 'kick') {
    return {
      ...base,
      torsoLean: -0.35,
      headTilt: 0.25,
      hipDrop: 0,
      lElbow: { x: -36, y: -28 },
      lHand: { x: -52, y: -8 },
      rElbow: { x: 24, y: -22 },
      rHand: { x: 36, y: -4 },
      lKnee: { x: -12, y: 30 },
      lFoot: { x: -18, y: 66 },
      rKnee: { x: 44, y: -14 },
      rFoot: { x: 86, y: -38 },
      coatFlare: 0.95,
      hoverY: -12,
      handGlow: 0.4,
      handGlowTarget: 'front',
    };
  }

  if (p === 'charge' || p === 'power') {
    return {
      ...base,
      torsoLean: 0.16,
      hipDrop: 12,
      lElbow: { x: -10, y: -20 + breath },
      lHand: { x: 22, y: -30 + breath },
      rElbow: { x: 18, y: -24 + breath },
      rHand: { x: 28, y: -42 + breath },
      lKnee: { x: -24, y: 24 },
      lFoot: { x: -38, y: 58 },
      rKnee: { x: 26, y: 24 },
      rFoot: { x: 40, y: 58 },
      coatFlare: 0.85 + Math.sin(t * 12) * 0.18,
      handGlow: 1.0,
      handGlowTarget: 'both',
    };
  }

  if (p === 'beam' || p === 'blast' || p === 'clash') {
    return {
      ...base,
      torsoLean: 0.28,
      headTilt: -0.1,
      hipDrop: 14,
      lElbow: { x: 34, y: -36 + sway * 0.4 },
      lHand: { x: 74, y: -40 + sway * 0.4 },
      rElbow: { x: 38, y: -44 - sway * 0.4 },
      rHand: { x: 78, y: -44 - sway * 0.4 },
      lKnee: { x: -30, y: 26 },
      lFoot: { x: -54, y: 58 },
      rKnee: { x: 28, y: 22 },
      rFoot: { x: 44, y: 58 },
      coatFlare: 1.1 + Math.sin(t * 18) * 0.15,
      handGlow: 1.0,
      handGlowTarget: 'both',
    };
  }

  if (p === 'slash') {
    return {
      ...base,
      torsoLean: 0.36,
      headTilt: -0.1,
      hipDrop: 10,
      lElbow: { x: -30, y: -30 },
      lHand: { x: -46, y: -12 },
      rElbow: { x: 38, y: -56 },
      rHand: { x: 72, y: -64 },
      lKnee: { x: -28, y: 22 },
      lFoot: { x: -52, y: 58 },
      rKnee: { x: 28, y: 18 },
      rFoot: { x: 50, y: 56 },
      coatFlare: 1.0,
      handGlow: 0.85,
      handGlowTarget: 'front',
    };
  }

  if (p === 'levitate' || p === 'float') {
    const floatBob = Math.sin(t * 2.2) * 10;
    return {
      ...base,
      torsoLean: -0.05,
      headTilt: 0.06,
      lElbow: { x: -30, y: -26 },
      lHand: { x: -42, y: -6 },
      rElbow: { x: 30, y: -26 },
      rHand: { x: 42, y: -8 },
      lKnee: { x: -16, y: 28 },
      lFoot: { x: -26, y: 66 },
      rKnee: { x: 18, y: 20 },
      rFoot: { x: 14, y: 52 },
      coatFlare: 0.65 + Math.sin(t * 4) * 0.14,
      hoverY: -36 + floatBob,
      handGlow: 0.55,
      handGlowTarget: 'both',
    };
  }

  if (p === 'domain') {
    const floatBob = Math.sin(t * 2.6) * 8;
    return {
      ...base,
      torsoLean: -0.04,
      headTilt: -0.08,
      lElbow: { x: -24, y: -24 },
      lHand: { x: -32, y: -2 },
      rElbow: { x: 26, y: -58 },
      rHand: { x: 28, y: -84 },
      lKnee: { x: -18, y: 26 },
      lFoot: { x: -24, y: 66 },
      rKnee: { x: 18, y: 22 },
      rFoot: { x: 20, y: 58 },
      coatFlare: 0.78 + Math.sin(t * 6) * 0.15,
      hoverY: -24 + floatBob,
      handGlow: 1.0,
      handGlowTarget: 'front',
    };
  }

  if (p === 'guard' || p === 'block') {
    return {
      ...base,
      torsoLean: -0.08,
      hipDrop: 12,
      lElbow: { x: 16, y: -28 },
      lHand: { x: 12, y: -56 },
      rElbow: { x: 26, y: -32 },
      rHand: { x: 22, y: -58 },
      lKnee: { x: -22, y: 24 },
      lFoot: { x: -40, y: 58 },
      rKnee: { x: 22, y: 24 },
      rFoot: { x: 38, y: 58 },
      coatFlare: 0.7,
      handGlow: 0.45,
      handGlowTarget: 'both',
    };
  }

  if (p === 'impact' || p === 'hit') {
    return {
      ...base,
      torsoLean: -0.45,
      headTilt: -0.35,
      hipDrop: 6,
      lElbow: { x: -26, y: -52 },
      lHand: { x: -48, y: -62 },
      rElbow: { x: 32, y: -40 },
      rHand: { x: 54, y: -52 },
      lKnee: { x: -24, y: 24 },
      lFoot: { x: -48, y: 52 },
      rKnee: { x: 22, y: 22 },
      rFoot: { x: 16, y: 56 },
      coatFlare: 1.0,
      hoverY: -14,
      handGlow: 0,
      handGlowTarget: 'none',
    };
  }

  if (p === 'jump') {
    return {
      ...base,
      torsoLean: 0.25,
      lElbow: { x: -32, y: -34 },
      lHand: { x: -50, y: -18 },
      rElbow: { x: 26, y: -52 },
      rHand: { x: 48, y: -66 },
      lKnee: { x: -28, y: 12 },
      lFoot: { x: -48, y: 36 },
      rKnee: { x: 30, y: 10 },
      rFoot: { x: 12, y: 34 },
      coatFlare: 0.85,
      hoverY: -42,
      handGlow: 0.5,
      handGlowTarget: 'front',
    };
  }

  return base;
}

function drawTaperedSegment(
  ctx: CanvasRenderingContext2D,
  p1: Vec2,
  p2: Vec2,
  w1: number,
  w2: number,
  color: string,
  rimColor: string
): void {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const r1 = w1 * 0.5;
  const r2 = w2 * 0.5;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(p1.x + nx * r1, p1.y + ny * r1);
  ctx.lineTo(p2.x + nx * r2, p2.y + ny * r2);
  ctx.lineTo(p2.x - nx * r2, p2.y - ny * r2);
  ctx.lineTo(p1.x - nx * r1, p1.y - ny * r1);
  ctx.closePath();
  ctx.fill();

  // Joint cap
  ctx.beginPath();
  ctx.arc(p1.x, p1.y, r1 * 0.92, 0, Math.PI * 2);
  ctx.arc(p2.x, p2.y, r2 * 0.92, 0, Math.PI * 2);
  ctx.fill();

  // Crisp cel-shaded rim light along upper/front edge
  ctx.strokeStyle = withAlpha(rimColor, 0.42);
  ctx.lineWidth = Math.max(1.3, w1 * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p1.x + nx * r1 * 0.85, p1.y + ny * r1 * 0.85);
  ctx.lineTo(p2.x + nx * r2 * 0.85, p2.y + ny * r2 * 0.85);
  ctx.stroke();
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  a: Vec2,
  b: Vec2,
  c: Vec2,
  thickness: number,
  color: string,
  rimColor: string
): void {
  drawTaperedSegment(ctx, a, b, thickness * 1.12, thickness * 0.86, color, rimColor);
  drawTaperedSegment(ctx, b, c, thickness * 0.86, thickness * 0.58, color, rimColor);
}

function drawSingleFighterBody(
  ctx: CanvasRenderingContext2D,
  spec: FighterSpec,
  pose: PoseJoints,
  isGhost: boolean,
  ghostAlpha: number
): void {
  const dir = spec.facing === 'left' ? -1 : 1;
  ctx.save();
  ctx.scale(dir * spec.scale, spec.scale);
  ctx.translate(0, pose.hoverY + pose.hipDrop);
  if (isGhost) {
    ctx.globalAlpha *= ghostAlpha;
  }

  const bodyCol = isGhost ? withAlpha(spec.accent, 0.85) : spec.color;
  const rimCol = spec.accent;

  // Flowing tapered scarf ribbon behind body
  if (spec.scarf) {
    const wave1 = Math.sin(spec.t * 9.5) * 16;
    const wave2 = Math.cos(spec.t * 7.2) * 20;
    const tailLen = 84 + pose.coatFlare * 46;
    ctx.save();
    const sg = ctx.createLinearGradient(-4, -46, -tailLen, 8);
    sg.addColorStop(0, isGhost ? withAlpha(spec.accent, 0.5) : spec.accent);
    sg.addColorStop(1, withAlpha(spec.accent, isGhost ? 0.1 : 0.22));
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(-4, -50);
    ctx.bezierCurveTo(
      -tailLen * 0.35, -52 + wave1 * 0.6,
      -tailLen * 0.72, -16 + wave2 * 0.85,
      -tailLen, -6 + wave1
    );
    ctx.lineTo(-tailLen + 10, 6 + wave2 * 0.5);
    ctx.bezierCurveTo(
      -tailLen * 0.66, -2 + wave1 * 0.7,
      -tailLen * 0.34, -34 + wave1 * 0.3,
      -4, -38
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Long billowing coat hem
  const flare = pose.coatFlare * 38;
  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.lineTo(14, -2);
  ctx.quadraticCurveTo(22 + flare * 0.25, 24, 24 + flare * 0.35, 42 + Math.sin(spec.t * 6) * 4);
  ctx.lineTo(-22 - flare * 0.95, 48 + Math.cos(spec.t * 7) * 5);
  ctx.quadraticCurveTo(-24 - flare * 0.45, 22, -16, -2);
  ctx.closePath();
  ctx.fill();

  // Back leg
  drawLimb(ctx, { x: -4, y: 2 }, pose.lKnee, pose.lFoot, 15, bodyCol, rimCol);

  // Back arm
  ctx.save();
  ctx.rotate(pose.torsoLean * 0.6);
  drawLimb(ctx, pose.lShoulder, pose.lElbow, pose.lHand, 12, bodyCol, rimCol);
  ctx.restore();

  // Front leg
  drawLimb(ctx, { x: 6, y: 2 }, pose.rKnee, pose.rFoot, 16, bodyCol, rimCol);

  // Torso (tilted)
  ctx.save();
  ctx.rotate(pose.torsoLean);

  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.moveTo(-15, -52);
  ctx.lineTo(16, -52);
  ctx.lineTo(12, 4);
  ctx.lineTo(-13, 4);
  ctx.closePath();
  ctx.fill();

  // Crisp cel-shaded rim edge on front chest
  ctx.strokeStyle = withAlpha(rimCol, 0.72);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(16, -50);
  ctx.lineTo(12, 2);
  ctx.stroke();

  // High collar / sash accent
  ctx.fillStyle = spec.accent;
  ctx.fillRect(-14, -54, 30, 5);

  // Head
  ctx.save();
  ctx.translate(2, -68);
  ctx.rotate(pose.headTilt);

  // Neck
  ctx.fillStyle = isGhost ? bodyCol : spec.skin;
  ctx.fillRect(-5, 6, 10, 12);

  // Face profile
  ctx.fillStyle = isGhost ? bodyCol : spec.skin;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();

  // Sharp anime jawline silhouette
  ctx.beginPath();
  ctx.moveTo(4, -2);
  ctx.lineTo(15, 3);
  ctx.lineTo(10, 12);
  ctx.lineTo(-2, 13);
  ctx.closePath();
  ctx.fill();

  // Stylized spiky/swept anime hair silhouette
  const hairCol = isGhost ? bodyCol : spec.hair;
  const hWave = Math.sin(spec.t * 8) * 3;
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.lineTo(-22, -4 + hWave * 0.4);
  ctx.lineTo(-14, -10);
  ctx.lineTo(-22, -20 + hWave * 0.5);
  ctx.lineTo(-8, -17);
  ctx.lineTo(-8, -28 + hWave * 0.6);
  ctx.lineTo(3, -19);
  ctx.lineTo(12, -27 - hWave * 0.3);
  ctx.lineTo(14, -14);
  ctx.lineTo(22, -11);
  ctx.lineTo(14, -4);
  ctx.lineTo(8, -6);
  ctx.lineTo(-4, 0);
  ctx.closePath();
  ctx.fill();

  // Glowing anime eye + subtle flare
  if (!isGhost) {
    ctx.save();
    ctx.shadowBlur = 14;
    ctx.shadowColor = spec.eyes;
    ctx.fillStyle = spec.eyes;
    ctx.beginPath();
    ctx.ellipse(8.5, -1, 4.2, 2.1, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(9.5, -1.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore(); // head

  // Front arm
  drawLimb(ctx, pose.rShoulder, pose.rElbow, pose.rHand, 13, bodyCol, rimCol);

  // Optional energy sword / katana
  if (spec.blade && !isGhost) {
    ctx.save();
    ctx.translate(pose.rHand.x, pose.rHand.y);
    ctx.rotate(-0.55);
    ctx.shadowBlur = 16;
    ctx.shadowColor = spec.accent;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(0, -2.5);
    ctx.lineTo(118, 0);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = spec.accent;
    ctx.fillRect(-12, -3.5, 14, 7);
    ctx.restore();
  }

  // Hand energy glow
  if (!isGhost && pose.handGlow > 0.05 && pose.handGlowTarget !== 'none') {
    const drawGlow = (pt: Vec2) => {
      const r = 22 * pose.handGlow * (0.9 + Math.sin(spec.t * 24) * 0.12);
      const g = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, withAlpha(spec.accent, 0.85));
      g.addColorStop(1, withAlpha(spec.accent, 0));
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    if (pose.handGlowTarget === 'front' || pose.handGlowTarget === 'both') drawGlow(pose.rHand);
    if (pose.handGlowTarget === 'back' || pose.handGlowTarget === 'both') drawGlow(pose.lHand);
  }

  ctx.restore(); // torso
  ctx.restore();
}

export function drawFighter(ctx: CanvasRenderingContext2D, spec: FighterSpec): void {
  const pose = getPoseJoints(spec.pose, spec.t);
  ctx.save();
  ctx.translate(spec.x, spec.y);
  ctx.globalAlpha *= spec.opacity;

  // Ground contact shadow (shrinks when hovering)
  const shadowScale = clamp(1 + pose.hoverY / 110, 0.35, 1.0);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 68 * spec.scale, 44 * spec.scale * shadowScale, 10 * spec.scale * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rising energy aura behind fighter
  if (spec.aura > 0.05) {
    drawEnergyAura(ctx, 0, pose.hoverY * spec.scale, 74 * spec.scale, 185 * spec.scale, spec.accent, spec.aura, spec.t);
  }

  // Ghost afterimages for high-speed dashes
  const trailCount = Math.max(0, Math.min(6, Math.round(spec.trail)));
  const trailStep = spec.facing === 'left' ? 32 : -32;
  for (let i = trailCount; i >= 1; i--) {
    ctx.save();
    ctx.translate(trailStep * i * spec.scale * 0.85, 0);
    drawSingleFighterBody(ctx, spec, pose, true, 0.34 / i);
    ctx.restore();
  }

  // Primary fighter silhouette
  drawSingleFighterBody(ctx, spec, pose, false, 1);

  ctx.restore();
}

export function drawEnergyAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  height: number,
  color: string,
  intensity: number,
  t: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'screen';

  // Soft outer radial bloom
  const halo = ctx.createRadialGradient(0, -height * 0.08, radius * 0.12, 0, -height * 0.08, radius * 2.15);
  halo.addColorStop(0, withAlpha(color, 0.48 * intensity));
  halo.addColorStop(0.45, withAlpha(color, 0.2 * intensity));
  halo.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.ellipse(0, -height * 0.08, radius * 1.8, height * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Organic wavy sakuga ki flame ribbons
  const flames = 7;
  for (let i = 0; i < flames; i++) {
    const u = i / (flames - 1) - 0.5;
    const fx = u * radius * 1.25;
    const phase = i * 2.37 + t * 14.5;
    const fh = height * (0.58 + (1 - Math.abs(u) * 1.25) * 0.42) * (0.86 + Math.sin(phase) * 0.16);
    const fw = radius * (0.34 - Math.abs(u) * 0.12);
    const sway1 = Math.sin(phase * 0.9) * 18;
    const tipX = fx + sway1 + Math.cos(phase * 0.7) * 14;

    const grad = ctx.createLinearGradient(fx, 52, tipX, 52 - fh);
    grad.addColorStop(0, withAlpha(color, 0.42 * intensity));
    grad.addColorStop(0.5, withAlpha(color, 0.18 * intensity));
    grad.addColorStop(0.8, withAlpha('#ffffff', 0.12 * intensity));
    grad.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(fx - fw, 52);
    ctx.bezierCurveTo(
      fx - fw * 1.05, 52 - fh * 0.36,
      fx + sway1 * 0.4 - fw * 0.35, 52 - fh * 0.72,
      tipX, 52 - fh
    );
    ctx.bezierCurveTo(
      fx + sway1 * 0.6 + fw * 0.35, 52 - fh * 0.72,
      fx + fw * 1.05, 52 - fh * 0.36,
      fx + fw, 52
    );
    ctx.closePath();
    ctx.fill();
  }

  // Rising energy wisps/sparks around aura
  for (let s = 0; s < 6; s++) {
    const k = ((t * 1.3 + s * 0.19) % 1);
    const sx = Math.sin(s * 4.1 + t * 2) * radius * 0.95;
    const sy = 50 - k * height * 1.05;
    ctx.fillStyle = withAlpha('#ffffff', (1 - k) * 0.55 * intensity);
    ctx.beginPath();
    ctx.ellipse(sx, sy, 2, 7 + (1 - k) * 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawLightningBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width: number,
  jitter: number,
  branches: number,
  seed: number,
  t: number
): void {
  const frameSeed = Math.floor(t * 24) * 97 + seed;
  const rng = mulberry32(frameSeed);

  const buildPath = (ax: number, ay: number, bx: number, by: number, segs: number, amp: number): Vec2[] => {
    const pts: Vec2[] = [{ x: ax, y: ay }];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 1; i < segs; i++) {
      const u = i / segs;
      const envelope = Math.sin(u * Math.PI);
      const off = (rng() - 0.5) * 2 * amp * envelope;
      pts.push({ x: ax + dx * u + nx * off, y: ay + dy * u + ny * off });
    }
    pts.push({ x: bx, y: by });
    return pts;
  };

  const strokePts = (pts: Vec2[], w: number, col: string, glow: number) => {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowBlur = glow;
    ctx.shadowColor = color;
    ctx.beginPath();
    pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
    ctx.restore();
  };

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  const mainPts = buildPath(x1, y1, x2, y2, 14, jitter);
  strokePts(mainPts, width * 2.8, withAlpha(color, 0.5), 24);
  strokePts(mainPts, width * 1.25, color, 12);
  strokePts(mainPts, Math.max(1.2, width * 0.55), '#ffffff', 6);

  for (let b = 0; b < branches; b++) {
    const startIdx = 2 + Math.floor(rng() * (mainPts.length - 4));
    const st = mainPts[startIdx];
    const ang = Math.atan2(y2 - y1, x2 - x1) + (rng() - 0.5) * 1.4;
    const blen = Math.hypot(x2 - x1, y2 - y1) * (0.22 + rng() * 0.25);
    const branchPts = buildPath(
      st.x,
      st.y,
      st.x + Math.cos(ang) * blen,
      st.y + Math.sin(ang) * blen,
      6,
      jitter * 0.65
    );
    strokePts(branchPts, width * 1.2, withAlpha(color, 0.65), 10);
    strokePts(branchPts, Math.max(0.8, width * 0.4), '#ffffff', 4);
  }

  ctx.restore();
}

export function drawEnergyOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  coreColor: string,
  glow: number,
  tendrils: number,
  t: number
): void {
  const pulse = 1 + Math.sin(t * 20) * 0.06;
  const rad = Math.max(4, r * pulse);

  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'screen';

  // Deep volumetric glow
  const outer = ctx.createRadialGradient(0, 0, rad * 0.15, 0, 0, rad * (2.6 + glow * 0.8));
  outer.addColorStop(0, coreColor);
  outer.addColorStop(0.22, withAlpha(color, 0.92));
  outer.addColorStop(0.55, withAlpha(color, 0.36));
  outer.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(0, 0, rad * (2.6 + glow * 0.8), 0, Math.PI * 2);
  ctx.fill();

  // Orbiting swirling energy ribbons
  for (let i = 0; i < tendrils; i++) {
    const a = t * (2.8 + (i % 3) * 0.8) + (i / tendrils) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.strokeStyle = withAlpha(i % 2 === 0 ? coreColor : color, 0.72);
    ctx.lineWidth = Math.max(2, rad * 0.08);
    ctx.beginPath();
    ctx.ellipse(0, 0, rad * (1.28 + Math.sin(t * 6 + i) * 0.12), rad * 0.42, 0.3, 0, Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
  }

  // Hot white plasma core
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, rad * 0.95);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.55, coreColor);
  core.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, rad * 0.95, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawEnergyBeam(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color: string,
  coreColor: string,
  flare: number,
  t: number
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const angle = Math.atan2(dy, dx);
  const flicker = 1 + Math.sin(t * 36) * 0.12;
  const bw = width * flicker;

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(angle);
  ctx.globalCompositeOperation = 'screen';

  // Outer energy halo
  const haloGrad = ctx.createLinearGradient(0, -bw * 1.8, 0, bw * 1.8);
  haloGrad.addColorStop(0, withAlpha(color, 0));
  haloGrad.addColorStop(0.28, withAlpha(color, 0.45));
  haloGrad.addColorStop(0.5, withAlpha(coreColor, 0.95));
  haloGrad.addColorStop(0.72, withAlpha(color, 0.45));
  haloGrad.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = haloGrad;
  ctx.fillRect(0, -bw * 1.8, len, bw * 3.6);

  // Undulating bright core wave
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = bw * 0.52;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  const steps = 20;
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    const wy = Math.sin(u * 14 - t * 28) * (bw * 0.14);
    ctx.lineTo(u * len, wy);
  }
  ctx.stroke();

  // Muzzle flare at origin
  if (flare > 0) {
    drawEnergyOrb(ctx, 0, 0, bw * 0.95 * flare, color, '#ffffff', 0.9, 3, t);
  }

  ctx.restore();
}

export function drawSlashArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleDeg: number,
  length: number,
  width: number,
  color: string,
  coreColor: string,
  progress: number
): void {
  const p = clamp(progress, 0, 1);
  if (p <= 0.01) return;
  const fade = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha *= fade;

  const half = length / 2;
  const currentStart = lerp(-half, half * 0.25, applyEase('inCubic', p));
  const currentEnd = lerp(-half * 0.85, half, applyEase('outExpo', p));
  const curve = width * 2.2;

  // Outer glow crescent
  ctx.shadowBlur = 24;
  ctx.shadowColor = color;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(currentStart, 0);
  ctx.quadraticCurveTo((currentStart + currentEnd) / 2, -curve, currentEnd, 0);
  ctx.quadraticCurveTo((currentStart + currentEnd) / 2, -curve + width * 1.4, currentStart, 0);
  ctx.closePath();
  ctx.fill();

  // Razor white core
  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.moveTo(currentStart, 0);
  ctx.quadraticCurveTo((currentStart + currentEnd) / 2, -curve + width * 0.2, currentEnd, 0);
  ctx.quadraticCurveTo((currentStart + currentEnd) / 2, -curve + width * 0.72, currentStart, 0);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawShockwave(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  width: number,
  color: string,
  count: number,
  progress: number
): void {
  const p = clamp(progress, 0, 1);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'screen';

  for (let i = 0; i < count; i++) {
    const localP = clamp(p * 1.25 - i * 0.16, 0, 1);
    if (localP <= 0 || localP >= 1) continue;
    const e = applyEase('outExpo', localP);
    const r = Math.max(2, radius * e);
    const alpha = (1 - localP) * (i === 0 ? 0.95 : 0.65);
    const lw = Math.max(1.5, width * (1 - localP * 0.75) * (i === 0 ? 1 : 0.6));

    ctx.strokeStyle = withAlpha(i === 0 ? '#ffffff' : color, alpha);
    ctx.lineWidth = lw;
    ctx.shadowBlur = 18;
    ctx.shadowColor = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawSpeedlines(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  count: number,
  innerR: number,
  color: string,
  speed: number,
  style: string,
  t: number
): void {
  const rng = mulberry32(Math.floor(t * Math.max(1, speed)) * 31 + 77);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;

  if (style === 'horizontal') {
    for (let i = 0; i < count; i++) {
      const ly = rng() * h;
      const lx = rng() * w * 0.85;
      const len = 140 + rng() * w * 0.45;
      const lw = 1 + rng() * 3.5;
      ctx.globalAlpha = 0.18 + rng() * 0.52;
      ctx.fillRect(lx, ly, len, lw);
    }
  } else {
    const outerR = Math.hypot(w, h) * 0.85;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.08;
      const rIn = innerR * (0.78 + rng() * 0.65);
      const thick = 0.008 + rng() * 0.018;
      ctx.globalAlpha = 0.22 + rng() * 0.58;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
      ctx.lineTo(cx + Math.cos(ang - thick) * outerR, cy + Math.sin(ang - thick) * outerR);
      ctx.lineTo(cx + Math.cos(ang + thick) * outerR, cy + Math.sin(ang + thick) * outerR);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawExplosion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  coreColor: string,
  progress: number,
  seed: number
): void {
  const p = clamp(progress, 0, 1);
  if (p <= 0.01 || p >= 0.99) return;
  const rng = mulberry32(seed);
  const expand = applyEase('outExpo', p);
  const fade = p < 0.55 ? 1 : 1 - (p - 0.55) / 0.45;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= fade;
  ctx.globalCompositeOperation = 'screen';

  // Fireball core
  const flash = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * expand);
  flash.addColorStop(0, '#ffffff');
  flash.addColorStop(0.28, coreColor);
  flash.addColorStop(0.62, withAlpha(color, 0.72));
  flash.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = flash;
  ctx.beginPath();
  ctx.arc(0, 0, radius * expand, 0, Math.PI * 2);
  ctx.fill();

  // Billowing blast lobes
  const lobes = 12;
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2 + rng() * 0.4;
    const dist = radius * expand * (0.35 + rng() * 0.5);
    const lr = radius * (0.16 + rng() * 0.16) * (0.6 + p * 0.7);
    ctx.fillStyle = withAlpha(i % 2 === 0 ? color : coreColor, 0.55 * fade);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, lr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hot spiky burst rays
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rng() * 0.2;
    const len = radius * expand * (0.8 + rng() * 0.7);
    ctx.strokeStyle = withAlpha('#ffffff', 0.7 * fade);
    ctx.lineWidth = 2 + rng() * 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * radius * 0.1, Math.sin(a) * radius * 0.1);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawDebrisField(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  count: number,
  spread: number,
  color: string,
  accent: string,
  progress: number,
  gravity: number,
  seed: number
): void {
  const rng = mulberry32(seed);
  const p = clamp(progress, 0, 1);

  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const speed = spread * (0.35 + rng() * 0.85);
    const dx = Math.cos(a) * speed * p;
    const dy = Math.sin(a) * speed * p + 0.5 * gravity * p * p;
    const sz = 6 + rng() * 18;
    const rot = rng() * Math.PI * 2 + p * (rng() - 0.5) * 8;

    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.strokeStyle = withAlpha(accent, 0.45);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-sz, -sz * 0.4);
    ctx.lineTo(sz * 0.2, -sz * 0.9);
    ctx.lineTo(sz, -sz * 0.1);
    ctx.lineTo(sz * 0.4, sz * 0.8);
    ctx.lineTo(-sz * 0.7, sz * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawRealityCracks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  branches: number,
  color: string,
  width: number,
  seed: number
): void {
  const rng = mulberry32(seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowBlur = 12;
  ctx.shadowColor = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';

  for (let i = 0; i < branches; i++) {
    let ang = (i / branches) * Math.PI * 2 + (rng() - 0.5) * 0.3;
    let cx = 0;
    let cy = 0;
    const segs = 4 + Math.floor(rng() * 3);
    ctx.lineWidth = width * (0.7 + rng() * 0.6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let s = 0; s < segs; s++) {
      const step = (radius / segs) * (0.65 + rng() * 0.7);
      ang += (rng() - 0.5) * 0.65;
      cx += Math.cos(ang) * step;
      cy += Math.sin(ang) * step;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  ctx.restore();
}

export function drawDomainExpansion(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  style: string,
  color: string,
  accent: string,
  radius: number,
  speed: number,
  t: number
): void {
  const st = style.toLowerCase();
  ctx.save();

  if (st === 'shrine') {
    // Crimson Malevolent Shrine style horizon + torii gate silhouettes + glowing eclipse
    const bg = ctx.createRadialGradient(cx, cy * 0.85, 20, cx, cy, Math.max(w, h) * 0.8);
    bg.addColorStop(0, withAlpha(accent, 0.55));
    bg.addColorStop(0.45, color);
    bg.addColorStop(1, '#080406');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Massive dark crimson eclipse disc
    ctx.fillStyle = '#090305';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.shadowBlur = 32;
    ctx.shadowColor = accent;
    ctx.beginPath();
    ctx.arc(cx, cy * 0.82, radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Stylized Torii gate arch silhouette
    ctx.fillStyle = '#0a0507';
    const gy = h * 0.82;
    ctx.fillRect(cx - 210, gy - 250, 32, 250);
    ctx.fillRect(cx + 178, gy - 250, 32, 250);
    ctx.fillRect(cx - 260, gy - 205, 520, 22);
    ctx.beginPath();
    ctx.moveTo(cx - 295, gy - 270);
    ctx.quadraticCurveTo(cx, gy - 235, cx + 295, gy - 270);
    ctx.lineTo(cx + 280, gy - 240);
    ctx.quadraticCurveTo(cx, gy - 210, cx - 280, gy - 240);
    ctx.closePath();
    ctx.fill();

    // Dark reflective blood-red floor
    const floor = ctx.createLinearGradient(0, gy, 0, h);
    floor.addColorStop(0, withAlpha(accent, 0.25));
    floor.addColorStop(1, '#050204');
    ctx.fillStyle = floor;
    ctx.fillRect(0, gy, w, h - gy);
  } else if (st === 'eclipse') {
    const bg = ctx.createRadialGradient(cx, cy, radius * 0.15, cx, cy, Math.max(w, h) * 0.78);
    bg.addColorStop(0, withAlpha(accent, 0.35));
    bg.addColorStop(0.5, color);
    bg.addColorStop(1, '#04050a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Radiant corona ring
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.shadowBlur = 46;
    ctx.shadowColor = accent;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#030408';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.44, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Infinite Void cosmic vortex style
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);

    const vortex = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.75);
    vortex.addColorStop(0, '#02040a');
    vortex.addColorStop(0.24, withAlpha(accent, 0.45));
    vortex.addColorStop(0.55, withAlpha('#6366f1', 0.22));
    vortex.addColorStop(1, '#020308');
    ctx.fillStyle = vortex;
    ctx.fillRect(0, 0, w, h);

    // Swirling light streaks around the infinite void
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = 'screen';
    const rings = 22;
    for (let i = 0; i < rings; i++) {
      const a = t * speed * 0.45 + (i / rings) * Math.PI * 2;
      const rx = radius * (0.28 + (i % 5) * 0.22);
      const ry = rx * 0.62;
      ctx.strokeStyle = withAlpha(i % 2 === 0 ? accent : '#a855f7', 0.35);
      ctx.lineWidth = 2 + (i % 3) * 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, a, 0, Math.PI * 1.15);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

export function drawLensFlare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'screen';

  // Horizontal anamorphic streak
  const streak = ctx.createLinearGradient(-size * 2.4, 0, size * 2.4, 0);
  streak.addColorStop(0, withAlpha(color, 0));
  streak.addColorStop(0.42, withAlpha(color, 0.45));
  streak.addColorStop(0.5, '#ffffff');
  streak.addColorStop(0.58, withAlpha(color, 0.45));
  streak.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = streak;
  ctx.fillRect(-size * 2.4, -Math.max(3, size * 0.045), size * 4.8, Math.max(6, size * 0.09));

  // Center hot bloom
  const center = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.7);
  center.addColorStop(0, '#ffffff');
  center.addColorStop(0.3, withAlpha(color, 0.65));
  center.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawMangaCallout(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  strokeColor: string,
  angleDeg: number,
  shake: number,
  t: number
): void {
  const sx = shake > 0 ? Math.sin(t * 72) * shake : 0;
  const sy = shake > 0 ? Math.cos(t * 81) * shake : 0;

  ctx.save();
  ctx.translate(x + sx, y + sy);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.font = `700 ${size}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Hard anime offset shadow
  ctx.fillStyle = strokeColor;
  ctx.fillText(text, size * 0.06, size * 0.06);

  // Heavy ink outline
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(6, size * 0.14);
  ctx.lineJoin = 'round';
  ctx.strokeText(text, 0, 0);

  // Vibrant fill
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);

  ctx.restore();
}
