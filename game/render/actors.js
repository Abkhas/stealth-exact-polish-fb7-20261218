// Actors: named wardens with state + suspicion % + countdown chips, the outlined player,
// projectiles, toasts and the four in-round badges.
import { TAU } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { STATE_LABELS } from '../data/wardenNames.js';
import { fillRR, measureTxt, txt, chip } from './text.js';
import { drawLedger, drawToolIcon } from './icons.js';

const BW = 784;

const STATE_COLORS = {
  ON_ROUNDS: { ring: '#6a9ae0', body: '#2c4a7a', hi: '#4f78b8', text: '#8fb8f0' },
  WARY: { ring: '#ffb03c', body: '#8a5a1c', hi: '#c98a3a', text: '#ffc766' },
  SEEN: { ring: '#ff4658', body: '#8a2430', hi: '#c8404e', text: '#ff8a94' },
  SEARCHING: { ring: '#b98af0', body: '#5a3a8a', hi: '#8a62c4', text: '#d2b4ff' },
};

function clockStr(s) {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function timerText(S, w) {
  if (w.state === 'SEEN') return `${Math.max(0, w.chaseT || 0).toFixed(1)}s`;
  if (w.state === 'SEARCHING') return `${Math.max(0, w.scanT).toFixed(1)}s`;
  if (w.state === 'WARY') {
    if (w.investigate) {
      const d = Math.hypot(w.investigate.x - w.x, w.investigate.y - w.y);
      return d > 6 ? `walk ${Math.max(0, w.scanT).toFixed(1)}s` : `${Math.max(0, w.scanT).toFixed(1)}s`;
    }
    return `${Math.max(0, w.scanT).toFixed(1)}s`;
  }
  const b = S.weather.bell;
  return b.active ? 'BELL NOW' : `bell ${clockStr(b.in)}`;
}

function drawWarden(ctx, S, w) {
  const col = STATE_COLORS[w.state] || STATE_COLORS.ON_ROUNDS;
  const x = w.x, y = w.y;
  // Shadow.
  ctx.fillStyle = 'rgba(2,5,12,0.5)';
  ctx.beginPath();
  ctx.ellipse(x + 1.5, y + 3.5, 11, 8, 0, 0, TAU);
  ctx.fill();
  // Facing wedge.
  ctx.fillStyle = col.ring;
  ctx.beginPath();
  const a = w.angle;
  ctx.moveTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18);
  ctx.lineTo(x + Math.cos(a + 0.55) * 11, y + Math.sin(a + 0.55) * 11);
  ctx.lineTo(x + Math.cos(a - 0.55) * 11, y + Math.sin(a - 0.55) * 11);
  ctx.closePath();
  ctx.fill();
  // Body.
  const g = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, 11);
  g.addColorStop(0, col.hi);
  g.addColorStop(1, col.body);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 10.5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(6,10,20,0.9)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // State ring.
  ctx.strokeStyle = col.ring;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, TAU);
  ctx.stroke();
  // Warden hat: brass band + dark crown.
  ctx.fillStyle = '#0e1626';
  ctx.beginPath();
  ctx.ellipse(x, y - 2.5, 7.5, 3.2, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PAL.goldBright;
  ctx.fillRect(x - 5.5, y - 3.4, 11, 1.6);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.arc(x - 3.5, y + 2, 3, 0, TAU);
  ctx.fill();

  // ---- chip: NAME · STATE NN% · timer ----
  const pct = `${Math.round(Math.max(0, Math.min(100, w.susp)))}%`;
  const stateTxt = `${STATE_LABELS[w.state] || w.state} ${pct} · ${timerText(S, w)}`;
  const nameSize = 15, restSize = 13.5;
  const nw = measureTxt(ctx, w.name, nameSize, '800');
  const rw = measureTxt(ctx, stateTxt, restSize, '800');
  const cw = nw + rw + 22, ch = 23;
  let cx = x - cw / 2;
  cx = Math.max(4, Math.min(BW - 4 - cw, cx));
  let cy = y - 44;
  if (cy < 2) cy = 2;
  fillRR(ctx, cx, cy, cw, ch, 5, 'rgba(7,12,24,0.95)', col.ring, 1.8);
  txt(ctx, w.name, cx + 8, cy + ch / 2 + 1, { size: nameSize, weight: '800', color: PAL.goldBright, baseline: 'middle' });
  txt(ctx, stateTxt, cx + 8 + nw + 4, cy + ch / 2 + 1, { size: restSize, weight: '800', color: col.text, baseline: 'middle' });

  // ---- speech bubble above the chip ----
  if (w.speech && w.speechT > 0) {
    const ss = 13;
    const tw = measureTxt(ctx, w.speech, ss, '700');
    const bw = tw + 16, bh = 22;
    let bx = x - bw / 2;
    bx = Math.max(4, Math.min(BW - 4 - bw, bx));
    const by = Math.max(2, cy - bh - 6);
    fillRR(ctx, bx, by, bw, bh, 6, '#f4ecd8', '#7a6238', 1.4);
    // Tail.
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath();
    ctx.moveTo(Math.max(bx + 6, Math.min(bx + bw - 14, x - 5)), by + bh - 1);
    ctx.lineTo(Math.max(bx + 6, Math.min(bx + bw - 14, x - 5)) + 5, by + bh - 1);
    ctx.lineTo(Math.max(bx + 6, Math.min(bx + bw - 14, x)), by + bh + 5);
    ctx.closePath();
    ctx.fill();
    txt(ctx, w.speech, bx + bw / 2, by + bh / 2 + 1, { size: ss, weight: '700', color: '#1a1408', align: 'center', baseline: 'middle' });
  }
}

