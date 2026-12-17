// Tide gate: bright cyan portal in the bottom wall, big labelled chip and a route arrow.
import { TAU } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { fillRR, txt } from './text.js';
import { findPath } from '../world/pathfind.js';
import { wideCanMove } from '../world/connectivity.js';

function routePath(S) {
  const p = S.player;
  const key = `${p.cx},${p.cy},${S.gateOpen ? 1 : 0}`;
  if (S._routeKey === key && S._route) return S._route;
  const path = findPath(S.grid, p.cx, p.cy, S.gate.cx, S.gate.cy, null, wideCanMove) || [];
  S._routeKey = key;
  S._route = path;
  return path;
}

function drawPortal(ctx, S) {
  const x = 682, y = 491, w = 44, h = 23;
  const open = S.gateOpen;
  const pulse = 0.5 + 0.5 * Math.sin(S.time * 4);
  // Glow rising from the gate.
  const g = ctx.createRadialGradient(x + w / 2, y + 4, 2, x + w / 2, y + 4, 58);
  g.addColorStop(0, open ? `rgba(80,236,250,${0.62 + pulse * 0.16})` : 'rgba(40,150,170,0.34)');
  g.addColorStop(1, 'rgba(63,224,240,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 46, y - 46, w + 92, 70);
  // Portal body.
  const pg = ctx.createLinearGradient(0, y, 0, y + h);
  pg.addColorStop(0, open ? '#b8fbff' : '#2f8ea0');
  pg.addColorStop(0.5, open ? '#3fe0f0' : '#1d6474');
  pg.addColorStop(1, open ? '#0f7f92' : '#124450');
  ctx.fillStyle = pg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = open ? '#e6feff' : '#5fb6c4';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  // Bars.
  ctx.fillStyle = 'rgba(6,26,34,0.55)';
  for (let i = 1; i < 5; i++) ctx.fillRect(x + i * 9 - 1, y + 2, 2, h - 4);
  if (open) {
    // Inward chevrons: step in.
    ctx.strokeStyle = '#f2feff';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (const dx of [-9, 9]) {
      ctx.beginPath();
      ctx.moveTo(x + w / 2 + dx, y + 5);
      ctx.lineTo(x + w / 2 + dx * 0.35, y + h / 2);
      ctx.lineTo(x + w / 2 + dx, y + h - 5);
      ctx.stroke();
    }
  }
  if (S.gateFlash > 0) {
    ctx.strokeStyle = `rgba(160,250,255,${Math.min(1, S.gateFlash)})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
  }
}

function drawLabel(ctx, S) {
  const open = S.gateOpen;
  const cx = 704, w = 148, h = 46, x = cx - w / 2, y = 430;
  const pulse = 0.5 + 0.5 * Math.sin(S.time * 4);
  const edge = open ? `rgba(120,244,255,${0.75 + pulse * 0.25})` : 'rgba(64,150,166,0.9)';
  fillRR(ctx, x, y, w, h, 7, open ? 'rgba(5,26,34,0.95)' : 'rgba(7,18,26,0.94)', edge, 2);
  if (open) {
    ctx.strokeStyle = `rgba(63,224,240,${0.25 + pulse * 0.25})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 10, y + h + 8);
    ctx.lineTo(cx, y + h + 2);
    ctx.lineTo(cx + 10, y + h + 8);
    ctx.stroke();
  }
  txt(ctx, 'TIDE GATE', cx, y + 20, {
    size: 19.5, weight: '800', color: open ? '#9ff6ff' : '#63bfcc', align: 'center',
  });
  const sub = open
    ? 'OPEN — step in'
    : S.meta.mode === 'HEIST' ? 'LOCKED — lift the prize' : 'LOCKED — take a ledger';
  txt(ctx, sub, cx, y + 37, {
    size: 12.5, weight: '700', color: open ? '#e6feff' : '#7fa9b2', align: 'center',
  });
}

function drawRoute(ctx, S) {
  if (!(S.showRouteArrow || S.gateOpen) || S.finished) return;
  const path = routePath(S);
  if (!path || path.length < 2) return;
  const pts = path.map((c) => ({ x: c.x * 16 + 8, y: c.y * 16 + 8 }));
  // Start the line at the player, end just before the gate chip.
  pts[0] = { x: S.player.x, y: S.player.y };
  const last = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  const ang = Math.atan2(last.y - prev.y, last.x - prev.x);
  const ex = last.x - Math.cos(ang) * 10, ey = last.y - Math.sin(ang) * 10;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([7, 6]);
  ctx.strokeStyle = 'rgba(4,10,18,0.6)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.strokeStyle = S.gateOpen ? 'rgba(140,246,255,0.95)' : 'rgba(246,220,156,0.92)';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.setLineDash([]);
  // Arrowhead.
  ctx.fillStyle = S.gateOpen ? '#9ff6ff' : PAL.goldBright;
  ctx.strokeStyle = 'rgba(4,10,18,0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ex + Math.cos(ang) * 11, ey + Math.sin(ang) * 11);
  ctx.lineTo(ex + Math.cos(ang + 2.4) * 9, ey + Math.sin(ang + 2.4) * 9);
  ctx.lineTo(ex + Math.cos(ang - 2.4) * 9, ey + Math.sin(ang - 2.4) * 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawGate(ctx, S) {
  drawRoute(ctx, S);
  drawPortal(ctx, S);
  drawLabel(ctx, S);
}
