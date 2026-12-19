// Night gate: a 72x132 gold-and-cyan exit tower in the bottom wall, with a fat chevroned route arrow.
import { TAU } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { findPath } from '../world/pathfind.js';
import { wideCanMove } from '../world/connectivity.js';
import { txt } from './text.js';

export const GATE_TOWER = { x: 700, y: 396, w: 72, h: 132 };

function routePath(S) {
  const p = S.player;
  const key = `${p.cx},${p.cy},${S.gateOpen ? 1 : 0}`;
  if (S._routeKey === key && S._route) return S._route;
  const path = findPath(S.grid, p.cx, p.cy, S.gate.cx, S.gate.cy, null, wideCanMove) || [];
  S._routeKey = key;
  S._route = path;
  return path;
}

// Liang-Barsky: first t in [0,1] where segment a->b enters the tower rect.
function enterT(ax, ay, bx, by, r) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  const clip = (p, q) => {
    if (p === 0) return q >= 0;
    const v = q / p;
    if (p < 0) { if (v > t1) return false; if (v > t0) t0 = v; }
    else { if (v < t0) return false; if (v < t1) t1 = v; }
    return true;
  };
  if (!clip(-dx, ax - r.x) || !clip(dx, r.x + r.w - ax) || !clip(-dy, ay - r.y) || !clip(dy, r.y + r.h - ay)) return -1;
  return t0;
}

function drawRoute(ctx, S) {
  if (!(S.showRouteArrow || S.gateOpen) || S.finished) return;
  const path = routePath(S);
  if (!path || path.length < 2) return;
  let pts = path.map((c) => ({ x: c.x * 16 + 8, y: c.y * 16 + 8 }));
  pts[0] = { x: S.player.x, y: S.player.y };
  const r = GATE_TOWER;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const inside = b.x >= r.x && b.x <= r.x + r.w && b.y >= r.y && b.y <= r.y + r.h;
    if (inside) {
      const t = enterT(a.x, a.y, b.x, b.y, r);
      if (t >= 0 && t <= 1) pts = [...pts.slice(0, i), { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }];
      else pts = pts.slice(0, i);
      break;
    }
  }
  if (pts.length < 2) return;
  const last = pts[pts.length - 1], prev = pts[pts.length - 2];
  const ang = Math.atan2(last.y - prev.y, last.x - prev.x);
  const main = S.gateOpen ? 'rgba(150,248,255,0.98)' : 'rgba(120,205,220,0.92)';
  const under = 'rgba(4,10,18,0.86)';
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [lw, st] of [[13, under], [6.5, main]]) {
    ctx.strokeStyle = st;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }
  // Chevrons every ~26px along the polyline.
  let carry = 12;
  ctx.strokeStyle = 'rgba(7,26,38,0.9)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const seg = Math.hypot(dx, dy);
    if (seg < 0.01) continue;
    const ux = dx / seg, uy = dy / seg;
    let d = carry;
    while (d < seg - 6) {
      const cx = a.x + ux * d, cy = a.y + uy * d;
      ctx.beginPath();
      ctx.moveTo(cx - ux * 4 - uy * 5.5, cy - uy * 4 + ux * 5.5);
      ctx.lineTo(cx + ux * 4, cy + uy * 4);
      ctx.lineTo(cx - ux * 4 + uy * 5.5, cy - uy * 4 - ux * 5.5);
      ctx.stroke();
      d += 26;
    }
    carry = d - seg;
  }
  // Arrowhead 18x16 at the clipped end.
  const tx = last.x + Math.cos(ang) * 2, ty = last.y + Math.sin(ang) * 2;
  const bx = tx - Math.cos(ang) * 18, by = ty - Math.sin(ang) * 18;
  for (const [fill, lw] of [[under, 5], [main, 0]]) {
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(bx - Math.sin(ang) * 8, by + Math.cos(ang) * 8);
    ctx.lineTo(bx + Math.sin(ang) * 8, by - Math.cos(ang) * 8);
    ctx.closePath();
    if (lw > 0) { ctx.strokeStyle = fill; ctx.lineWidth = lw; ctx.stroke(); }
    else { ctx.fillStyle = fill; ctx.fill(); }
  }
  ctx.restore();
}