export function drawWardens(ctx, S) {
  for (const w of S.wardens) drawWarden(ctx, S, w);
}

export function drawPlayer(ctx, S) {
  const p = S.player;
  const x = p.x, y = p.y;
  // Shadow.
  ctx.fillStyle = 'rgba(2,5,12,0.55)';
  ctx.beginPath();
  ctx.ellipse(x + 1.5, y + 5, 16, 10, 0, 0, TAU);
  ctx.fill();
  // Grace ring.
  if (p.grace > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -S.time * 20;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  // White outer ring + green inner ring.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(x, y, 17.5, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = PAL.green;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(x, y, 14.5, 0, TAU);
  ctx.stroke();
  // Teal body.
  const g = ctx.createRadialGradient(x - 4, y - 4, 1, x, y, 12.5);
  g.addColorStop(0, '#3fc4bc');
  g.addColorStop(1, '#17706c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#0a3634';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Hood point in the facing direction.
  const a = p.angle;
  ctx.fillStyle = '#e8f7f2';
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(a) * 11.5, y + Math.sin(a) * 11.5);
  ctx.lineTo(x + Math.cos(a + 2.3) * 7.5, y + Math.sin(a + 2.3) * 7.5);
  ctx.lineTo(x + Math.cos(a - 2.3) * 7.5, y + Math.sin(a - 2.3) * 7.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.arc(x - 4, y - 4, 3.6, 0, TAU);
  ctx.fill();

  // Carried ledgers float above the ring.
  for (let i = 0; i < p.carrying; i++) {
    drawLedger(ctx, x - 9 + i * 18, y - 27, 6.2, PAL.cyan, true);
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
    let py = y + 26;
    if (py > 528 - h - 2) py = y - 26 - h;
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
  const w = Math.min(BW - 16, tw + 26), h = 27;
  const x = (BW - w) / 2, y = 4;
  ctx.save();
  ctx.globalAlpha = Math.max(0.25, fade);
  fillRR(ctx, x, y, w, h, 6, 'rgba(6,11,22,0.94)', t.color || PAL.gold, 1.8);
  txt(ctx, t.text, BW / 2, y + h / 2 + 1, {
    size: ts, weight: '800', color: t.color || PAL.cream, align: 'center', baseline: 'middle', maxWidth: w - 12,
  });
  ctx.restore();
}

export function drawBadges(ctx, S) {
  const b = S.badges || {};
  const items = [];
  if (b.seen > 0) items.push({ label: 'SEEN', t: b.seen, edge: '#ff4658', col: '#ffd0d5' });
  if (b.nearMiss > 0) items.push({ label: 'NEAR MISS', t: b.nearMiss, edge: '#ffb03c', col: '#ffe2b0' });
  if (b.clatter > 0) items.push({ label: 'CLATTER', t: b.clatter, edge: '#f6dc9c', col: '#fff0cc' });
  if (b.hush > 0) items.push({ label: 'IN THE HUSH', t: b.hush, edge: '#3fe0f0', col: '#c8fbff' });
  if (!items.length) return;
  const size = 15, h = 29, gap = 10, padX = 12;
  const labels = items.map((it) => `${it.label} ${it.t.toFixed(1)}s`);
  const widths = labels.map((l) => measureTxt(ctx, l, size, '800') + padX * 2);
  const total = widths.reduce((a, v) => a + v, 0) + gap * (items.length - 1);
  let x = (BW - total) / 2;
  const y = 497;
  for (let i = 0; i < items.length; i++) {
    fillRR(ctx, x, y, widths[i], h, 6, 'rgba(6,11,22,0.95)', items[i].edge, 2);
    txt(ctx, labels[i], x + widths[i] / 2, y + h / 2 + 1, {
      size, weight: '800', color: items[i].col, align: 'center', baseline: 'middle',
    });
    x += widths[i] + gap;
  }
}
