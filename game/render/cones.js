// Vision cones: 23-ray fans clipped by walls. Amber = searching, red = SEEN, dark outer stroke + white edge.
// The combined cone area is capped at one fifth of the board.
import { TAU } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { TUNE } from '../data/tuning.js';
import { raycast } from '../world/collision.js';
import { sightRange } from '../systems/vision.js';
import { watchLensRange } from '../actors/watchLens.js';

const BW = 784, BH = 528;
const RAYS = 23;

function fan(g, x, y, angle, half, range) {
  const pts = [];
  for (let i = 0; i < RAYS; i++) {
    const a = angle - half + (2 * half * i) / (RAYS - 1);
    const d = raycast(g, x, y, a, range);
    pts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d });
  }
  return pts;
}

function traceFan(ctx, x, y, pts) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.closePath();
}

function strokeFan(ctx, white) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(6,10,20,0.85)';
  ctx.lineWidth = 5.5;
  ctx.stroke();
  ctx.strokeStyle = white;
  ctx.lineWidth = 2.4;
  ctx.stroke();
}

export function drawCones(ctx, S) {
  const g = S.grid;
  const list = [];
  for (const w of S.wardens) {
    const seen = w.state === 'SEEN';
    list.push({ kind: 'warden', w, seen, range: sightRange(S, w, S.player), half: TUNE.coneHalf * (w.kindSpec?.coneHalf ?? 1) * (seen ? 1.25 : 1) });
  }
  if (S.eye) list.push({ kind: 'eye', eye: S.eye, range: watchLensRange(S), half: TUNE.eyeHalf });
  // Cap total cone area at one fifth of the board.
  const cap = 0.2 * BW * BH;
  let area = 0;
  for (const c of list) area += c.half * c.range * c.range;
  if (area > cap && area > 0) {
    const k = Math.sqrt(cap / area);
    for (const c of list) c.range *= k;
  }
  for (const c of list) {
    if (c.kind === 'eye') { drawEyeCone(ctx, S, c); continue; }
    const w = c.w;
    const pts = fan(g, w.x, w.y, w.angle, c.half, c.range);
    ctx.save();
    traceFan(ctx, w.x, w.y, pts);
    const grad = ctx.createRadialGradient(w.x, w.y, 4, w.x, w.y, c.range);
    if (c.seen) {
      grad.addColorStop(0, 'rgba(255,40,50,0.86)');
      grad.addColorStop(0.55, 'rgba(255,40,50,0.66)');
      grad.addColorStop(1, 'rgba(255,40,50,0.48)');
    } else {
      grad.addColorStop(0, 'rgba(255,166,24,0.82)');
      grad.addColorStop(0.55, 'rgba(255,150,20,0.62)');
      grad.addColorStop(1, 'rgba(255,150,20,0.46)');
    }
    ctx.fillStyle = grad;
    ctx.fill();
    strokeFan(ctx, c.seen ? 'rgba(255,240,242,0.95)' : 'rgba(255,248,230,0.95)');
    ctx.restore();
  }
}

function drawEyeCone(ctx, S, c) {
  const eye = c.eye;
  const pts = fan(S.grid, eye.x, eye.y, eye.angle, c.half, c.range);
  const hot = eye.sees;
  ctx.save();
  traceFan(ctx, eye.x, eye.y, pts);
  const grad = ctx.createRadialGradient(eye.x, eye.y, 3, eye.x, eye.y, c.range);
  if (hot) {
    grad.addColorStop(0, 'rgba(255,40,50,0.74)');
    grad.addColorStop(0.55, 'rgba(255,40,50,0.54)');
    grad.addColorStop(1, 'rgba(255,40,50,0.38)');
  } else {
    grad.addColorStop(0, 'rgba(255,160,40,0.62)');
    grad.addColorStop(0.55, 'rgba(255,150,30,0.44)');
    grad.addColorStop(1, 'rgba(255,150,20,0.30)');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  strokeFan(ctx, hot ? 'rgba(255,240,242,0.95)' : 'rgba(255,248,230,0.95)');
  ctx.restore();

  // Watch lens body.
  ctx.save();
  ctx.translate(eye.x, eye.y);
  ctx.fillStyle = '#3a2c18';
  ctx.beginPath(); ctx.arc(0, 0, 7.2, 0, TAU); ctx.fill();
  ctx.strokeStyle = PAL.goldBright;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = hot ? '#ff5a6a' : '#ffd27a';
  ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#140c06';
  ctx.beginPath(); ctx.arc(Math.cos(eye.angle) * 1.8, Math.sin(eye.angle) * 1.8, 1.7, 0, TAU); ctx.fill();
  if (eye.charge > 0.02) {
    ctx.strokeStyle = hot ? '#ff4658' : PAL.amber;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 10.5, -Math.PI / 2, -Math.PI / 2 + TAU * eye.charge); ctx.stroke();
  }
  ctx.restore();
}
