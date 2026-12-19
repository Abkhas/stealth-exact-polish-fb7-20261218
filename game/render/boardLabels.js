// Board labels drawn last inside the board clip: one near-miss/catch plate, an optional forecast plate,
// compact warden chips and dashed next-facing ghost arrows. Kept deliberately sparse on the cover.
import { BOARD } from '../src/config.js';
import { STATE_LABELS } from '../data/wardenNames.js';
import { fillRR, measureTxt, fitSize, txt } from './text.js';
import { clamp } from '../src/math.js';
import { getForecast } from '../systems/forecast.js';
import { GATE_TOWER } from './gate.js';

const BW = BOARD.w, BH = BOARD.h;
const STATE_COL = { ON_ROUNDS: '#9fc8ff', WARY: '#ffd27a', SEEN: '#ff9aa4', SEARCHING: '#d2b4ff' };
const PLACE_ORDER = ['SEEN', 'WARY', 'SEARCHING', 'ON_ROUNDS'];

function slipAction(p) {
  if (p.inShade) return 'stay in the fog';
  if (p.inLee) return 'stay in the lee';
  if (!p.lit) return 'stay in the dark';
  return 'break line of sight';
}

function chipText(w, f) {
  const name = `${w.name} ${STATE_LABELS[w.state] || w.state} ${Math.round(w.susp)}%`;
  if (w.state === 'SEEN') {
    if (f.caughtSecs != null) return `${name} · catches ${f.caughtSecs.toFixed(1)}s`;
    if (f.lookAwaySecs != null) return `${name} · looks away ${f.lookAwaySecs.toFixed(1)}s`;
    return `${name} · hunting`;
  }
  if (w.state === 'SEARCHING' && f.stateEndSecs != null) return `${name} · sweep ${f.stateEndSecs.toFixed(1)}s`;
  if (w.state === 'WARY' && f.nextState === 'ON_ROUNDS' && f.stateEndSecs != null) return `${name} · cools ${f.stateEndSecs.toFixed(1)}s`;
  if (f.turnSecs != null && f.turnDir) return `${name} · turns ${f.turnDir} ${f.turnSecs.toFixed(1)}s`;
  if (f.stateEndSecs != null) {
    if (w.state === 'ON_ROUNDS') return `${name} · moves ${f.stateEndSecs.toFixed(1)}s`;
    return `${name} · cools ${f.stateEndSecs.toFixed(1)}s`;
  }
  if (f.seenSecs != null) return `${name} · seen in ${f.seenSecs.toFixed(1)}s`;
  return `${name} · unseen`;
}

function overlapArea(a, list, m = 2) {
  let sum = 0;
  for (const b of list) {
    const ox = Math.min(a.x + a.w + m, b.x + b.w) - Math.max(a.x - m, b.x);
    const oy = Math.min(a.y + a.h + m, b.y + b.h) - Math.max(a.y - m, b.y);
    if (ox > 0 && oy > 0) sum += ox * oy;
  }
  return sum;
}

function bestWary(S) {
  let best = null, bestF = null;
  for (const w of S.wardens) {
    if (w.state !== 'WARY') continue;
    const f = getForecast(S, w);
    if (f.nextState === 'ON_ROUNDS' && f.stateEndSecs != null && (!best || w.maxSusp > best.maxSusp)) {
      best = w; bestF = f;
    }
  }
  return best ? { w: best, f: bestF } : null;
}

