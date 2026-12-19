// Actors: big state-ringed wardens, the outlined Quill, projectiles, bottom-centre toasts and the live prompt.
import { TAU } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { fillRR, measureTxt, txt } from './text.js';
import { drawCharter, drawToolIcon } from './icons.js';

const BW = 784;

const STATE_COLORS = {
  ON_ROUNDS: { body: '#2f5fa8', hi: '#4f86d8', light: '#8fc0ff' },
  WARY: { body: '#c8741a', hi: '#f0a03a', light: '#ffd27a' },
  SEEN: { body: '#c42a3a', hi: '#f05a68', light: '#ff9aa4' },
  SEARCHING: { body: '#7a4ac0', hi: '#a878e8', light: '#d2b4ff' },
};

function drawWarden(ctx, w) {
  const col = STATE_COLORS[w.state] || STATE_COLORS.ON_ROUNDS;
  const x = w.x, y = w.y;
  // Shadow.
  ctx.fillStyle = 'rgba(2,5,12,0.5)';
  ctx.beginPath();
  ctx.ellipse(x + 1.5, y + 4.5, 19, 13, 0, 0, TAU);
  ctx.fill();
  // Facing wedge.
  const a = w.angle;
  ctx.fillStyle = col.light;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(a) * 29, y + Math.sin(a) * 29);
  ctx.lineTo(x + Math.cos(a + 0.5) * 19, y + Math.sin(a + 0.5) * 19);
  ctx.lineTo(x + Math.cos(a - 0.5) * 19, y + Math.sin(a - 0.5) * 19);
  ctx.closePath();
  ctx.fill();
  // State ring: dark under-stroke, then state light.
  ctx.strokeStyle = 'rgba(6,10,20,0.9)';
  ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.arc(x, y, 22, 0, TAU); ctx.stroke();
  ctx.strokeStyle = col.light;
  ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.arc(x, y, 22, 0, TAU); ctx.stroke();
  // Body: radial gradient, dark stroke lw5 + white lw2.6.
  const g = ctx.createRadialGradient(x - 5, y - 5, 1, x, y, 17);
  g.addColorStop(0, col.hi);
  g.addColorStop(1, col.body);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, 17, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(6,10,20,0.92)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, 17, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(x, y, 17, 0, TAU); ctx.stroke();
  // Warden hat: dark crown + brass band, and a small lantern at the hip.
  ctx.fillStyle = '#0e1626';
  ctx.beginPath(); ctx.ellipse(x, y - 4, 11, 4.6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = PAL.goldBright;
  ctx.fillRect(x - 8, y - 5.1, 16, 2.2);
  ctx.fillStyle = PAL.amberBright;
  ctx.beginPath(); ctx.arc(x + 14, y + 6, 3.2, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(6,10,20,0.9)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

export function drawWardens(ctx, S) {
  for (const w of S.wardens) drawWarden(ctx, w);
}

export function drawPlayer(ctx, S) {
  const p = S.player;
  const x = p.x, y = p.y;
  // Shadow.
  ctx.fillStyle = 'rgba(2,5,12,0.55)';
  ctx.beginPath();
  ctx.ellipse(x + 1.5, y + 5, 18, 12, 0, 0, TAU);
  ctx.fill();
  // Grace ring.
  if (p.grace > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -S.time * 20;
    ctx.beginPath(); ctx.arc(x, y, 25, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // White outer ring: dark under 6.5, white 3.6.
  ctx.strokeStyle = 'rgba(6,10,20,0.9)';
  ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.arc(x, y, 20.5, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.arc(x, y, 20.5, 0, TAU); ctx.stroke();
  // Mint inner ring: dark under 5, mint 3.0.
  ctx.strokeStyle = 'rgba(6,10,20,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, 17, 0, TAU); ctx.stroke();
  ctx.strokeStyle = PAL.mint;
  ctx.lineWidth = 3.0;
  ctx.beginPath(); ctx.arc(x, y, 17, 0, TAU); ctx.stroke();
  // Teal body for the Quill.
  const g = ctx.createRadialGradient(x - 4.5, y - 4.5, 1, x, y, 14);
  g.addColorStop(0, '#4fe0cf');
  g.addColorStop(1, '#12706b');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, 14, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#0a3634';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Hood wedge in the facing direction.
  const a = p.angle;
  ctx.fillStyle = '#e8f7f2';
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(a) * 13.5, y + Math.sin(a) * 13.5);
  ctx.lineTo(x + Math.cos(a + 2.3) * 8.8, y + Math.sin(a + 2.3) * 8.8);
  ctx.lineTo(x + Math.cos(a - 2.3) * 8.8, y + Math.sin(a - 2.3) * 8.8);
  ctx.closePath();
  ctx.fill();
  // Highlight.
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.arc(x - 4.5, y - 4.5, 4.2, 0, TAU); ctx.fill();

  // Carried charters float above the rings, centred.
  const n = p.carrying;
  for (let i = 0; i < n; i++) {
    drawCharter(ctx, x + (i - (n - 1) / 2) * 16, y - 32, 7.2, PAL.cyan, true);
  }

  // Interaction prompt below the player.
  if (S.prompt && S.prompt.text) {
    const kind = S.prompt.kind || 'empty';
    const edge = kind === 'gate' ? PAL.cyan : kind === 'locked' ? '#c98a3a' : kind === 'pick' || kind === 'lamp' ? PAL.amber
      : kind === 'take' || kind === 'bank' ? '#59e6f2' : 'rgba(169,165,144,0.8)';
    const col = kind === 'empty' ? PAL.muted : kind === 'locked' ? '#ffd9a0' : kind === 'gate' ? '#b8fbff' : PAL.cream;
    const ts = 14;
    const tw = measureTxt(ctx, S.prompt.text, ts, '800');
    const w = tw + 18, h = 25;
    let px = x - w / 2;
    px = Math.max(4, Math.min(BW - 4 - w, px));
    let py = y + 28;
    if (py > 528 - h - 2) py = y - 28 - h;
    fillRR(ctx, px, py, w, h, 6, 'rgba(6,11,22,0.95)', edge, 1.8);
    txt(ctx, S.prompt.text, px + w / 2, py + h / 2 + 1, { size: ts, weight: '800', color: col, align: 'center', baseline: 'middle' });
  }
}

export function drawProjectiles(ctx, S) {
  for (const pr of S.projectiles) {
    if (pr.tool === 'cork') {
      drawToolIcon(ctx, 'cork', pr.x, pr.y, 7);
    } else {
      ctx.fillStyle = 'rgba(207,214,230,0.85)';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 3.2, 0, TAU);
      ctx.fill();
    }
  }
}

export function drawToasts(ctx, S) {
  if (!S.toasts || !S.toasts.length) return;
  const t = S.toasts[S.toasts.length - 1];
  const fade = Math.min(1, (t.dur - t.t) / 0.35);
  const ts = 14;
  const tw = measureTxt(ctx, t.text, ts, '800');
  const w = Math.min(BW - 16, tw + 32), h = 27;
  const x = (BW - w) / 2, y = 498;
  ctx.save();
  ctx.globalAlpha = Math.max(0.25, fade);
  fillRR(ctx, x, y, w, h, 6, 'rgba(6,11,22,0.94)', t.color || PAL.gold, 1.8);
  txt(ctx, t.text, BW / 2, y + h / 2 + 1, {
    size: ts, weight: '800', color: t.color || PAL.cream, align: 'center', baseline: 'middle', maxWidth: w - 12,
  });
  ctx.restore();
}
