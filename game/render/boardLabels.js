// Board labels drawn last inside the board clip: recovery/near-miss plate, tide-gate chip,
// cover labels, +3s ghost pills, ghost arrows and collision-avoided warden chips.
// Every label is exactly one txt() call so LABEL_COUNT stays within budget.
import { BOARD, TAU } from '../src/config.js';
import { TUNE } from '../data/tuning.js';
import { STATE_LABELS } from '../data/wardenNames.js';
import { fillRR, measureTxt, fitSize, txt } from './text.js';
import { clamp } from '../src/math.js';
import { getForecast } from '../systems/forecast.js';
import { weatherAt } from '../systems/weather.js';
import { plankCellsAt } from '../world/gangplank.js';

const BW = BOARD.w, BH = BOARD.h;
const STATE_COL = { ON_ROUNDS: '#8fc0ff', WARY: '#ffd27a', SEEN: '#ff9aa4', SEARCHING: '#d2b4ff' };
const PLACE_ORDER = ['SEEN', 'WARY', 'SEARCHING', 'ON_ROUNDS'];
const PORTAL = { x: 672, y: 474, w: 64, h: 46 };

function slipAction(p) {
  if (p.inShade) return 'stay in the hush';
  if (p.inLee) return 'stay in the lee';
  if (!p.lit) return 'stay in the dark';
  return 'break line of sight';
}

