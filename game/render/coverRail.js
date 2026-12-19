// NEXT MOVE strip: three forecast-driven actions (SLIP, CHALK, BANK/CARRY), each with an exact percent and price.
import { NEXTMOVE } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { TUNE } from '../data/tuning.js';
import { fmtMoney } from '../src/math.js';
import { panel, txt, fillRR, fitSize } from './text.js';
import { getForecast } from '../systems/forecast.js';
import { weatherAt } from '../systems/weather.js';
import { lureBeliefPercent } from '../systems/throwables.js';

const BOX_X = [86, 318, 550];
const BOX_W = 226, BOX_H = 20, BOX_Y = 2;

function slipAction(S) {
  const p = S.player;
  if (p.inShade) return 'in fog';
  if (p.inLee) return 'in lee';
  if (!p.lit) return 'in dark';
  const next = weatherAt(S, S.time + 3);
  return next && next.shade.active ? 'to fog' : 'to dark';
}

function slipSeen(S) {
  let x = 0;
  for (const w of S.wardens) {
    if (w.state === 'SEEN') { x = 100; continue; }
    if (w.state === 'ON_ROUNDS') { x = Math.max(x, Math.round(w.susp)); continue; }
    const f = getForecast(S, w);
    const v = f && f.endSusp != null ? f.endSusp : w.susp;
    x = Math.max(x, Math.round(v));
  }
  return x;
}

function decoySeen(S) {
  const p = S.player;
  let best = null, bestPct = Infinity;
  for (const w of S.wardens) {
    if (w.state === 'SEEN') continue;
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d > TUNE.corkNoise) continue;
    const pct = lureBeliefPercent(S, w, p.x, p.y);
    if (pct < bestPct) { bestPct = pct; best = w; }
  }
  return best ? bestPct : 0;
}

export function drawNextMove(ctx, S) {
  const { x: X, y: Y, w: W, h: H } = NEXTMOVE;
  ctx.save();
  ctx.translate(X, Y);
  panel(ctx, 0, 0, W, H);
  txt(ctx, 'NEXT MOVE', 10, 16, { size: 12, weight: '800', color: PAL.gold });

  const carrying = S.player.carrying || 0;
  const lines = [
    `1 SLIP ${slipAction(S)} seen ${slipSeen(S)}%`,
    `2 CHALK seen ${decoySeen(S)}% cost ${fmtMoney(TUNE.prices.cork)}`,
    carrying > 0
      ? `3 BANK ${fmtMoney(TUNE.bankValue)} · bell +${TUNE.bellRaise}% · catch -${fmtMoney(TUNE.carryValue)}`
      : `3 CARRY ${fmtMoney(TUNE.carryValue)} · catch loses all ${fmtMoney(TUNE.carryValue)}`,
  ];
  const edges = ['rgba(159,200,255,0.6)', 'rgba(255,178,62,0.62)', carrying > 0 ? 'rgba(111,231,166,0.65)' : 'rgba(79,230,242,0.6)'];
  for (let i = 0; i < 3; i++) {
    const bx = BOX_X[i];
    fillRR(ctx, bx, BOX_Y, BOX_W, BOX_H, 5, 'rgba(8,14,26,0.94)', edges[i], 1.2);
    const s = lines[i];
    const size = fitSize(ctx, s, 212, 12, 9.5, '800');
    txt(ctx, s, bx + 8, BOX_Y + BOX_H / 2 + 1, { size, weight: '800', color: PAL.cream, baseline: 'middle' });
  }
  ctx.restore();
}
