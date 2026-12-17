// Right rail: status, named wardens with timers + suspicion bars, forecast, on-site summary,
// legend and the 12-round pip strip.
import { RAIL } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { TUNE } from '../data/tuning.js';
import { STATE_LABELS } from '../data/wardenNames.js';
import { ROUNDS_META } from '../data/rounds.js';
import { fmtClock, fmtMoney } from '../src/math.js';
import { forecastRows } from '../systems/weather.js';
import { computeStatus } from '../systems/status.js';
import { panel, txt, fillRR } from './text.js';

const X = RAIL.x, W = RAIL.w;
const PAD = 10;

const STATE_COL = {
  ON_ROUNDS: '#8fb8f0',
  WARY: '#ffc766',
  SEEN: '#ff8a94',
  SEARCHING: '#d2b4ff',
};
const STATE_BAR = {
  ON_ROUNDS: '#4f78b8',
  WARY: '#ffb03c',
  SEEN: '#ff4658',
  SEARCHING: '#b98af0',
};
const STATUS_COL = {
  seen: '#ff8a94', hush: '#8ff2ff', wary: '#ffc766', carry: '#8ff2ff',
  lamp: '#ffc766', shadow: '#a8e6c0',
};

function wardenTimer(S, w) {
  if (w.state === 'SEEN') return `${Math.max(0, w.chaseT || 0).toFixed(1)}s`;
  if (w.state === 'SEARCHING' || w.state === 'WARY') return `${Math.max(0, w.scanT).toFixed(1)}s`;
  const b = S.weather.bell;
  return b.active ? 'BELL NOW' : `bell ${fmtClock(b.in)}`;
}

