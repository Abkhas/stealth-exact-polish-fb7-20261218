// Vision cones: raycast-clipped fans. Amber = searching, red = SEEN, white-hot edges, never a wash.
import { TAU } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { TUNE } from '../data/tuning.js';
import { raycast } from '../world/collision.js';
import { sightRange } from '../systems/vision.js';
import { eyeRange } from '../actors/brassEye.js';

function fan(ctx, g, x, y, angle, half, range, rays) {
  const pts = [];
  for (let i = 0; i < rays; i++) {
    const a = angle - half + (2 * half * i) / (rays - 1);
    const d = raycast(g, x, y, a, range);
    pts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d });
  }
  return pts;
}

export function drawCones(ctx, S) {
  const g = S.grid;
  for (const w of S.wardens) {
    const seen = w.state === 'SEEN';
    const range = sightRange(S, w, S.player);
    const half = TUNE.coneHalf * (seen ? 1.25 : 1);
    const pts = fan(ctx, g, w.x, w.y, w.angle, half, range, 19);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w.x, w.y);
    for (const p of pts) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    const grad = ctx.createRadialGradient(w.x, w.y, 4, w.x, w.y, range);
    if (seen) {
      grad.addColorStop(0, 'rgba(255,52,64,0.68)');
      grad.addColorStop(0.55, 'rgba(255,40,56,0.46)');
      grad.addColorStop(1, 'rgba(255,32,48,0.28)');
    } else {
      grad.addColorStop(0, 'rgba(255,170,44,0.62)');
      grad.addColorStop(0.55, 'rgba(255,158,36,0.42)');
      grad.addColorStop(1, 'rgba(255,146,28,0.24)');
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = seen ? 'rgba(255,240,242,0.95)' : 'rgba(255,246,220,0.88)';
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  if (S.eye) drawEyeCone(ctx, S, S.eye);
}

function drawEyeCone(ctx, S, eye) {
  const g = S.grid;
  const range = eyeRange(S);
  const half = TUNE.eyeHalf;
  const pts = fan(ctx, g, eye.x, eye.y, eye.angle, half, range, 15);
  const hot = eye.sees;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(eye.x, eye.y);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  const grad = ctx.createRadialGradient(eye.x, eye.y, 3, eye.x, eye.y, range);
  if (hot) {
    grad.addColorStop(0, 'rgba(255,70,88,0.55)');
    grad.addColorStop(1, 'rgba(255,40,62,0.16)');
  } else {
    grad.addColorStop(0, 'rgba(255,205,110,0.34)');
    grad.addColorStop(1, 'rgba(255,180,80,0.10)');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = hot ? 'rgba(255,235,238,0.85)' : 'rgba(255,236,190,0.55)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();

  // Brass eye body.
  ctx.save();
  ctx.translate(eye.x, eye.y);
  ctx.fillStyle = '#3a2c18';
  ctx.beginPath();
  ctx.arc(0, 0, 7.2, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PAL.goldBright;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = hot ? '#ff5a6a' : '#ffd27a';
  ctx.beginPath();
  ctx.arc(0, 0, 3.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#140c06';
  ctx.beginPath();
  ctx.arc(Math.cos(eye.angle) * 1.8, Math.sin(eye.angle) * 1.8, 1.7, 0, TAU);
  ctx.fill();
  if (eye.charge > 0.02) {
    ctx.strokeStyle = hot ? '#ff4658' : PAL.amber;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, -Math.PI / 2, -Math.PI / 2 + TAU * eye.charge);
    ctx.stroke();
  }
  ctx.restore();
}