function drawTower(ctx, S) {
  const r = GATE_TOWER;
  const open = !!S.gateOpen;
  const pulse = 0.5 + 0.5 * Math.sin(S.time * 4);
  const cx = r.x + r.w / 2;

  // Glow shaft rising from the tower.
  ctx.save();
  const sg = ctx.createLinearGradient(0, 286, 0, r.y + r.h);
  sg.addColorStop(0, 'rgba(79,230,242,0)');
  sg.addColorStop(0.58, open ? `rgba(79,230,242,${0.10 + pulse * 0.05})` : 'rgba(50,150,170,0.05)');
  sg.addColorStop(1, open ? `rgba(110,238,250,${0.32 + pulse * 0.10})` : 'rgba(50,150,170,0.14)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(r.x + 4, r.y + 6);
  ctx.lineTo(r.x - 10, 286);
  ctx.lineTo(r.x + r.w + 10, 286);
  ctx.lineTo(r.x + r.w - 4, r.y + 6);
  ctx.closePath();
  ctx.fill();
  // Radial bloom.
  const bloom = ctx.createRadialGradient(cx, r.y + r.h - 34, 6, cx, r.y + r.h - 34, 110);
  bloom.addColorStop(0, open ? `rgba(90,238,250,${0.56 + pulse * 0.16})` : 'rgba(40,150,170,0.24)');
  bloom.addColorStop(1, 'rgba(79,230,242,0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(r.x - 40, r.y - 30, r.w + 80, r.h + 50);
  ctx.restore();

  // Stone-and-gold tower frame.
  ctx.save();
  ctx.fillStyle = 'rgba(3,8,14,0.72)';
  ctx.beginPath();
  ctx.roundRect(r.x + 3, r.y + 5, r.w, r.h, 12);
  ctx.fill();
  const frame = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  frame.addColorStop(0, '#17324a');
  frame.addColorStop(0.5, '#0d2236');
  frame.addColorStop(1, '#081826');
  ctx.fillStyle = frame;
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = open ? '#ffe3a8' : '#b88945';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,227,168,0.42)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8, 9);
  ctx.stroke();

  // Inner portal.
  const px = r.x + 8, py = r.y + 10, pw = r.w - 16, ph = r.h - 20;
  const pg = ctx.createLinearGradient(0, py, 0, py + ph);
  if (open) {
    pg.addColorStop(0, '#d6fdff');
    pg.addColorStop(0.34, '#5fe9f4');
    pg.addColorStop(0.72, '#1a9fb2');
    pg.addColorStop(1, '#0b4f60');
  } else {
    pg.addColorStop(0, '#3d7f90');
    pg.addColorStop(0.5, '#1d5868');
    pg.addColorStop(1, '#0e3442');
  }
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 8);
  ctx.fill();
  ctx.strokeStyle = open ? '#f2feff' : '#78b8c4';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Door bars / open chevrons.
  if (open) {
    ctx.strokeStyle = 'rgba(7,38,50,0.7)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const dy of [86, 108]) {
      ctx.beginPath();
      ctx.moveTo(cx - 17, py + dy);
      ctx.lineTo(cx, py + dy - 10);
      ctx.lineTo(cx + 17, py + dy);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(5,20,28,0.58)';
    for (let i = 1; i < 5; i++) ctx.fillRect(px + i * (pw / 5) - 1.5, py + 5, 3, ph - 10);
    ctx.fillStyle = '#f0c97a';
    ctx.beginPath();
    ctx.arc(cx, py + ph / 2, 7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#132434';
    ctx.beginPath();
    ctx.arc(cx, py + ph / 2, 3, 0, TAU);
    ctx.fill();
  }

  // EXIT plaque across the middle.
  ctx.fillStyle = open ? 'rgba(7,27,38,0.92)' : 'rgba(7,20,28,0.9)';
  ctx.beginPath();
  ctx.roundRect(r.x + 6, r.y + 48, r.w - 12, 30, 6);
  ctx.fill();
  ctx.strokeStyle = open ? '#ffe3a8' : '#8fb6be';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  txt(ctx, 'EXIT', cx, r.y + 68, {
    size: 21, weight: '800', color: open ? '#fff1c9' : '#b8d6dc', align: 'center', baseline: 'middle',
  });
  txt(ctx, 'NIGHT GATE', cx, r.y + 88, {
    size: 9.5, weight: '800', color: open ? '#bdf8ff' : '#84b4be', align: 'center', baseline: 'middle',
  });

  // Rivets.
  for (const [dx, dy] of [[8, 8], [r.w - 8, 8], [8, r.h - 8], [r.w - 8, r.h - 8]]) {
    ctx.fillStyle = PAL.goldBright;
    ctx.beginPath();
    ctx.arc(r.x + dx, r.y + dy, 2.2, 0, TAU);
    ctx.fill();
  }
  if (S.gateFlash > 0) {
    ctx.strokeStyle = `rgba(170,250,255,${Math.min(1, S.gateFlash)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGate(ctx, S) {
  drawRoute(ctx, S);
  drawTower(ctx, S);
}
