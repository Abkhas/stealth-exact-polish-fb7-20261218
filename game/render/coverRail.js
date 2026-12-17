// Cover rail (shot 1): the signature BANK vs CARRY decision priced in full, plus the scale proof.
import { RAIL } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { TUNE } from '../data/tuning.js';
import { TOTAL_LEVELS, TOTAL_MEDALS, ROUNDS_META, VARIANTS_PER_ROUND } from '../data/rounds.js';
import { COVER_KINDS } from '../data/coverKinds.js';
import { fmtMoney } from '../src/math.js';
import { panel, txt, fillRR, fitSize } from './text.js';

const X = RAIL.x, W = RAIL.w;
const PAD = 10;

export function drawCoverRail(ctx, S) {
  // ---- NEXT MOVE ----
  panel(ctx, X, 6, W, 352);
  txt(ctx, 'NEXT MOVE', X + PAD, 24, { size: 11.5, weight: '800', color: PAL.gold });
  txt(ctx, 'BANK or CARRY', X + PAD, 48, { size: 22, weight: '800', color: PAL.cream, maxWidth: W - 20 });
  txt(ctx, 'at any ledger desk — pick one', X + PAD, 65, { size: 12, weight: '700', color: PAL.muted });

  // Card 1 — BANK.
  const c1x = X + 8, c1w = W - 16;
  fillRR(ctx, c1x, 76, c1w, 96, 7, 'rgba(14,40,34,0.92)', '#3fbf8f', 2);
  txt(ctx, '① BANK', c1x + 10, 99, { size: 16, weight: '800', color: '#9ff0cc' });
  txt(ctx, fmtMoney(TUNE.bankValue), c1x + c1w - 10, 101, { size: 24, weight: '800', color: '#9ff0cc', align: 'right' });
  const b1 = ['safe in hand — kept if caught', 'rings the desk bell', 'every WARY warden +15%'];
  b1.forEach((s, i) => {
    ctx.fillStyle = '#3fbf8f';
    ctx.beginPath();
    ctx.arc(c1x + 14, 117 + i * 16, 2.4, 0, Math.PI * 2);
    ctx.fill();
    txt(ctx, s, c1x + 22, 121 + i * 16, { size: 12, weight: '700', color: PAL.cream, maxWidth: c1w - 30 });
  });

  // OR divider.
  ctx.strokeStyle = 'rgba(201,164,90,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(X + PAD, 184.5);
  ctx.lineTo(X + W / 2 - 18, 184.5);
  ctx.moveTo(X + W / 2 + 18, 184.5);
  ctx.lineTo(X + W - PAD, 184.5);
  ctx.stroke();
  txt(ctx, 'OR', X + W / 2, 189, { size: 13, weight: '800', color: PAL.gold, align: 'center' });

  // Card 2 — CARRY.
  fillRR(ctx, c1x, 196, c1w, 108, 7, 'rgba(10,34,48,0.92)', PAL.cyan, 2);
  txt(ctx, '② CARRY', c1x + 10, 219, { size: 16, weight: '800', color: '#a8f6ff' });
  txt(ctx, fmtMoney(TUNE.carryValue), c1x + c1w - 10, 222, { size: 26, weight: '800', color: '#a8f6ff', align: 'right' });
  const b2 = ['paid at the tide gate', 'footfall louder ×1.32', 'a catch loses all carried'];
  b2.forEach((s, i) => {
    ctx.fillStyle = PAL.cyan;
    ctx.beginPath();
    ctx.arc(c1x + 14, 239 + i * 17, 2.4, 0, Math.PI * 2);
    ctx.fill();
    txt(ctx, s, c1x + 22, 243 + i * 17, { size: 12.5, weight: '700', color: PAL.cream, maxWidth: c1w - 30 });
  });

  // Risk strip.
  fillRR(ctx, c1x, 312, c1w, 34, 6, 'rgba(70,16,24,0.95)', PAL.coral, 2);
  txt(ctx, `CATCH LOSES ALL ${fmtMoney(TUNE.carryValue)}`, X + W / 2, 330, {
    size: 13.5, weight: '800', color: '#ffd6da', align: 'center', baseline: 'middle', maxWidth: c1w - 12,
  });

  // ---- PROOF ----
  panel(ctx, X, 364, W, 270);
  txt(ctx, 'PROOF', X + PAD, 383, { size: 11.5, weight: '800', color: PAL.gold });

  txt(ctx, `${TOTAL_LEVELS} LEVELS`, X + PAD, 407, { size: 21, weight: '800', color: PAL.goldBright });
  txt(ctx, `= 12 rounds × ${VARIANTS_PER_ROUND} tide charts`, X + PAD, 424, { size: 12, weight: '700', color: PAL.cream, maxWidth: W - 20 });

  txt(ctx, `${TOTAL_MEDALS.toLocaleString('en-US')} MEDALS`, X + PAD, 449, { size: 21, weight: '800', color: PAL.goldBright });
  txt(ctx, `= ${TOTAL_LEVELS} × 3: HUSH · SWIFT · CLEAN`, X + PAD, 466, { size: 12, weight: '700', color: PAL.cream, maxWidth: W - 20 });

  txt(ctx, `${COVER_KINDS.length} COVER KINDS`, X + PAD, 491, { size: 17, weight: '800', color: PAL.gold });
  txt(ctx, 'crates · shelves · coils · nets', X + PAD, 507, { size: 12, weight: '700', color: PAL.muted, maxWidth: W - 20 });

  ctx.strokeStyle = 'rgba(201,164,90,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(X + PAD, 518.5);
  ctx.lineTo(X + W - PAD, 518.5);
  ctx.stroke();

  const stealth = ROUNDS_META.filter((r) => r.mode === 'stealth').length;
  const heist = ROUNDS_META.filter((r) => r.mode === 'HEIST').length;
  const l1 = `${ROUNDS_META.length} ROUNDS · ${ROUNDS_META.reduce((a, r) => a + r.wardens, 0)} WARDENS`;
  txt(ctx, l1, X + PAD, 540, { size: fitSize(ctx, l1, W - 20, 15, 11, '800'), weight: '800', color: PAL.cream });
  txt(ctx, '8 systems live in every round', X + PAD, 558, { size: 12, weight: '700', color: PAL.muted, maxWidth: W - 20 });
  txt(ctx, `${stealth} STEALTH · ${heist} HEIST`, X + PAD, 580, { size: 14, weight: '800', color: PAL.gold });
  txt(ctx, 'Every round pays in ledgers.', X + PAD, 600, { size: 12, weight: '700', color: PAL.muted, maxWidth: W - 20 });
  txt(ctx, 'Every ledger is a choice.', X + PAD, 616, { size: 12, weight: '700', color: PAL.muted, maxWidth: W - 20 });
}
