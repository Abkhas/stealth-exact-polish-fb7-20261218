// Canvas text, rounded-rect, panel and chip helpers shared by every renderer.
import { FONT_SANS, FONT_SERIF } from '../src/config.js';

// Board label counter: scene.js turns it on only while drawing the board layer.
export const LABEL_COUNT = { on: false, n: 0 };

export function setFont(ctx, size, weight = '600', family = FONT_SANS) {
  ctx.font = `${weight} ${size}px ${family}`;
}

export function txt(ctx, s, x, y, o = {}) {
  const {
    size = 13, weight = '600', family = FONT_SANS, color = '#fff',
    align = 'left', baseline = 'alphabetic', shadow = false, maxWidth,
  } = o;
  if (LABEL_COUNT.on) LABEL_COUNT.n++;
  setFont(ctx, size, weight, family);
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (shadow) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillText(s, x + 1, y + 1, maxWidth);
  }
  ctx.fillStyle = color;
  ctx.fillText(s, x, y, maxWidth);
  return ctx.measureText(s).width;
}

export function measureTxt(ctx, s, size = 13, weight = '600', family = FONT_SANS) {
  setFont(ctx, size, weight, family);
  return ctx.measureText(s).width;
}

export function fitSize(ctx, s, maxW, size, minSize = 9, weight = '700', family = FONT_SANS) {
  let z = size;
  while (z > minSize && measureTxt(ctx, s, z, weight, family) > maxW) z -= 0.5;
  return z;
}

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

export function fillRR(ctx, x, y, w, h, r, fill, stroke, lw = 1) {
  rr(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

// Dark navy panel with a brass edge and a faint top highlight.
export function panel(ctx, x, y, w, h, o = {}) {
  const { fill = '#0c1526', fill2 = '#101b30', edge = '#7d6636', r = 7, hi = true } = o;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, fill2);
  g.addColorStop(1, fill);
  fillRR(ctx, x, y, w, h, r, g, edge, 1.5);
  if (hi) {
    ctx.strokeStyle = 'rgba(201,164,90,0.28)';
    ctx.lineWidth = 1;
    rr(ctx, x + 2.5, y + 2.5, w - 5, h - 5, Math.max(1, r - 2));
    ctx.stroke();
  }
}

export function wrapTxt(ctx, s, maxW, size = 12, weight = '600', family = FONT_SANS) {
  setFont(ctx, size, weight, family);
  const words = String(s).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

// Rounded chip with centered label. Returns the chip width when w is omitted.
export function chip(ctx, x, y, w, h, label, o = {}) {
  const {
    size = 13, weight = '700', fill = 'rgba(8,13,24,0.94)', stroke = '#c9a45a',
    color = '#f1e8d4', r = 5, lw = 1.5, family = FONT_SANS, align = 'center', padX = 8,
  } = o;
  setFont(ctx, size, weight, family);
  const tw = ctx.measureText(label).width;
  const width = w || tw + padX * 2;
  fillRR(ctx, x, y, width, h, r, fill, stroke, lw);
  const tx = align === 'center' ? x + width / 2 : x + padX;
  ctx.textAlign = align === 'center' ? 'center' : 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(label, tx, y + h / 2 + 0.5);
  return width;
}

// Gradient-filled display text (title, big numerals).
export function gradTxt(ctx, s, x, y, o = {}) {
  const {
    size = 64, weight = '700', family = FONT_SERIF, top = '#fbe7b4', bottom = '#b98a3e',
    align = 'center', stroke = 'rgba(20,12,4,0.85)', strokeW = 3, shadow = true,
  } = o;
  setFont(ctx, size, weight, family);
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if (shadow) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(s, x + 3, y + 4);
  }
  const g = ctx.createLinearGradient(0, y - size * 0.82, 0, y + size * 0.12);
  g.addColorStop(0, top);
  g.addColorStop(0.55, top);
  g.addColorStop(1, bottom);
  if (strokeW > 0) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeW;
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = g;
  ctx.fillText(s, x, y);
}
