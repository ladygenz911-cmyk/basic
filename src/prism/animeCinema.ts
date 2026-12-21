/**
 * Prism v3 — Sakuga / AMV / 3D Cinema Rendering Engine.
 * Provides high-craft anime close-up portraits (Gojo Six Eyes / Sukuna / custom),
 * split-screen versus portraits, real 3D perspective city fly-through canyons,
 * 3D rotating Prison Cube with eyes, 3D-tilted spinning Dharma Adaptation Wheel,
 * monumental Malevolent Shrine architecture, Hollow Purple convergence vortex,
 * cel-shaded manga smoke clouds, ink splatters, crosshatching, cleave grids,
 * and kinetic AMV captions.
 */
import { withAlpha } from './colors';
import { applyEase, clamp, lerp, mulberry32 } from './noise';

export interface CloseupSpec {
  character: 'gojo' | 'sukuna' | 'custom';
  x: number;
  y: number;
  scale: number;
  facing: 'left' | 'right' | 'center';
  accent: string;
  secondary: string;
  hair: string;
  skin: string;
  bgTint: string;
  aura: number;
  intensity: number;
  t: number;
  beatPulse: number;
  mood: 'calm' | 'smirk' | 'fierce';
  blindfold: boolean;
  marks: boolean;
  opacity: number;
}

/**
 * Draws a richly detailed anime eye (Gojo's crystalline Six Eyes or Sukuna's fierce crimson eye).
 */
function drawDetailedAnimeEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  irisColor: string,
  pupilColor: string,
  isGojo: boolean,
  side: -1 | 1,
  t: number,
  glow: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);

  // Outer eye socket soft shadow
  const socketGrad = ctx.createRadialGradient(0, -h * 0.25, h * 0.1, 0, 0, w * 0.95);
  socketGrad.addColorStop(0, 'rgba(5, 8, 18, 0.55)');
  socketGrad.addColorStop(1, 'rgba(5, 8, 18, 0)');
  ctx.fillStyle = socketGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.85, h * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eye clipping path (sharp angular anime almond shape)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-w * 0.52, h * 0.12);
  ctx.quadraticCurveTo(-w * 0.18, -h * 0.56, w * 0.48, -h * 0.24);
  ctx.quadraticCurveTo(w * 0.56, h * 0.08, w * 0.4, h * 0.36);
  ctx.quadraticCurveTo(-w * 0.05, h * 0.52, -w * 0.52, h * 0.12);
  ctx.closePath();

  // Crisp sclera with top lid shadow
  const sclera = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
  sclera.addColorStop(0, isGojo ? '#cbd5e1' : '#b8b0b4');
  sclera.addColorStop(0.28, '#f8fafc');
  sclera.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = sclera;
  ctx.fill();
  ctx.clip();

  // Iris position & glow
  const irisR = h * (isGojo ? 0.44 : 0.37);
  const pulse = 1 + Math.sin(t * 7) * 0.03 + glow * 0.08;
  const ir = irisR * pulse;

  // Radial glow aura inside sclera
  const eyeGlow = ctx.createRadialGradient(0, 0, ir * 0.2, 0, 0, ir * 2.1);
  eyeGlow.addColorStop(0, withAlpha(irisColor, 0.72));
  eyeGlow.addColorStop(0.55, withAlpha(irisColor, 0.22));
  eyeGlow.addColorStop(1, withAlpha(irisColor, 0));
  ctx.fillStyle = eyeGlow;
  ctx.fillRect(-w, -h, w * 2, h * 2);

  // Main iris base
  const irisGrad = ctx.createRadialGradient(0, ir * 0.2, ir * 0.1, 0, 0, ir);
  if (isGojo) {
    irisGrad.addColorStop(0, '#e0f2fe');
    irisGrad.addColorStop(0.35, irisColor);
    irisGrad.addColorStop(0.75, '#0284c7');
    irisGrad.addColorStop(1, '#0c274d');
  } else {
    irisGrad.addColorStop(0, '#ff6b6b');
    irisGrad.addColorStop(0.45, irisColor);
    irisGrad.addColorStop(0.85, '#7f1d1d');
    irisGrad.addColorStop(1, '#1a0406');
  }
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(0, 0, ir, 0, Math.PI * 2);
  ctx.fill();

  // Six Eyes crystalline radial sky facets & inner glowing ring
  if (isGojo) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = Math.max(1, ir * 0.06);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + t * 0.15;
      ctx.globalAlpha = 0.22 + (i % 2) * 0.35;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * ir * 0.26, Math.sin(a) * ir * 0.26);
      ctx.lineTo(Math.cos(a) * ir * 0.94, Math.sin(a) * ir * 0.94);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = Math.max(1.2, ir * 0.09);
    ctx.beginPath();
    ctx.arc(0, 0, ir * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    // Cloud/nebula wisps inside the Six Eyes
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.ellipse(-ir * 0.22, ir * 0.25, ir * 0.34, ir * 0.14, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(ir * 0.28, -ir * 0.2, ir * 0.24, ir * 0.1, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Sukuna sharp dark inner ring & striations
    ctx.strokeStyle = 'rgba(20, 0, 4, 0.65)';
    ctx.lineWidth = Math.max(1, ir * 0.08);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * ir * 0.35, Math.sin(a) * ir * 0.35);
      ctx.lineTo(Math.cos(a) * ir, Math.sin(a) * ir);
      ctx.stroke();
    }
  }

  // Iris outer ink ring
  ctx.strokeStyle = '#07090f';
  ctx.lineWidth = Math.max(1.8, ir * 0.1);
  ctx.beginPath();
  ctx.arc(0, 0, ir, 0, Math.PI * 2);
  ctx.stroke();

  // Sharp glowing pupil
  ctx.fillStyle = pupilColor;
  ctx.beginPath();
  ctx.arc(0, 0, ir * (isGojo ? 0.22 : 0.28), 0, Math.PI * 2);
  ctx.fill();

  // Specular anime catchlights
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-ir * 0.34, -ir * 0.32, ir * 0.22, ir * 0.14, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ir * 0.3, ir * 0.28, ir * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Eyelid cast shadow across top of iris
  const lidShadow = ctx.createLinearGradient(0, -h * 0.55, 0, -h * 0.05);
  lidShadow.addColorStop(0, 'rgba(6, 8, 16, 0.7)');
  lidShadow.addColorStop(1, 'rgba(6, 8, 16, 0)');
  ctx.fillStyle = lidShadow;
  ctx.fillRect(-w, -h, w * 2, h);

  ctx.restore(); // clip

  // Bold heavy upper lash line (tapered anime stroke)
  ctx.strokeStyle = '#06070c';
  ctx.lineWidth = Math.max(4, h * 0.19);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.55, h * 0.1);
  ctx.quadraticCurveTo(-w * 0.16, -h * 0.58, w * 0.54, -h * 0.22);
  ctx.stroke();

  // Subtle colored eyelash glow (iconic Gojo white/silver lashes)
  if (isGojo) {
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.92)';
    ctx.lineWidth = Math.max(2, h * 0.075);
    ctx.beginPath();
    ctx.moveTo(-w * 0.44, -h * 0.02);
    ctx.quadraticCurveTo(-w * 0.14, -h * 0.48, w * 0.42, -h * 0.24);
    ctx.stroke();
  }

  // Lower lid crisp ink line
  ctx.strokeStyle = '#090b12';
  ctx.lineWidth = Math.max(1.8, h * 0.07);
  ctx.beginPath();
  ctx.moveTo(-w * 0.26, h * 0.36);
  ctx.quadraticCurveTo(w * 0.14, h * 0.46, w * 0.44, h * 0.24);
  ctx.stroke();

  // Outer iris bloom spilling past eye frame
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const bloom = ctx.createRadialGradient(0, 0, ir * 0.2, 0, 0, ir * 2.5);
  bloom.addColorStop(0, withAlpha(irisColor, 0.55 + glow * 0.3));
  bloom.addColorStop(0.5, withAlpha(irisColor, 0.16 + glow * 0.15));
  bloom.addColorStop(1, withAlpha(irisColor, 0));
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(0, 0, ir * 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

export function drawAnimeCloseup(ctx: CanvasRenderingContext2D, spec: CloseupSpec): void {
  const isSukuna = spec.character === 'sukuna';
  const isGojo = spec.character === 'gojo' || (!isSukuna && spec.character !== 'custom');
  const scale = spec.scale * (1 + spec.beatPulse * 0.03);
  const breathY = Math.sin(spec.t * 2.2) * 5;
  const hairWave = Math.sin(spec.t * 5.2) * 6;

  ctx.save();
  ctx.translate(spec.x, spec.y + breathY);
  ctx.scale(scale * (spec.facing === 'left' ? -1 : 1), scale);
  ctx.globalAlpha *= spec.opacity;

  // Atmospheric aura backlight halo behind head
  if (spec.aura > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const haloR = 340 + spec.beatPulse * 55;
    const halo = ctx.createRadialGradient(0, -20, 40, 0, -20, haloR);
    halo.addColorStop(0, withAlpha(spec.accent, 0.45 * spec.aura));
    halo.addColorStop(0.45, withAlpha(spec.secondary, 0.22 * spec.aura));
    halo.addColorStop(1, withAlpha(spec.accent, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -20, haloR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Dark anime high-collar jacket & shoulders (sleek Jujutsu silhouette)
  ctx.fillStyle = isSukuna ? '#19080c' : '#080c16';
  ctx.beginPath();
  ctx.moveTo(-250, 290);
  ctx.quadraticCurveTo(-185, 165, -110, 128);
  ctx.lineTo(-68, 92);
  ctx.quadraticCurveTo(0, 122, 68, 92);
  ctx.lineTo(110, 128);
  ctx.quadraticCurveTo(185, 165, 250, 290);
  ctx.closePath();
  ctx.fill();

  // Inner collar fold shadow & crisp glowing rim highlight
  ctx.strokeStyle = isSukuna ? '#090305' : '#04060c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-68, 92);
  ctx.lineTo(-56, 178);
  ctx.lineTo(0, 210);
  ctx.lineTo(56, 178);
  ctx.lineTo(68, 92);
  ctx.stroke();

  ctx.strokeStyle = withAlpha(spec.accent, 0.8);
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-195, 200);
  ctx.quadraticCurveTo(-150, 148, -68, 92);
  ctx.moveTo(195, 200);
  ctx.quadraticCurveTo(150, 148, 68, 92);
  ctx.stroke();

  // Neck + crisp sculpted chin shadow
  ctx.fillStyle = spec.skin;
  ctx.fillRect(-42, 68, 84, 96);
  const neckShadow = ctx.createLinearGradient(0, 68, 0, 152);
  neckShadow.addColorStop(0, 'rgba(8, 10, 22, 0.86)');
  neckShadow.addColorStop(0.55, 'rgba(8, 10, 22, 0.45)');
  neckShadow.addColorStop(1, 'rgba(8, 10, 22, 0.0)');
  ctx.fillStyle = neckShadow;
  ctx.beginPath();
  ctx.moveTo(-44, 68);
  ctx.lineTo(44, 68);
  ctx.lineTo(36, 134);
  ctx.lineTo(0, 154);
  ctx.lineTo(-36, 134);
  ctx.closePath();
  ctx.fill();

  // Back sleek anime hair mass: sharp concave-tapered locks sweeping UP and RIGHT (NOT cloud lobes, NOT radial starburst)
  const backHair = ctx.createLinearGradient(0, -270, 0, 50);
  if (isSukuna) {
    backHair.addColorStop(0, '#3f121e');
    backHair.addColorStop(0.55, '#19080e');
    backHair.addColorStop(1, '#080205');
  } else {
    backHair.addColorStop(0, '#ffffff');
    backHair.addColorStop(0.55, '#cbd5e1');
    backHair.addColorStop(1, '#64748b');
  }
  ctx.fillStyle = backHair;
  ctx.strokeStyle = '#07090f';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'miter';
  ctx.miterLimit = 6;
  ctx.beginPath();
  // Start left cheek tuck
  ctx.moveTo(-104, 52);
  ctx.quadraticCurveTo(-136, -6, -124, -68);
  // Left sharp swept lock
  ctx.lineTo(-152 - hairWave * 0.25, -88);
  ctx.quadraticCurveTo(-134, -108, -126, -134);
  // Upper-left sleek diagonal crest
  ctx.lineTo(-156 - hairWave * 0.2, -172);
  ctx.quadraticCurveTo(-124, -178, -108, -198);
  // High-left swept spike
  ctx.lineTo(-114 - hairWave * 0.3, -242);
  ctx.quadraticCurveTo(-76, -214, -56, -222);
  // Center dominant swept-back crown peak
  ctx.lineTo(-28 + hairWave * 0.2, -264);
  ctx.quadraticCurveTo(2, -226, 28, -228);
  // Upper-right sharp tuft
  ctx.lineTo(74 + hairWave * 0.25, -262);
  ctx.quadraticCurveTo(86, -214, 102, -206);
  // Right sharp side flare
  ctx.lineTo(154 + hairWave * 0.2, -194);
  ctx.quadraticCurveTo(136, -162, 130, -142);
  // Lower-right flick
  ctx.lineTo(156 + hairWave * 0.25, -106);
  ctx.quadraticCurveTo(132, -84, 126, -64);
  ctx.quadraticCurveTo(136, -4, 104, 52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sharp V-chiseled anime jawline contour
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-108, -86);
  ctx.quadraticCurveTo(-110, 14, -84, 58);
  ctx.quadraticCurveTo(-40, 108, 0, 126);
  ctx.quadraticCurveTo(40, 108, 84, 58);
  ctx.quadraticCurveTo(110, 14, 108, -86);
  ctx.quadraticCurveTo(106, -162, 0, -166);
  ctx.quadraticCurveTo(-106, -162, -108, -86);
  ctx.closePath();

  const skinGrad = ctx.createLinearGradient(-105, -120, 105, 110);
  skinGrad.addColorStop(0, isSukuna ? '#d9b1a2' : '#fdf0e8');
  skinGrad.addColorStop(0.58, spec.skin);
  skinGrad.addColorStop(1, isSukuna ? '#996a5d' : '#c9bccd');
  ctx.fillStyle = skinGrad;
  ctx.fill();
  ctx.clip();

  // Natural angled cel-shadow across left brow, cheek, and jawline (no dead-vertical split!)
  ctx.fillStyle = isSukuna ? 'rgba(26, 4, 10, 0.42)' : 'rgba(14, 24, 56, 0.34)';
  ctx.beginPath();
  ctx.moveTo(-125, -175);
  ctx.lineTo(120, -175);
  ctx.lineTo(120, -82);
  ctx.quadraticCurveTo(20, -58, -32, -26);
  ctx.quadraticCurveTo(-78, 12, -46, 56);
  ctx.quadraticCurveTo(-16, 94, 12, 140);
  ctx.lineTo(-125, 140);
  ctx.closePath();
  ctx.fill();

  // Dramatic colored rim light grazing right cheekbone and temple
  const bounce = ctx.createLinearGradient(112, -30, 32, 26);
  bounce.addColorStop(0, withAlpha(spec.accent, 0.62));
  bounce.addColorStop(0.55, withAlpha(spec.accent, 0.16));
  bounce.addColorStop(1, withAlpha(spec.accent, 0));
  ctx.fillStyle = bounce;
  ctx.fillRect(10, -170, 115, 310);

  // Sukuna iconic black cursed markings + twin lower eyes
  if (isSukuna || spec.marks) {
    ctx.fillStyle = '#090608';
    // Forehead crest
    ctx.beginPath();
    ctx.moveTo(-36, -96);
    ctx.quadraticCurveTo(0, -84, 36, -96);
    ctx.lineTo(24, -80);
    ctx.lineTo(0, -68);
    ctx.lineTo(-24, -80);
    ctx.closePath();
    ctx.fill();

    // Nose bridge curved bar
    ctx.beginPath();
    ctx.ellipse(0, -22, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-16, -23, 32, 3);

    // Cheek jagged claw bands
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.beginPath();
      ctx.moveTo(22, 16);
      ctx.quadraticCurveTo(60, 20, 108, 4);
      ctx.lineTo(110, 16);
      ctx.quadraticCurveTo(62, 30, 22, 24);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(40, 42);
      ctx.quadraticCurveTo(72, 46, 104, 32);
      ctx.lineTo(104, 42);
      ctx.quadraticCurveTo(70, 54, 40, 48);
      ctx.closePath();
      ctx.fill();

      // Secondary menacing crimson under-eye
      ctx.beginPath();
      ctx.moveTo(28, 3);
      ctx.quadraticCurveTo(50, -5, 72, 5);
      ctx.quadraticCurveTo(50, 12, 28, 3);
      ctx.fillStyle = '#090507';
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(50, 3, 8, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Intense glowing anime eyes (slightly narrower & closer for sharper mature proportions)
  const irisCol = isSukuna ? '#ef4444' : spec.accent;
  const pupilCol = isSukuna ? '#0a0204' : '#0284c7';
  const eyeGlow = clamp(spec.intensity * 0.65 + spec.beatPulse * 0.55, 0, 1.35);
  drawDetailedAnimeEye(ctx, -45, -34, 54, 29, irisCol, pupilCol, isGojo, 1, spec.t, eyeGlow);
  drawDetailedAnimeEye(ctx, 45, -34, 54, 29, irisCol, pupilCol, isGojo, -1, spec.t, eyeGlow);

  // Expressive sculpted anime eyebrows
  ctx.strokeStyle = isSukuna ? '#090608' : '#e2e8f0';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  const browDrop = spec.mood === 'fierce' ? 11 : spec.mood === 'smirk' ? 5 : 2;
  ctx.beginPath();
  ctx.moveTo(-80, -58 - browDrop * 0.3);
  ctx.quadraticCurveTo(-46, -68 + browDrop * 0.25, -16, -54 + browDrop);
  ctx.moveTo(80, -58 - browDrop * 0.3);
  ctx.quadraticCurveTo(46, -68 + browDrop * 0.25, 16, -54 + browDrop);
  ctx.stroke();

  // Subtle sharp anime nose ridge & nostril shadow
  ctx.strokeStyle = isSukuna ? 'rgba(40, 10, 16, 0.72)' : 'rgba(20, 28, 48, 0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(4, -14);
  ctx.lineTo(10, 26);
  ctx.lineTo(0, 32);
  ctx.stroke();

  // Subtle anime mouth / confident smirk
  ctx.strokeStyle = '#110b10';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  if (spec.mood === 'smirk' || isSukuna) {
    ctx.beginPath();
    ctx.moveTo(-24, 68);
    ctx.quadraticCurveTo(4, 76, 30, 58);
    ctx.stroke();
    if (isSukuna) {
      ctx.fillStyle = '#fff7f7';
      ctx.beginPath();
      ctx.moveTo(-16, 69);
      ctx.quadraticCurveTo(6, 74, 23, 62);
      ctx.quadraticCurveTo(5, 67, -16, 69);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(-18, 68);
    ctx.quadraticCurveTo(0, 66, 20, 65);
    ctx.stroke();
  }

  ctx.restore(); // face clip

  // Crisp outer jawline ink line
  ctx.strokeStyle = '#07090f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-108, -86);
  ctx.quadraticCurveTo(-110, 14, -84, 58);
  ctx.quadraticCurveTo(-40, 108, 0, 126);
  ctx.quadraticCurveTo(40, 108, 84, 58);
  ctx.quadraticCurveTo(110, 14, 108, -86);
  ctx.stroke();

  // Seamless overlapping upper hair cap + tapered asymmetrical anime bangs
  const bangGrad = ctx.createLinearGradient(0, -215, 0, 12);
  if (isSukuna) {
    bangGrad.addColorStop(0, '#090609');
    bangGrad.addColorStop(0.55, '#2a1019');
    bangGrad.addColorStop(1, '#751f33');
  } else {
    bangGrad.addColorStop(0, '#f8fafc');
    bangGrad.addColorStop(0.58, '#e2e8f0');
    bangGrad.addColorStop(1, '#94a3b8');
  }
  ctx.fillStyle = bangGrad;
  ctx.strokeStyle = '#07090f';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';

  // Continuous hairline silhouette sweeping across forehead into sharp asymmetrical tips
  ctx.beginPath();
  ctx.moveTo(-124, -142);
  ctx.quadraticCurveTo(-110, -214, 0, -220);
  ctx.quadraticCurveTo(110, -214, 124, -142);
  // Right temple curving strand
  ctx.quadraticCurveTo(132, -52, 98, 36 - hairWave * 0.2);
  ctx.quadraticCurveTo(106, -34, 88, -82);
  // Outer-right brow tip
  ctx.quadraticCurveTo(86, -54, 68, -42 + hairWave * 0.25);
  ctx.quadraticCurveTo(64, -76, 52, -108);
  // Right-center strand grazing nose bridge
  ctx.quadraticCurveTo(44, -68, 22, -46 - hairWave * 0.2);
  ctx.quadraticCurveTo(18, -86, 12, -112);
  // Iconic center tapered lock dipping between eyes
  ctx.quadraticCurveTo(2, -62, -14, -30 + hairWave * 0.3);
  ctx.quadraticCurveTo(-18, -78, -26, -112);
  // Left-center swept strand
  ctx.quadraticCurveTo(-40, -76, -58, -48 + hairWave * 0.25);
  ctx.quadraticCurveTo(-62, -80, -72, -108);
  // Outer-left brow tip
  ctx.quadraticCurveTo(-84, -66, -92, -46 - hairWave * 0.2);
  ctx.quadraticCurveTo(-96, -72, -98, -82);
  // Left temple curving strand
  ctx.quadraticCurveTo(-106, -34, -98, 36 + hairWave * 0.2);
  ctx.quadraticCurveTo(-132, -52, -124, -142);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp subtle inner strand ink splits (only top half, so no picket-fence lines!)
  ctx.strokeStyle = isSukuna ? 'rgba(10, 4, 8, 0.72)' : 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-48, -196); ctx.quadraticCurveTo(-44, -152, -26, -112);
  ctx.moveTo(8, -206); ctx.quadraticCurveTo(10, -158, 12, -112);
  ctx.moveTo(56, -194); ctx.quadraticCurveTo(56, -150, 52, -108);
  ctx.stroke();

  // Sharp glowing crown highlight edge
  ctx.strokeStyle = withAlpha(spec.accent, 0.78);
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-114 - hairWave * 0.3, -242);
  ctx.quadraticCurveTo(-76, -214, -56, -222);
  ctx.lineTo(-28 + hairWave * 0.2, -264);
  ctx.quadraticCurveTo(2, -226, 28, -228);
  ctx.lineTo(74 + hairWave * 0.25, -262);
  ctx.stroke();

  // Optional Gojo black blindfold strip
  if (spec.blindfold) {
    ctx.fillStyle = '#07090f';
    ctx.beginPath();
    ctx.moveTo(-116, -62);
    ctx.lineTo(116, -66);
    ctx.lineTo(112, -10);
    ctx.lineTo(-112, -6);
    ctx.closePath();
    ctx.fill();
  }

  // Rising cursed energy wisps around silhouette
  if (spec.aura > 0.1) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rng = mulberry32(42);
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const life = ((spec.t * 0.9 + i * 0.13) % 1);
      const wx = side * (120 + rng() * 90) + Math.sin(spec.t * 6 + i) * 14;
      const wy = 160 - life * 400;
      const wr = (1 - life) * (12 + rng() * 14) * spec.aura;
      const wg = ctx.createRadialGradient(wx, wy, 0, wx, wy, Math.max(2, wr * 1.8));
      wg.addColorStop(0, '#ffffff');
      wg.addColorStop(0.35, withAlpha(spec.accent, 0.85));
      wg.addColorStop(1, withAlpha(spec.accent, 0));
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(wx, wy, wr * 0.65, wr * 1.6, side * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

export function drawSplitFace(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  leftColor: string,
  rightColor: string,
  t: number,
  beatPulse: number,
  opacity: number
): void {
  ctx.save();
  ctx.globalAlpha *= opacity;

  const splitTop = w * 0.52 + Math.sin(t * 2.5) * 12;
  const splitBot = w * 0.46 - Math.sin(t * 2.5) * 12;

  // Build jagged manga split seam
  const seam: Array<[number, number]> = [];
  const segs = 9;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const base = lerp(splitTop, splitBot, u);
    const jitter = i === 0 || i === segs ? 0 : Math.sin(i * 4.7 + Math.floor(t * 8) * 1.3) * 14;
    seam.push([base + jitter, u * h]);
  }

  // Left half: Sukuna crimson domain side
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  seam.forEach(([sx, sy]) => ctx.lineTo(sx, sy));
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.clip();

  const lbg = ctx.createRadialGradient(w * 0.3, h * 0.5, 40, w * 0.3, h * 0.5, w * 0.55);
  lbg.addColorStop(0, withAlpha(leftColor, 0.55));
  lbg.addColorStop(0.55, '#1d050a');
  lbg.addColorStop(1, '#070204');
  ctx.fillStyle = lbg;
  ctx.fillRect(0, 0, w, h);

  drawAnimeCloseup(ctx, {
    character: 'sukuna',
    x: w * 0.49,
    y: h * 0.56,
    scale: Math.min(w, h) / 410,
    facing: 'right',
    accent: leftColor,
    secondary: '#7f1d1d',
    hair: '#14090d',
    skin: '#d2aba0',
    bgTint: '#160408',
    aura: 1.25,
    intensity: 1.2,
    t,
    beatPulse,
    mood: 'smirk',
    blindfold: false,
    marks: true,
    opacity: 1,
  });
  ctx.restore();

  // Right half: Gojo Six Eyes cyan void side
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w, 0);
  seam.forEach(([sx, sy]) => ctx.lineTo(sx, sy));
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.clip();

  const rbg = ctx.createRadialGradient(w * 0.7, h * 0.5, 40, w * 0.7, h * 0.5, w * 0.55);
  rbg.addColorStop(0, withAlpha(rightColor, 0.52));
  rbg.addColorStop(0.55, '#07142b');
  rbg.addColorStop(1, '#03060f');
  ctx.fillStyle = rbg;
  ctx.fillRect(0, 0, w, h);

  drawAnimeCloseup(ctx, {
    character: 'gojo',
    x: w * 0.51,
    y: h * 0.56,
    scale: Math.min(w, h) / 410,
    facing: 'right',
    accent: rightColor,
    secondary: '#a855f7',
    hair: '#f8fafc',
    skin: '#f6e7df',
    bgTint: '#040a18',
    aura: 1.25,
    intensity: 1.3,
    t,
    beatPulse,
    mood: 'calm',
    blindfold: false,
    marks: false,
    opacity: 1,
  });
  ctx.restore();

  // Blazing jagged ink + plasma seam divider
  ctx.save();
  ctx.shadowBlur = 24 + beatPulse * 18;
  ctx.shadowColor = '#a855f7';
  ctx.strokeStyle = '#07080d';
  ctx.lineWidth = 10;
  ctx.beginPath();
  seam.forEach(([sx, sy], i) => (i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy)));
  ctx.stroke();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 3.2 + beatPulse * 2;
  ctx.beginPath();
  seam.forEach(([sx, sy], i) => (i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy)));
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * True 3D perspective skyscraper canyon fly-through (Shibuya / Shinjuku battle corridor).
 */
export function drawCity3D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  skyTop: string,
  skyBottom: string,
  accent: string,
  towerColor: string,
  speed: number,
  ruins: boolean,
  tiltDeg: number,
  t: number
): void {
  ctx.save();
  const vpX = w * 0.5 + Math.sin(t * 0.7) * 28;
  const vpY = h * 0.44 + Math.cos(t * 0.5) * 14;

  // Atmospheric dramatic sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.75);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(0.65, skyBottom);
  sky.addColorStop(1, withAlpha(accent, 0.75));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Subtle glowing clouds / horizon energy haze
  const haze = ctx.createRadialGradient(vpX, vpY, 20, vpX, vpY, Math.max(w, h) * 0.65);
  haze.addColorStop(0, withAlpha(accent, 0.55));
  haze.addColorStop(0.4, withAlpha(skyBottom, 0.25));
  haze.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, w, h);

  // Optional camera tilt around vanishing point
  ctx.translate(vpX, vpY);
  ctx.rotate((tiltDeg * Math.PI) / 180);
  ctx.translate(-vpX, -vpY);

  // Dark asphalt street floor plane
  const floor = ctx.createLinearGradient(0, vpY, 0, h);
  floor.addColorStop(0, withAlpha(accent, 0.22));
  floor.addColorStop(0.25, '#090b12');
  floor.addColorStop(1, '#04050a');
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(vpX - w * 0.08, vpY);
  ctx.lineTo(vpX + w * 0.08, vpY);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Perspective road lane markings rushing forward
  const laneCount = 12;
  ctx.strokeStyle = withAlpha(accent, 0.42);
  for (let i = 0; i < laneCount; i++) {
    const z = (((i / laneCount) - t * speed * 0.28) % 1 + 1) % 1;
    const p1 = Math.pow(z, 2.2);
    const p2 = Math.pow(Math.min(1, z + 0.05), 2.2);
    const y1 = lerp(vpY, h, p1);
    const y2 = lerp(vpY, h, p2);
    ctx.lineWidth = Math.max(1, p1 * 5);
    ctx.beginPath();
    ctx.moveTo(vpX, y1);
    ctx.lineTo(vpX, y2);
    ctx.stroke();
  }

  // Render rows of towering glass skyscrapers sorted back-to-front
  const depthSlices = 14;
  const rngBase = mulberry32(2026);
  const bHeights = Array.from({ length: depthSlices * 2 }, () => 0.65 + rngBase() * 0.85);
  const bWidths = Array.from({ length: depthSlices * 2 }, () => 0.14 + rngBase() * 0.12);

  for (let i = depthSlices - 1; i >= 0; i--) {
    const zRaw = (((i / depthSlices) + (t * speed * 0.22)) % 1 + 1) % 1;
    const z = 1 - zRaw; // 0 = far, 1 = close
    const depthScale = Math.pow(1 - z * 0.92, 1.35);
    const inv = 1 / Math.max(0.08, 1 - z * 0.88);
    const fogAmt = clamp(1 - z * 0.88, 0.08, 0.95);

    for (const side of [-1, 1]) {
      const idx = i * 2 + (side < 0 ? 0 : 1);
      const bw = bWidths[idx] * w * inv * 0.24;
      const bh = bHeights[idx] * h * inv * 0.38;
      const bx = vpX + side * (w * 0.12 * inv + bw * 0.55);
      const groundY = vpY + h * 0.085 * inv;
      const topY = groundY - bh;

      // Tower main facade
      const xLeft = side < 0 ? bx - bw : bx;
      const alpha = clamp(0.95 - depthScale * 0.15, 0.25, 1);

      ctx.save();
      ctx.globalAlpha = alpha;
      const faceGrad = ctx.createLinearGradient(xLeft, topY, xLeft + bw, groundY);
      faceGrad.addColorStop(0, towerColor);
      faceGrad.addColorStop(1, '#07090f');
      ctx.fillStyle = faceGrad;
      ctx.fillRect(xLeft, topY, bw, groundY - topY);

      // Perspective inner canyon wall
      const innerX = side < 0 ? xLeft + bw : xLeft;
      const backDepth = 0.72;
      const backX = vpX + (innerX - vpX) * backDepth;
      const backGround = vpY + (groundY - vpY) * backDepth;
      const backTop = vpY + (topY - vpY) * backDepth;

      ctx.fillStyle = withAlpha(towerColor, 0.72);
      ctx.beginPath();
      ctx.moveTo(innerX, topY);
      ctx.lineTo(backX, backTop);
      ctx.lineTo(backX, backGround);
      ctx.lineTo(innerX, groundY);
      ctx.closePath();
      ctx.fill();

      // Lit glass window grid on front & perspective side wall
      const cols = Math.max(2, Math.round(bw / 22));
      const rows = Math.max(4, Math.round((groundY - topY) / 20));
      const winRng = mulberry32(idx * 91 + 7);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const lit = winRng() > 0.62;
          if (!lit) continue;
          const wx = xLeft + (c + 0.22) * (bw / cols);
          const wy = topY + (r + 0.25) * ((groundY - topY) / rows);
          const ww = (bw / cols) * 0.56;
          const wh = ((groundY - topY) / rows) * 0.44;
          ctx.fillStyle = winRng() > 0.7 ? withAlpha(accent, 0.75 * (1 - fogAmt * 0.5)) : withAlpha('#e2e8f0', 0.35 * (1 - fogAmt * 0.5));
          ctx.fillRect(wx, wy, ww, wh);
        }
      }

      // Dramatic glowing accent rim along skyscraper inner edge
      ctx.strokeStyle = withAlpha(accent, clamp(0.65 - fogAmt * 0.35, 0.15, 0.8));
      ctx.lineWidth = Math.max(1, inv * 0.85);
      ctx.beginPath();
      ctx.moveTo(innerX, topY);
      ctx.lineTo(innerX, groundY);
      ctx.stroke();

      ctx.restore();
    }
  }

  // Optional airborne shattered concrete slabs rushing past camera
  if (ruins) {
    const rRng = mulberry32(99);
    for (let i = 0; i < 24; i++) {
      const z = (((rRng() + t * speed * 0.35) % 1) + 1) % 1;
      const sc = 0.25 + z * z * 2.2;
      const ang = rRng() * Math.PI * 2;
      const dist = (0.14 + rRng() * 0.48) * Math.max(w, h) * z;
      const rx = vpX + Math.cos(ang) * dist;
      const ry = vpY + Math.sin(ang) * dist * 0.7;
      const sz = (8 + rRng() * 14) * sc;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(rRng() * 6 + t * (1 + rRng() * 2));
      ctx.fillStyle = '#181c28';
      ctx.strokeStyle = withAlpha(accent, 0.55);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-sz, -sz * 0.45);
      ctx.lineTo(sz * 0.3, -sz * 0.85);
      ctx.lineTo(sz, 0);
      ctx.lineTo(sz * 0.2, sz * 0.75);
      ctx.lineTo(-sz * 0.8, sz * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * True 3D matrix-projected rotating Prison Cube with glowing eyes on each face.
 */
export function drawCube3D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  accent: string,
  t: number,
  spinSpeed: number,
  eyes: boolean
): void {
  const rx = t * spinSpeed * 0.65 + 0.4;
  const ry = t * spinSpeed * 0.95 + 0.6;
  const rz = t * spinSpeed * 0.32;

  const verts: Array<[number, number, number]> = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
  ];

  const rot = ([vx, vy, vz]: [number, number, number]) => {
    // Rotate X
    const y1 = vy * Math.cos(rx) - vz * Math.sin(rx);
    const z1 = vy * Math.sin(rx) + vz * Math.cos(rx);
    // Rotate Y
    const x2 = vx * Math.cos(ry) + z1 * Math.sin(ry);
    const z2 = -vx * Math.sin(ry) + z1 * Math.cos(ry);
    // Rotate Z
    const x3 = x2 * Math.cos(rz) - y1 * Math.sin(rz);
    const y3 = x2 * Math.sin(rz) + y1 * Math.cos(rz);
    const persp = 3.8 / (3.8 - z2 * 0.95);
    return { x: x3 * size * persp, y: y3 * size * persp, z: z2 };
  };

  const proj = verts.map(rot);
  const faces = [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
    [0, 3, 7, 4],
    [1, 2, 6, 5],
  ];

  // Painter's depth sort
  const sorted = faces
    .map((f, idx) => ({
      f,
      idx,
      avgZ: f.reduce((sum, vi) => sum + proj[vi].z, 0) / 4,
    }))
    .sort((a, b) => a.avgZ - b.avgZ);

  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2.1) * 14);

  // Outer energy glow halo
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const halo = ctx.createRadialGradient(0, 0, size * 0.3, 0, 0, size * 2.4);
  halo.addColorStop(0, withAlpha(accent, 0.52));
  halo.addColorStop(0.5, withAlpha(color, 0.25));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, size * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  for (const { f, idx, avgZ } of sorted) {
    if (avgZ < -0.3) continue; // skip far hidden faces
    const pts = f.map((vi) => proj[vi]);
    const shade = clamp(0.45 + avgZ * 0.38, 0.25, 1);

    ctx.beginPath();
    pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.closePath();

    const cxFace = pts.reduce((s, p) => s + p.x, 0) / 4;
    const cyFace = pts.reduce((s, p) => s + p.y, 0) / 4;
    const fg = ctx.createRadialGradient(cxFace, cyFace, 2, cxFace, cyFace, size * 1.1);
    fg.addColorStop(0, withAlpha(accent, 0.45 * shade));
    fg.addColorStop(1, withAlpha(color, 0.96));
    ctx.fillStyle = fg;
    ctx.fill();

    ctx.strokeStyle = '#07040e';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.strokeStyle = withAlpha(accent, 0.85 * shade);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Eerie glowing anime eye on visible cube faces
    if (eyes && avgZ > 0.05) {
      const eyeW = size * 0.62 * clamp(avgZ + 0.35, 0.4, 1);
      const eyeH = size * 0.36 * clamp(avgZ + 0.35, 0.4, 1);
      ctx.save();
      ctx.translate(cxFace, cyFace);
      ctx.rotate(Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x));
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(0, 0, eyeW * 0.55, eyeH * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#090411';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.fillStyle = idx % 2 === 0 ? '#060312' : accent;
      ctx.beginPath();
      ctx.arc(Math.sin(t * 2 + idx) * eyeW * 0.08, 0, eyeH * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-eyeH * 0.14, -eyeH * 0.14, eyeH * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * 3D-tilted spinning 8-spoked Dharma / Mahoraga Adaptation Wheel.
 */
export function drawDharmaWheel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  tilt: number,
  color: string,
  spokes: number,
  spin: number,
  glow: number,
  t: number
): void {
  const n = Math.max(4, Math.min(12, Math.round(spokes)));
  const flatY = clamp(Math.cos((tilt * Math.PI) / 180), 0.18, 1);
  const rot = t * spin;

  ctx.save();
  ctx.translate(x, y);

  // Sacred golden aura bloom
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius * 1.9);
  g.addColorStop(0, withAlpha(color, 0.48 * glow));
  g.addColorStop(0.5, withAlpha(color, 0.18 * glow));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.9, radius * 1.9 * flatY + 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.scale(1, flatY);

  // Outer thick beveled metallic ring
  ctx.shadowBlur = 24 * glow;
  ctx.shadowColor = color;
  ctx.strokeStyle = '#1c1204';
  ctx.lineWidth = Math.max(12, radius * 0.13);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(7, radius * 0.085);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = Math.max(2, radius * 0.025);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.88, -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.stroke();

  // Radial spokes + orbiting adaptation knobs
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    const ix = Math.cos(a) * radius * 0.18;
    const iy = Math.sin(a) * radius * 0.18;
    const ox = Math.cos(a) * radius * 1.04;
    const oy = Math.sin(a) * radius * 1.04;

    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(5, radius * 0.055);
    ctx.beginPath();
    ctx.moveTo(ix, iy);
    ctx.lineTo(ox, oy);
    ctx.stroke();

    // Knobs (unscaled vertically so spheres stay round!)
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(1, 1 / flatY);
    const kr = Math.max(8, radius * 0.12);
    const kg = ctx.createRadialGradient(-kr * 0.3, -kr * 0.3, 1, 0, 0, kr);
    kg.addColorStop(0, '#fffdf0');
    kg.addColorStop(0.55, color);
    kg.addColorStop(1, '#451a03');
    ctx.fillStyle = kg;
    ctx.beginPath();
    ctx.arc(0, 0, kr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#140c02';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Center hub ring
  ctx.fillStyle = '#291705';
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(5, radius * 0.055);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Monumental demonic Malevolent Shrine silhouette with curved pagoda roofs & glowing fanged maw.
 */
export function drawMalevolentShrine(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  accent: string,
  dark: string,
  scale: number,
  t: number
): void {
  ctx.save();
  // Blood-red radial sky backdrop
  const bg = ctx.createRadialGradient(cx, cy - 60 * scale, 20, cx, cy, Math.max(w, h) * 0.85);
  bg.addColorStop(0, withAlpha(accent, 0.72));
  bg.addColorStop(0.38, dark);
  bg.addColorStop(1, '#050103');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Massive crimson eclipse moon behind shrine
  ctx.save();
  ctx.shadowBlur = 50;
  ctx.shadowColor = accent;
  ctx.fillStyle = '#090204';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy - 110 * scale, 220 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.translate(cx, cy + 120 * scale);
  ctx.scale(scale, scale);

  // Reflective blood-water floor
  const floor = ctx.createLinearGradient(0, 0, 0, 320);
  floor.addColorStop(0, withAlpha(accent, 0.48));
  floor.addColorStop(0.3, '#170407');
  floor.addColorStop(1, '#030102');
  ctx.fillStyle = floor;
  ctx.fillRect(-w, 0, w * 2, 400);

  // Stone platform stairs
  ctx.fillStyle = '#0e0406';
  for (let s = 0; s < 5; s++) {
    ctx.fillRect(-260 - s * 26, -12 + s * 10, 520 + s * 52, 11);
  }

  // Main shrine dark walls
  ctx.fillStyle = '#090204';
  ctx.fillRect(-210, -210, 420, 205);

  // Outer carved pillars
  for (const px of [-205, -145, 115, 175]) {
    ctx.fillStyle = '#120508';
    ctx.fillRect(px, -215, 30, 210);
    ctx.strokeStyle = withAlpha(accent, 0.42);
    ctx.lineWidth = 2;
    ctx.strokeRect(px, -215, 30, 210);
  }

  // Glowing demonic monster mouth doorway in center
  const pulse = 0.85 + Math.sin(t * 5) * 0.15;
  const maw = ctx.createRadialGradient(0, -100, 10, 0, -100, 130);
  maw.addColorStop(0, '#fff1f2');
  maw.addColorStop(0.28, accent);
  maw.addColorStop(0.75, '#450a0a');
  maw.addColorStop(1, '#090204');
  ctx.fillStyle = maw;
  ctx.beginPath();
  ctx.ellipse(0, -100, 112 * pulse, 82, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sharp demonic fangs lining top & bottom of maw
  ctx.fillStyle = '#080203';
  for (let i = -4; i <= 4; i++) {
    const fx = i * 24;
    const flen = 34 + (4 - Math.abs(i)) * 8;
    // Upper fang
    ctx.beginPath();
    ctx.moveTo(fx - 12, -182);
    ctx.lineTo(fx, -182 + flen);
    ctx.lineTo(fx + 12, -182);
    ctx.closePath();
    ctx.fill();
    // Lower fang
    ctx.beginPath();
    ctx.moveTo(fx - 12, -18);
    ctx.lineTo(fx, -18 - flen * 0.72);
    ctx.lineTo(fx + 12, -18);
    ctx.closePath();
    ctx.fill();
  }

  // Two sweeping upturned pagoda roofs
  const drawRoof = (yOff: number, halfW: number, roofH: number) => {
    ctx.fillStyle = '#080203';
    ctx.strokeStyle = withAlpha(accent, 0.75);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-halfW - 40, yOff - 28);
    ctx.quadraticCurveTo(-halfW * 0.5, yOff + roofH * 0.25, 0, yOff - roofH);
    ctx.quadraticCurveTo(halfW * 0.5, yOff + roofH * 0.25, halfW + 40, yOff - 28);
    ctx.lineTo(halfW + 18, yOff + 18);
    ctx.quadraticCurveTo(0, yOff - 8, -halfW - 18, yOff + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  drawRoof(-195, 315, 78);
  drawRoof(-268, 230, 88);

  // Curved horns crowning the shrine roof
  ctx.fillStyle = '#080203';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 65, -310);
    ctx.quadraticCurveTo(s * 115, -395, s * 155, -355);
    ctx.quadraticCurveTo(s * 105, -360, s * 86, -295);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Iconic Hollow Purple convergence: Red + Blue spiraling orbs merging into a violent violet singularity.
 */
export function drawHollowPurpleVortex(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  progress: number,
  t: number
): void {
  const p = clamp(progress, 0, 1);
  ctx.save();
  ctx.translate(x, y);

  // Intense violet screen glow
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const aura = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 3.8);
  aura.addColorStop(0, '#ffffff');
  aura.addColorStop(0.18, 'rgba(216, 180, 254, 0.95)');
  aura.addColorStop(0.45, 'rgba(168, 85, 247, 0.58)');
  aura.addColorStop(0.75, 'rgba(126, 34, 206, 0.22)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Spiraling Red & Blue pre-merge orbs before p = 0.65
  if (p < 0.72) {
    const mergeK = clamp(p / 0.68, 0, 1);
    const orbitR = lerp(radius * 2.8, 0, applyEase('inCubic', mergeK));
    const ang = t * 5.2 + mergeK * 7;

    const drawSubOrb = (ox: number, oy: number, col: string, core: string) => {
      const r = radius * 0.62 * (1 - mergeK * 0.35);
      const og = ctx.createRadialGradient(ox, oy, 2, ox, oy, r * 2.4);
      og.addColorStop(0, '#ffffff');
      og.addColorStop(0.3, core);
      og.addColorStop(0.65, withAlpha(col, 0.7));
      og.addColorStop(1, withAlpha(col, 0));
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(ox, oy, r * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    drawSubOrb(Math.cos(ang) * orbitR, Math.sin(ang) * orbitR * 0.55, '#ef4444', '#fecaca');
    drawSubOrb(Math.cos(ang + Math.PI) * orbitR, Math.sin(ang + Math.PI) * orbitR * 0.55, '#38bdf8', '#e0f2fe');
  }

  // Swirling gravitational accretion streaks
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 16; i++) {
    const a = t * (3.2 + (i % 3) * 0.9) + (i / 16) * Math.PI * 2;
    const rx = radius * (1.15 + (i % 4) * 0.48);
    const ry = rx * (0.28 + (i % 3) * 0.14);
    ctx.strokeStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#c084fc' : '#60a5fa';
    ctx.lineWidth = Math.max(2, radius * 0.05);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, a, 0, Math.PI * 1.15);
    ctx.stroke();
  }
  ctx.restore();

  // Dark event horizon singularity core + blinding white halo ring
  const coreScale = lerp(0.55, 1.18, applyEase('outExpo', p));
  const cr = radius * coreScale;
  ctx.save();
  ctx.shadowBlur = 42;
  ctx.shadowColor = '#a855f7';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(5, cr * 0.12);
  ctx.beginPath();
  ctx.arc(0, 0, cr, 0, Math.PI * 2);
  ctx.stroke();

  const innerCore = ctx.createRadialGradient(0, 0, cr * 0.05, 0, 0, cr * 0.96);
  innerCore.addColorStop(0, '#090212');
  innerCore.addColorStop(0.55, '#1e0638');
  innerCore.addColorStop(0.85, '#9333ea');
  innerCore.addColorStop(1, '#f3e8ff');
  ctx.fillStyle = innerCore;
  ctx.beginPath();
  ctx.arc(0, 0, cr * 0.96, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/**
 * Bold cel-shaded multi-lobed anime explosion smoke plumes with crisp dark ink outlines.
 */
export function drawCelSmoke(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  shadowColor: string,
  accent: string,
  count: number,
  seed: number,
  progress: number
): void {
  const rng = mulberry32(seed);
  const spread = 0.65 + applyEase('outExpo', clamp(progress, 0, 1)) * 0.7;
  ctx.save();
  ctx.translate(x, y);

  const puffs: Array<{ px: number; py: number; r: number }> = [];
  // Billowing tight core cluster + rising rim lobes so silhouettes fuse naturally
  const total = Math.max(count, 18);
  for (let i = 0; i < total; i++) {
    const a = (i / total) * Math.PI * 2 + (rng() - 0.5) * 0.45;
    const ring = i < total * 0.45 ? rng() * 0.35 : 0.25 + rng() * 0.52;
    const d = size * ring * spread;
    puffs.push({
      px: Math.cos(a) * d * 1.15,
      py: Math.sin(a) * d * 0.62 - rng() * size * 0.22,
      r: size * (i < total * 0.45 ? 0.34 + rng() * 0.22 : 0.24 + rng() * 0.24),
    });
  }

  // Pass 1: Heavy black manga outline silhouette fusing lobes together
  ctx.fillStyle = '#08060a';
  for (const pf of puffs) {
    ctx.beginPath();
    ctx.arc(pf.px, pf.py, pf.r + 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pass 2: Deep smoke base
  ctx.fillStyle = shadowColor;
  for (const pf of puffs) {
    ctx.beginPath();
    ctx.arc(pf.px, pf.py, pf.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pass 3: Cel-shaded midtone shifted toward explosion light
  ctx.fillStyle = color;
  for (const pf of puffs) {
    ctx.beginPath();
    ctx.arc(pf.px - pf.r * 0.14, pf.py - pf.r * 0.18, pf.r * 0.78, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pass 4: Crisp energy bounce crescent along upper plume edge
  ctx.fillStyle = withAlpha(accent, 0.5);
  for (let i = 0; i < puffs.length; i += 2) {
    const pf = puffs[i];
    ctx.beginPath();
    ctx.arc(pf.px - pf.r * 0.22, pf.py - pf.r * 0.28, pf.r * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Dynamic radial manga brush splatter bursts and sweeping curved ink arcs.
 */
export function drawInkSplatter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  count: number,
  seed: number
): void {
  const rng = mulberry32(seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';

  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const len = radius * (0.35 + rng() * 0.9);
    const thick = 3 + rng() * 14;
    if (rng() > 0.35) {
      // Tapered ink streak
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * radius * 0.1, Math.sin(a) * radius * 0.1);
      ctx.quadraticCurveTo(
        Math.cos(a + 0.15) * len * 0.55,
        Math.sin(a + 0.15) * len * 0.55,
        Math.cos(a) * len,
        Math.sin(a) * len
      );
      ctx.lineWidth = thick * (0.4 + rng() * 0.6);
      ctx.stroke();
    } else {
      // Flying ink droplet
      const dx = Math.cos(a) * len * (0.7 + rng() * 0.5);
      const dy = Math.sin(a) * len * (0.7 + rng() * 0.5);
      ctx.beginPath();
      ctx.ellipse(dx, dy, thick * 1.1, thick * 0.45, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Procedural manga diagonal cross-hatching shadow overlay.
 */
export function drawCrosshatch(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  spacing: number,
  angleDeg: number,
  opacity: number
): void {
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  const diag = Math.hypot(w, h);
  ctx.translate(w / 2, h / 2);
  ctx.rotate((angleDeg * Math.PI) / 180);
  const gap = Math.max(8, spacing);
  ctx.beginPath();
  for (let x = -diag; x <= diag; x += gap) {
    ctx.moveTo(x, -diag);
    ctx.lineTo(x, diag);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Perspective barrage of razor-sharp Dismantle / Cleave slash grid lines.
 */
export function drawCleaveGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  count: number,
  color: string,
  coreColor: string,
  seed: number,
  t: number
): void {
  const rng = mulberry32(seed + Math.floor(t * 14) * 3);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const diag = Math.hypot(w, h) * 1.2;

  for (let i = 0; i < count; i++) {
    const cx = rng() * w;
    const cy = rng() * h;
    const ang = (rng() > 0.5 ? -0.38 : 0.38) + (rng() - 0.5) * 0.35;
    const len = diag * (0.35 + rng() * 0.55);
    const lw = 1.1 + rng() * 2.8;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.globalAlpha = 0.45 + rng() * 0.4;
    ctx.shadowBlur = 10;
    ctx.shadowColor = color;
    // Tapered diamond-blade slash profile
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    ctx.lineTo(0, -lw * 1.45);
    ctx.lineTo(len / 2, 0);
    ctx.lineTo(0, lw * 1.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.lineTo(0, -lw * 0.5);
    ctx.lineTo(len * 0.42, 0);
    ctx.lineTo(0, lw * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Stylized kinetic AMV caption (like "WOULD YOU LOSE?" / "Nah, I'd win.") with beat pop and glow.
 */
export function drawAmvCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  accent: string,
  strokeColor: string,
  weight: string,
  beatPulse: number,
  tracking: number
): void {
  const sc = 1 + beatPulse * 0.045;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.font = `${weight} ${size}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Soft wide contrast backing glow for instant legibility over crazy VFX
  ctx.save();
  ctx.shadowBlur = 28;
  ctx.shadowColor = accent;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(8, size * 0.18);
  ctx.lineJoin = 'round';
  if (tracking > 0) {
    const chars = Array.from(text);
    const widths = chars.map((c) => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * tracking;
    let cx = -total / 2;
    ctx.textAlign = 'left';
    chars.forEach((ch, idx) => {
      ctx.strokeText(ch, cx, 0);
      cx += widths[idx] + tracking;
    });
    cx = -total / 2;
    ctx.shadowBlur = 12;
    ctx.shadowColor = accent;
    ctx.fillStyle = color;
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, cx, 0);
      cx += widths[idx] + tracking;
    });
  } else {
    ctx.strokeText(text, 0, 0);
    ctx.shadowBlur = 12;
    ctx.shadowColor = accent;
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
  }
  ctx.restore();
  ctx.restore();
}