function chipText(w, f) {
  let s = `${w.name} ${STATE_LABELS[w.state] || w.state} ${Math.round(w.susp)}%`;
  if (w.state === 'SEEN') {
    if (f.caughtSecs != null) s += ` · catches you ${f.caughtSecs.toFixed(1)}s`;
    else if (f.lookAwaySecs != null) s += ` · looks away ${f.lookAwaySecs.toFixed(1)}s`;
    else if (f.seesNow) s += ` · keeps you in sight`;
    else s += ` · hunting`;
    return s;
  }
  if (f.turnSecs != null && f.turnDir) s += ` · turns ${f.turnDir} ${f.turnSecs.toFixed(1)}s`;
  else if (f.stateEndSecs != null) {
    s += w.state === 'ON_ROUNDS' ? ` · moves in ${f.stateEndSecs.toFixed(1)}s` : ` · cools in ${f.stateEndSecs.toFixed(1)}s`;
  }
  if (f.seesNow && f.lookAwaySecs != null) {
    s += ` · looks away ${f.lookAwaySecs.toFixed(1)}s`;
    s += f.seenSecs != null ? ` · then seen ${f.seenPct}%` : ` · then loses you`;
  } else if (f.seenSecs != null) s += ` · sees you in ${f.seenSecs.toFixed(1)}s at ${f.seenPct}%`;
  else if (f.seesNow) s += ` · keeps you in sight`;
  else s += ` · unseen`;
  return s;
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

function placeCover(ctx, kind, text, edge, col, S, obs) {
  const tw = measureTxt(ctx, text, 12, '800');
  const w = tw + 20, h = 22;
  const cands = [];
  if (kind === 'shade') {
    const e = S.weather.shadeEllipse;
    cands.push([e.x - w / 2, e.y + e.ry + 6], [e.x - w / 2, e.y - e.ry - 6 - h], [e.x + e.rx + 6, e.y - h / 2], [e.x - e.rx - 6 - w, e.y - h / 2]);
    for (let k = 1; k <= 3; k++) cands.push([e.x - w / 2, e.y + e.ry + 6 + k * (h + 4)]);
    for (let k = 1; k <= 3; k++) cands.push([e.x - w / 2, e.y - e.ry - 6 - h - k * (h + 4)]);
  } else if (kind === 'lee') {
    const pl = S.plank;
    const y0 = pl.cy - pl.lee - 40;
    cands.push([pl.cx + 40, y0], [pl.cx - w / 2, y0], [pl.cx + pl.lee + 4, pl.cy - h / 2]);
    for (let k = 1; k <= 3; k++) cands.push([pl.cx + 40, y0 + k * (h + 4)], [pl.cx - w / 2, y0 + k * (h + 4)]);
  } else {
    for (let k = 0; k < 5; k++) cands.push([8, 498 - k * 26]);
    for (let k = 0; k < 5; k++) cands.push([BW - 4 - w, 498 - k * 26]);
  }
  let best = null, bestOv = Infinity;
  for (const [cx, cy] of cands) {
    const x = clamp(cx, 4, BW - 4 - w), y = clamp(cy, 4, BH - 4 - h);
    const rect = { x, y, w, h };
    const ov = overlapArea(rect, obs, 2);
    if (ov === 0) { best = rect; bestOv = 0; break; }
    if (ov < bestOv) { bestOv = ov; best = rect; }
  }
  best.text = text; best.edge = edge; best.col = col; best.kind = kind;
  return best;
}

function computeLayout(ctx, S) {
  const p = S.player;
  const L = { t: S.time, plate: null, gate: null, covers: [], pills: [], arrows: [], chips: [], toast: null };
  const obs = [];

  // Plate: WARY recovery first, else near miss.
  const act = slipAction(p);
  let bestW = null, bestF = null;
  for (const w of S.wardens) {
    if (w.state !== 'WARY') continue;
    const f = getForecast(S, w);
    if (f.nextState === 'ON_ROUNDS' && f.stateEndSecs != null && (!bestW || w.maxSusp > bestW.maxSusp)) {
      bestW = w; bestF = f;
    }
  }
  if (bestW) {
    const text = `${bestW.name} lost you at ${Math.round(bestW.maxSusp)}% · cools to ${Math.round(bestF.endSusp)}% in ${bestF.stateEndSecs.toFixed(1)}s · ${act}`;
    const size = fitSize(ctx, text, 740, 20, 9, '800');
    const tw = measureTxt(ctx, text, size, '800');
    const w = tw + 36;
    L.plate = { x: BW / 2 - w / 2, y: 6, w, h: 34, text, size, edge: '#ffb03c', col: '#ffe6bd' };
  } else if (S.badges && S.badges.nearMiss > 0 && S.nearMiss) {
    const text = `NEAR MISS · ${S.nearMiss.name} had you at ${Math.round(S.nearMiss.peak)}% · alarm +5% · ${act}`;
    const size = fitSize(ctx, text, 740, 20, 9, '800');
    const tw = measureTxt(ctx, text, size, '800');
    const w = tw + 36;
    L.plate = { x: BW / 2 - w / 2, y: 6, w, h: 34, text, size, edge: '#f6dc9c', col: '#ffe2b0' };
  }

  // Tide gate chip.
  const open = !!S.gateOpen;
  const gtext = open ? 'TIDE GATE · EXIT OPEN' : 'TIDE GATE · EXIT LOCKED';
  const gw = measureTxt(ctx, gtext, 19, '800') + 26;
  L.gate = {
    x: clamp(704 - gw / 2, 4, 780 - gw), y: 428, w: gw, h: 36, text: gtext,
    fill: open ? 'rgba(5,24,32,0.95)' : 'rgba(7,18,26,0.95)',
    edge: open ? '#6feaf7' : '#4f9aaa', col: open ? '#c8fbff' : '#8fc3ce',
  };

  // Base obstacles: plate, gate chip, portal, player box, toast box.
  if (L.plate) obs.push(L.plate);
  obs.push(L.gate, PORTAL, { x: p.x - 18, y: p.y - 18, w: 36, h: 36 });
  if (S.toasts && S.toasts.length) {
    const t = S.toasts[S.toasts.length - 1];
    const tw = measureTxt(ctx, t.text, 14, '800');
    const w = tw + 32;
    L.toast = { x: BW / 2 - w / 2, y: 498, w, h: 27 };
    obs.push(L.toast);
  }

  // +3s ghost pills and arrows.
  const w3 = weatherAt(S, S.time + 3);
  if (w3.shade.active) {
    const g = w3.shadeEllipse;
    const ax = g.x + g.rx * 0.707, ay = g.y - g.ry * 0.707;
    const tw = measureTxt(ctx, '+3s', 11.5, '800');
    const w = tw + 14, h = 18;
    const pill = {
      x: clamp(ax - w / 2, 2, BW - 2 - w), y: clamp(ay - h / 2, 2, BH - 2 - h), w, h,
      text: '+3s', edge: 'rgba(176,160,255,0.9)', col: '#d8ceff', kind: 'shade',
    };
    L.pills.push(pill); obs.push(pill);
    L.arrows.push({ x1: S.weather.shadeEllipse.x, y1: S.weather.shadeEllipse.y, x2: g.x, y2: g.y, col: 'rgba(176,160,255,0.9)' });
  }
  if (S.plank) {
    const pl = S.plank;
    const pp = 0.5 - 0.5 * Math.cos(TAU * (S.time + 3 + pl.phase) / TUNE.plankPeriod);
    const target = Math.round(pp * pl.steps);
    const cells = plankCellsAt(pl, target);
    let sx = 0, sy = 0;
    for (const c of cells) { sx += c.x * 16 + 8; sy += c.y * 16 + 8; }
    const gcx = sx / cells.length, gcy = sy / cells.length;
    const tw = measureTxt(ctx, '+3s', 11.5, '800');
    const w = tw + 14, h = 18;
    const pill = {
      x: clamp(gcx - w / 2, 2, BW - 2 - w), y: clamp(gcy + 24 - h / 2, 2, BH - 2 - h), w, h,
      text: '+3s', edge: 'rgba(110,231,160,0.9)', col: '#b8f5d0', kind: 'plank',
    };
    L.pills.push(pill); obs.push(pill);
    if (Math.hypot(gcx - pl.cx, gcy - pl.cy) >= 4) {
      L.arrows.push({ x1: pl.cx, y1: pl.cy, x2: gcx, y2: gcy, col: 'rgba(110,231,160,0.9)' });
    }
  }

  // Cover labels: shade, rain, lee, bell.
  const covers = [];
  if (S.weather.shade.active) covers.push(['shade', 'CLOUD SHADE · IN THE HUSH · seen 0% past 14px', 'rgba(176,160,255,0.85)', '#d8ceff']);
  if (S.weather.rain.active) covers.push(['rain', 'RAIN SQUALL · sight −12% · seen −14% · steps ×0.45', 'rgba(140,190,255,0.85)', '#cfe2ff']);
  if (S.plank) covers.push(['lee', 'GANGPLANK LEE · IN THE HUSH · seen 0% beyond 22px', 'rgba(110,231,160,0.85)', '#b8f5d0']);
  if (S.weather.bell.active) covers.push(['bell', 'TIDE BELL · footfall masked', 'rgba(255,210,122,0.85)', '#ffe2b0']);
  for (const [kind, text, edge, col] of covers) {
    const c = placeCover(ctx, kind, text, edge, col, S, obs);
    L.covers.push(c); obs.push(c);
  }

  // Warden chips: SEEN -> WARY -> SEARCHING -> ON_ROUNDS; first clear slot wins.
  const sorted = [...S.wardens].sort((a, b) => PLACE_ORDER.indexOf(a.state) - PLACE_ORDER.indexOf(b.state));
  for (const w of sorted) {
    const f = getForecast(S, w);
    const text = chipText(w, f);
    const cw = measureTxt(ctx, text, 13, '800') + 16, ch = 22;
    let best = null, bestOv = Infinity;
    outer:
    for (const r of [26, 44, 64, 86, 110]) {
      for (let d = 0; d < 8; d++) {
        const ang = -Math.PI / 2 + d * Math.PI / 4;
        const k = d % 2 === 1 ? 0.75 : 1;
        const cx = w.x + Math.cos(ang) * r * k, cy = w.y + Math.sin(ang) * r * k;
        const x = clamp(cx - cw / 2, 4, BW - 4 - cw), y = clamp(cy - ch / 2, 4, BH - 4 - ch);
        const rect = { x, y, w: cw, h: ch };
        const ov = overlapArea(rect, obs, 2);
        if (ov === 0) { best = rect; bestOv = 0; break outer; }
        if (ov < bestOv) { bestOv = ov; best = rect; }
      }
    }
    const chipObj = {
      x: best.x, y: best.y, w: cw, h: ch, text,
      col: STATE_COL[w.state] || STATE_COL.ON_ROUNDS,
      fill: w.state === 'SEEN' ? 'rgba(56,10,18,0.96)' : 'rgba(7,12,24,0.95)',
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
  for (const [lw, st] of [[4.5, 'rgba(6,10,20,0.72)'], [2, a.col]]) {
    ctx.strokeStyle = st; ctx.fillStyle = st; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(a.x2, a.y2);
    ctx.lineTo(hx - uy * 4.5, hy + ux * 4.5);
    ctx.lineTo(hx + uy * 4.5, hy - ux * 4.5);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawBoardLabels(ctx, S) {
  if (!S._bl || S._bl.t !== S.time) S._bl = computeLayout(ctx, S);
  const L = S._bl;
  for (const a of L.arrows) drawArrow(ctx, a);
  if (L.plate) {
    const p = L.plate;
    fillRR(ctx, p.x, p.y, p.w, p.h, 8, 'rgba(7,12,24,0.95)', p.edge, 1.8);
    txt(ctx, p.text, p.x + p.w / 2, p.y + p.h / 2 + 0.5, { size: p.size, weight: '800', color: p.col, align: 'center', baseline: 'middle' });
  }
  const g = L.gate;
  fillRR(ctx, g.x, g.y, g.w, g.h, 7, g.fill, g.edge, 2);
  txt(ctx, g.text, g.x + g.w / 2, g.y + g.h / 2 + 0.5, { size: 19, weight: '800', color: g.col, align: 'center', baseline: 'middle' });
  for (const p of L.pills) {
    fillRR(ctx, p.x, p.y, p.w, p.h, 9, 'rgba(8,13,24,0.93)', p.edge, 1.4);
    txt(ctx, p.text, p.x + p.w / 2, p.y + p.h / 2 + 0.5, { size: 11.5, weight: '800', color: p.col, align: 'center', baseline: 'middle' });
  }
  for (const c of L.covers) {
    fillRR(ctx, c.x, c.y, c.w, c.h, 5, 'rgba(8,13,24,0.93)', c.edge, 1.5);
    txt(ctx, c.text, c.x + 10, c.y + c.h / 2 + 0.5, { size: 12, weight: '800', color: c.col, baseline: 'middle' });
  }
  for (let i = L.chips.length - 1; i >= 0; i--) {
    const c = L.chips[i];
    fillRR(ctx, c.x, c.y, c.w, c.h, 5, c.fill, c.col, 1.8);
    txt(ctx, c.text, c.x + 8, c.y + c.h / 2 + 0.5, { size: 13, weight: '800', color: c.col, baseline: 'middle' });
  }
}