function plateFor(ctx, S) {
  if (S.catchPlate) {
    return {
      x: 8, y: 8, w: Math.min(BW - 16, 590), h: 50,
      line1: S.catchPlate.line1, line2: S.catchPlate.line2,
      edge: '#ff6b7d', fill: 'rgba(42,8,16,0.96)', col1: '#ffd6da', col2: '#ffb0b8',
    };
  }
  const wary = bestWary(S);
  const act = slipAction(S.player);
  if (wary) {
    const { w, f } = wary;
    const line1 = `NEAR MISS · ${w.name} had you at ${Math.round(w.maxSusp)}%`;
    const line2 = `cools to ${Math.round(f.endSusp)}% in ${f.stateEndSecs.toFixed(1)}s · ${act}`;
    const tw = Math.max(measureTxt(ctx, line1, 20, '800'), measureTxt(ctx, line2, 15, '700'));
    const wpx = Math.min(BW - 16, Math.max(380, tw + 36));
    return {
      x: (BW - wpx) / 2, y: 6, w: wpx, h: 50,
      line1, line2, edge: '#ffb23e', fill: 'rgba(10,16,26,0.96)', col1: '#ffe6bd', col2: '#ffd27a',
    };
  }
  if (S.badges && S.badges.nearMiss > 0 && S.nearMiss) {
    const line1 = `NEAR MISS · ${S.nearMiss.name} had you at ${Math.round(S.nearMiss.peak)}%`;
    const line2 = S.nearMiss.coolsTo != null
      ? `cools to ${Math.round(S.nearMiss.coolsTo)}% in ${Number(S.nearMiss.secs || 0).toFixed(1)}s · ${act}`
      : `alarm +5% · ${S.nearMiss.tip || act}`;
    const tw = Math.max(measureTxt(ctx, line1, 20, '800'), measureTxt(ctx, line2, 15, '700'));
    const wpx = Math.min(BW - 16, Math.max(360, tw + 36));
    return {
      x: (BW - wpx) / 2, y: 6, w: wpx, h: 50,
      line1, line2, edge: '#f0c97a', fill: 'rgba(10,16,26,0.96)', col1: '#ffe6bd', col2: '#f0c97a',
    };
  }
  return null;
}

function forecastPlateFor(ctx, S) {
  if (!S.forecastPlate) return null;
  const p = S.forecastPlate;
  const w = Math.min(BW - 16, Math.max(250, Math.max(measureTxt(ctx, p.line1, 14, '800'), measureTxt(ctx, p.line2, 13.5, '700'), measureTxt(ctx, p.line3, 13.5, '700')) + 26));
  return { x: 8, y: 8, w, h: 58, line1: p.line1, line2: p.line2, line3: p.line3, edge: '#b79cff', fill: 'rgba(16,12,34,0.96)', col1: '#e6dcff', col2: '#d2b4ff' };
}

function computeLayout(ctx, S) {
  const p = S.player;
  const L = { plate: null, forecast: null, chips: [], arrows: [], toast: null };
  const obs = [];
  const plate = plateFor(ctx, S);
  if (plate) { L.plate = plate; obs.push(plate); }
  const fp = forecastPlateFor(ctx, S);
  if (fp) {
    // Keep the forecast plate clear of the near-miss plate: top-left unless the near-miss plate is there.
    if (plate && plate.x < fp.w + 12) fp.y = plate.y + plate.h + 6;
    L.forecast = fp; obs.push(fp);
  }
  obs.push(GATE_TOWER, { x: p.x - 22, y: p.y - 22, w: 44, h: 44 });
  if (S.toasts && S.toasts.length) {
    const t = S.toasts[S.toasts.length - 1];
    const tw = measureTxt(ctx, t.text, 14, '800');
    const w = Math.min(BW - 16, tw + 32);
    L.toast = { x: (BW - w) / 2, y: BH - 34, w, h: 27 };
    obs.push(L.toast);
  }

  // Dashed next-facing ghost arrows for every warden.
  for (const w of S.wardens) {
    const f = getForecast(S, w);
    let ang = w.angle;
    if (f.turnDir) {
      ang = f.turnDir === 'east' ? 0 : f.turnDir === 'south' ? Math.PI / 2 : f.turnDir === 'west' ? Math.PI : -Math.PI / 2;
    }
    const len = 34;
    L.arrows.push({
      x1: w.x + Math.cos(ang) * 26, y1: w.y + Math.sin(ang) * 26,
      x2: w.x + Math.cos(ang) * (26 + len), y2: w.y + Math.sin(ang) * (26 + len),
      col: STATE_COL[w.state] || STATE_COL.ON_ROUNDS,
    });
  }

  // Warden chips: SEEN -> WARY -> SEARCHING -> ON_ROUNDS; first clear slot wins.
  const sorted = [...S.wardens].sort((a, b) => PLACE_ORDER.indexOf(a.state) - PLACE_ORDER.indexOf(b.state));
  for (const w of sorted) {
    const f = getForecast(S, w);
    const text = chipText(w, f);
    const fs = 14.2;
    const cw = measureTxt(ctx, text, fs, '800') + 18, ch = 24;
    let best = null, bestOv = Infinity;
    outer:
    for (const r of [30, 50, 72, 96, 122]) {
      for (let d = 0; d < 12; d++) {
        const ang = -Math.PI / 2 + d * Math.PI / 6;
        const k = d % 2 === 1 ? 0.78 : 1;
        const cx = w.x + Math.cos(ang) * r * k, cy = w.y + Math.sin(ang) * r * k;
        const x = clamp(cx - cw / 2, 4, BW - 4 - cw), y = clamp(cy - ch / 2, 4, BH - 4 - ch);
        const rect = { x, y, w: cw, h: ch };
        const ov = overlapArea(rect, obs, 2);
        if (ov === 0) { best = rect; bestOv = 0; break outer; }
        if (ov < bestOv) { bestOv = ov; best = rect; }
      }
    }
    const chipObj = {
      x: best.x, y: best.y, w: cw, h: ch, text, fs,
      col: STATE_COL[w.state] || STATE_COL.ON_ROUNDS,
      fill: w.state === 'SEEN' ? 'rgba(56,10,18,0.96)' : 'rgba(8,14,26,0.95)',
    };
    L.chips.push(chipObj); obs.push(chipObj);
  }
  return L;
}