export function drawRail(ctx, S) {
  // ---- STATUS ----
  panel(ctx, X, 6, W, 68);
  txt(ctx, 'STATUS', X + PAD, 21, { size: 11, weight: '800', color: PAL.gold });
  const st = computeStatus(S);
  txt(ctx, st.text, X + PAD, 43, { size: 19, weight: '800', color: STATUS_COL[st.kind] || PAL.cream, maxWidth: W - 20 });
  txt(ctx, st.sub, X + PAD, 61, { size: 11.5, weight: '700', color: PAL.muted, maxWidth: W - 20 });

  // ---- WARDENS ----
  panel(ctx, X, 78, W, 244);
  txt(ctx, 'WARDENS', X + PAD, 95, { size: 11, weight: '800', color: PAL.gold });
  txt(ctx, `${S.wardens.length} ON SITE`, X + W - PAD, 95, { size: 11, weight: '800', color: PAL.muted, align: 'right' });
  const rows = S.wardens.slice(0, 5);
  rows.forEach((w, i) => {
    const top = 102 + i * 44;
    if (w.state === 'SEEN') fillRR(ctx, X + 5, top, W - 10, 42, 5, 'rgba(255,70,88,0.14)', 'rgba(255,70,88,0.55)', 1.2);
    else if (w.state === 'WARY' || w.state === 'SEARCHING') fillRR(ctx, X + 5, top, W - 10, 42, 5, 'rgba(255,176,60,0.09)', 'rgba(255,176,60,0.35)', 1);
    const col = STATE_COL[w.state] || PAL.cream;
    txt(ctx, w.name, X + PAD, top + 14, { size: 15, weight: '800', color: PAL.cream });
    txt(ctx, wardenTimer(S, w), X + W - PAD, top + 14, { size: 12, weight: '800', color: col, align: 'right' });
    txt(ctx, STATE_LABELS[w.state] || w.state, X + PAD, top + 29, { size: 12, weight: '800', color: col });
    txt(ctx, `${Math.round(Math.max(0, Math.min(100, w.susp)))}%`, X + W - PAD, top + 29, { size: 12, weight: '800', color: col, align: 'right' });
    const bw = W - PAD * 2, bx = X + PAD, by = top + 33, bh = 7;
    fillRR(ctx, bx, by, bw, bh, 3.5, 'rgba(4,8,16,0.9)', 'rgba(201,164,90,0.3)', 1);
    const v = Math.max(0, Math.min(100, w.susp)) / 100;
    if (v > 0.01) fillRR(ctx, bx + 1, by + 1, Math.max(3, (bw - 2) * v), bh - 2, 2.5, STATE_BAR[w.state] || '#4f78b8');
  });

  // ---- FORECAST ----
  panel(ctx, X, 326, W, 84);
  txt(ctx, 'FORECAST', X + PAD, 343, { size: 11, weight: '800', color: PAL.gold });
  const fRows = forecastRows(S.weather);
  fRows.forEach((r, i) => {
    const ry = 362 + i * 16;
    if (r.active) fillRR(ctx, X + 5, ry - 11, W - 10, 15, 3, 'rgba(255,196,100,0.14)');
    txt(ctx, r.label, X + PAD, ry, { size: 12.5, weight: '800', color: r.active ? PAL.goldBright : PAL.cream });
    txt(ctx, r.text, X + W - PAD, ry, { size: 12.5, weight: '800', color: r.active ? '#ffe2b0' : PAL.muted, align: 'right' });
  });

  // ---- ON SITE ----
  panel(ctx, X, 414, W, 86);
  txt(ctx, 'ON SITE', X + PAD, 431, { size: 11, weight: '800', color: PAL.gold });
  const lit = S.lamps.filter((l) => l.lit).length;
  const bell = S.weather.bell;
  const cells = [
    [`BANKED ${fmtMoney(S.banked)}`, PAL.cream],
    [`CARRY ${S.player.carrying}×${fmtMoney(TUNE.carryValue)}`, S.player.carrying > 0 ? PAL.cyan : PAL.muted],
    [S.gateOpen ? 'GATE OPEN' : 'GATE LOCKED', S.gateOpen ? PAL.cyan : PAL.gold],
    [`LAMPS ${lit}/${S.lamps.length}`, lit > 0 ? PAL.amber : PAL.muted],
    S.eye ? [`EYE ${S.eye.sees ? 'ALERT' : 'ARMED'}`, S.eye.sees ? '#ff8a94' : PAL.muted] : [bell.active ? 'BELL NOW' : `BELL ${fmtClock(bell.in)}`, bell.active ? PAL.goldBright : PAL.muted],
    S.eye ? [bell.active ? 'BELL NOW' : `BELL ${fmtClock(bell.in)}`, bell.active ? PAL.goldBright : PAL.muted] : [`DESKS ${S.desks.filter((d) => d.hasLedger).length}`, PAL.cream],
  ];
  cells.forEach(([label, color], i) => {
    const cx = X + PAD + (i % 2) * 100;
    const cy = 449 + Math.floor(i / 2) * 17;
    txt(ctx, label, cx, cy, { size: 11.5, weight: '800', color, maxWidth: 96 });
  });

  // ---- LEGEND ----
  panel(ctx, X, 504, W, 58);
  const leg = [
    ['ON ROUNDS', '#4f78b8'], ['WARY', '#ffb03c'],
    ['SEEN', '#ff4658'], ['HIDDEN', '#5fcf8f'],
  ];
  leg.forEach(([label, col], i) => {
    const lx = X + PAD + (i % 2) * 100;
    const ly = 523 + Math.floor(i / 2) * 20;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(lx + 5, ly - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    txt(ctx, label, lx + 15, ly, { size: 11.5, weight: '800', color: PAL.cream });
  });

  // ---- ROUNDS ----
  panel(ctx, X, 566, W, 68);
  txt(ctx, 'ROUNDS', X + PAD, 583, { size: 11, weight: '800', color: PAL.gold });
  txt(ctx, `${S.meta.id} / 12`, X + W - PAD, 583, { size: 11, weight: '800', color: PAL.cream, align: 'right' });
  for (let i = 0; i < ROUNDS_META.length; i++) {
    const r = ROUNDS_META[i];
    const col = i % 6, row = Math.floor(i / 6);
    const px = X + PAD + col * 33, py = 590 + row * 21;
    const cur = r.id === S.meta.id;
    fillRR(ctx, px, py, 29, 17, 4,
      cur ? 'rgba(201,164,90,0.35)' : 'rgba(7,12,24,0.9)',
      cur ? PAL.goldBright : 'rgba(201,164,90,0.35)',
      cur ? 1.8 : 1);
    txt(ctx, String(r.id), px + 14.5, py + 9.5, {
      size: 11.5, weight: '800', color: cur ? PAL.goldBright : PAL.muted, align: 'center', baseline: 'middle',
    });
  }
}
