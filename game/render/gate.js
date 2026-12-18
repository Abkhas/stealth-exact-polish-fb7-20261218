// Tide gate: bright cyan portal in the bottom wall, glow shaft and a thick chevroned route arrow.
// The gate chip itself is drawn by boardLabels.js.
import { TAU } from '../src/config.js';
import { findPath } from '../world/pathfind.js';
import { wideCanMove } from '../world/connectivity.js';

const PX = 672, PY = 474, PW = 64, PH = 46;

function routePath(S) {
  const p = S.player;
  const key = `${p.cx},${p.cy},${S.gateOpen ? 1 : 0}`;
  if (S._routeKey === key && S._route) return S._route;
  const path = findPath(S.grid, p.cx, p.cy, S.gate.cx, S.gate.cy, null, wideCanMove) || [];
  S._routeKey = key;
  S._route = path;
  return path;
}

// Liang-Barsky: first t in [0,1] where segment a->b enters the portal rect.
function enterT(ax, ay, bx, by) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  const clip = (p, q) => {
    if (p === 0) return q >= 0;
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  if (!clip(-dx, ax - PX) || !clip(dx, PX + PW - ax) || !clip(-dy, ay - PY) || !clip(dy, PY + PH - ay)) return -1;
  return t0;
}

function drawRoute(ctx, S) {
  if (!(S.showRouteArrow || S.gateOpen) || S.finished) return;
  const path = routePath(S);
  if (!path || path.length < 2) return;
  let pts = path.map((c) => ({ x: c.x * 16 + 8, y: c.y * 16 + 8 }));
  pts[0] = { x: S.player.x, y: S.player.y };
  // Clip the route where it enters the portal rect.
  let cut = pts.length;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const inside = b.x >= PX && b.x <= PX + PW && b.y >= PY && b.y <= PY + PH;
    if (inside) {
      const t = enterT(a.x, a.y, b.x, b.y);
      if (t >= 0 && t <= 1) pts = [...pts.slice(0, i), { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }];
      else pts = pts.slice(0, i);
      cut = pts.length;
      break;
    }
  }
  if (pts.length < 2) return;
  const last = pts[pts.length - 1], prev = pts[pts.length - 2];
  const ang = Math.atan2(last.y - prev.y, last.x - prev.x);
  const main = S.gateOpen ? 'rgba(140,246,255,0.95)' : 'rgba(110,200,214,0.9)';
  const under = 'rgba(4,10,18,0.8)';
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [lw, st] of [[10, under], [5, main]]) {
    ctx.strokeStyle = st;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }
  // Chevrons every ~28px along the polyline.
  let carry = 14;
  ctx.strokeStyle = main;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const seg = Math.hypot(dx, dy);
    if (seg < 0.01) continue;
    const ux = dx / seg, uy = dy / seg;
    let d = carry;
    while (d < seg - 4) {
      const cx = a.x + ux * d, cy = a.y + uy * d;
      ctx.beginPath();
      ctx.moveTo(cx - ux * 4 - uy * 5, cy - uy * 4 + ux * 5);
      ctx.lineTo(cx + ux * 3, cy + uy * 3);
      ctx.lineTo(cx - ux * 4 + uy * 5, cy - uy * 4 - ux * 5);
      ctx.stroke();
      d += 28;
    }
    carry = d - seg;
  }
  // Arrowhead 16x14 at the clipped end.
  const tx = last.x + Math.cos(ang) * 2, ty = last.y + Math.sin(ang) * 2;
  const bx = tx - Math.cos(ang) * 16, by = ty - Math.sin(ang) * 16;
  for (const [fill, lw] of [[under, 4], [main, 0]]) {
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(bx - Math.sin(ang) * 7, by + Math.cos(ang) * 7);
    ctx.lineTo(bx + Math.sin(ang) * 7, by - Math.cos(ang) * 7);
    ctx.closePath();
    if (lw > 0) { ctx.strokeStyle = fill; ctx.lineWidth = lw; ctx.stroke(); }
    else { ctx.fillStyle = fill; ctx.fill(); }
  }
  ctx.restore();
}

function drawPortal(ctx, S) {
  const open = S.gateOpen;
  const pulse = 0.5 + 0.5 * Math.sin(S.time * 4);
  // Cyan glow shaft rising from the portal.
  ctx.save();
  const shaftTop = 344;
  const sg = ctx.createLinearGradient(0, shaftTop, 0, PY + PH);
  sg.addColorStop(0, 'rgba(63,224,240,0)');
  sg.addColorStop(0.55, open ? `rgba(63,224,240,${0.10 + pulse * 0.05})` : 'rgba(50,150,170,0.06)');
  sg.addColorStop(1, open ? `rgba(90,236,250,${0.34 + pulse * 0.10})` : 'rgba(50,150,170,0.16)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(PX + 6, PY + 4);
  ctx.lineTo(PX + 14, shaftTop);
  ctx.lineTo(PX + PW - 14, shaftTop);
  ctx.lineTo(PX + PW - 6, PY + 4);
  ctx.closePath();
  ctx.fill();
  // Radial bloom around the portal.
  const g = ctx.createRadialGradient(PX + PW / 2, PY + PH / 2, 4, PX + PW / 2, PY + PH / 2, 78);
  g.addColorStop(0, open ? `rgba(80,236,250,${0.60 + pulse * 0.16})` : 'rgba(40,150,170,0.30)');
  g.addColorStop(1, 'rgba(63,224,240,0)');
  ctx.fillStyle = g;
  ctx.fillRect(PX - 40, PY - 40, PW + 80, PH + 60);
  ctx.restore();
  // Portal body: rounded rect 64x46.
  ctx.save();
  const pg = ctx.createLinearGradient(0, PY, 0, PY + PH);
  pg.addColorStop(0, open ? '#b8fbff' : '#2f8ea0');
  pg.addColorStop(0.5, open ? '#3fe0f0' : '#1d6474');
  pg.addColorStop(1, open ? '#0f7f92' : '#124450');
  ctx.beginPath();
  const r = 8;
  ctx.moveTo(PX + r, PY);
  ctx.arcTo(PX + PW, PY, PX + PW, PY + PH, r);
  ctx.arcTo(PX + PW, PY + PH, PX, PY + PH, r);
  ctx.arcTo(PX, PY + PH, PX, PY, r);
  ctx.arcTo(PX, PY, PX + PW, PY, r);
  ctx.closePath();
  ctx.fillStyle = pg;
  ctx.fill();
  ctx.strokeStyle = open ? '#e6feff' : '#5fb6c4';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Bars.
  ctx.fillStyle = 'rgba(6,26,34,0.5)';
  for (let i = 1; i < 6; i++) ctx.fillRect(PX + i * 10.5 - 1, PY + 4, 2, PH - 8);
  if (open) {
    // Inward chevrons: step in.
    ctx.strokeStyle = '#f2feff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const dx of [-13, 13]) {
      ctx.beginPath();
      ctx.moveTo(PX + PW / 2 + dx, PY + 10);
      ctx.lineTo(PX + PW / 2 + dx * 0.35, PY + PH / 2);
      ctx.lineTo(PX + PW / 2 + dx, PY + PH - 10);
      ctx.stroke();
    }
  }
  if (S.gateFlash > 0) {
    ctx.strokeStyle = `rgba(160,250,255,${Math.min(1, S.gateFlash)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arcTo(PX + PW + 3, PY - 3, PX + PW + 3, PY + PH + 3, r);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGate(ctx, S) {
  drawRoute(ctx, S);
  drawPortal(ctx, S);
}