function drawArrow(ctx, a) {
  const dx = a.x2 - a.x1, dy = a.y2 - a.y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ux = dx / len, uy = dy / len;
  const hx = a.x2 - ux * 7, hy = a.y2 - uy * 7;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.setLineDash([5, 4]);
  for (const [lw, st] of [[4.5, 'rgba(6,10,20,0.78)'], [2.2, a.col]]) {
    ctx.strokeStyle = st; ctx.fillStyle = st; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(a.x2, a.y2);
    ctx.lineTo(hx - uy * 4.5, hy + ux * 4.5);
    ctx.lineTo(hx + uy * 4.5, hy - ux * 4.5);
    ctx.closePath(); ctx.fill();
    ctx.setLineDash([5, 4]);
  }
  ctx.restore();
}

export function drawBoardLabels(ctx, S) {
  if (!S._bl || S._bl.t !== S.time) S._bl = computeLayout(ctx, S);
  const L = S._bl;
  for (const a of L.arrows) drawArrow(ctx, a);
  if (L.plate) {
    const p = L.plate;
    fillRR(ctx, p.x, p.y, p.w, p.h, 9, p.fill, p.edge, 2.2);
    txt(ctx, p.line1, p.x + p.w / 2, p.y + 21, { size: 20, weight: '800', color: p.col1, align: 'center', baseline: 'middle', maxWidth: p.w - 20 });
    txt(ctx, p.line2, p.x + p.w / 2, p.y + 38, { size: 15, weight: '700', color: p.col2, align: 'center', baseline: 'middle', maxWidth: p.w - 20 });
  }
  if (L.forecast) {
    const p = L.forecast;
    fillRR(ctx, p.x, p.y, p.w, p.h, 8, p.fill, p.edge, 1.8);
    txt(ctx, p.line1, p.x + 12, p.y + 14, { size: 14, weight: '800', color: p.col1, baseline: 'middle' });
    txt(ctx, p.line2, p.x + 12, p.y + 31, { size: 13.5, weight: '700', color: p.col2, baseline: 'middle' });
    txt(ctx, p.line3, p.x + 12, p.y + 47, { size: 13.5, weight: '700', color: p.col2, baseline: 'middle' });
  }
  for (let i = L.chips.length - 1; i >= 0; i--) {
    const c = L.chips[i];
    fillRR(ctx, c.x, c.y, c.w, c.h, 6, c.fill, c.col, 1.9);
    txt(ctx, c.text, c.x + 9, c.y + c.h / 2 + 0.5, { size: c.fs, weight: '800', color: c.col, baseline: 'middle' });
  }
  if (L.toast) {
    const t = S.toasts[S.toasts.length - 1];
    const p = L.toast;
    fillRR(ctx, p.x, p.y, p.w, p.h, 6, 'rgba(6,11,22,0.94)', t.color || '#f0c97a', 1.8);
    txt(ctx, t.text, p.x + p.w / 2, p.y + p.h / 2 + 1, { size: 14, weight: '800', color: t.color || '#f6eedc', align: 'center', baseline: 'middle', maxWidth: p.w - 12 });
  }
}
