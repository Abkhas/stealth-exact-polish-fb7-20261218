// Footer strip: priced tool chips (active tool highlighted), controls, and scale counts with arithmetic.
import { FOOTER } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { TUNE } from '../data/tuning.js';
import { TOTAL_LEVELS, TOTAL_MEDALS, ROUNDS_META, VARIANTS_PER_ROUND } from '../data/rounds.js';
import { COVER_KINDS } from '../data/coverKinds.js';
import { panel, txt, fillRR, fitSize } from './text.js';
import { drawToolIcon } from './icons.js';
import { TOOL_ORDER, TOOL_NAMES } from '../systems/tools.js';

const TOOL_SUB = { cork: 'lure', lint: 'snuff lamp', pick: 'crack lock' };
const CHIP_X = [8, 152, 296];

export function drawFooter(ctx, S) {
  const { x, y, w, h } = FOOTER;
  panel(ctx, x, y, w, h, { r: 7 });
  ctx.save();
  ctx.translate(x, y);

  // Dividers.
  ctx.strokeStyle = 'rgba(224,181,106,0.3)';
  ctx.lineWidth = 1;
  for (const dx of [444, 678]) {
    ctx.beginPath();
    ctx.moveTo(dx + 0.5, 7);
    ctx.lineTo(dx + 0.5, h - 7);
    ctx.stroke();
  }

  // ---- priced tool chips 140x30 at x=8,152,296 y=3 ----
  TOOL_ORDER.forEach((tool, i) => {
    const cx = CHIP_X[i], cy = 3, cw = 140, ch = 30;
    const active = S.tools.active === tool;
    const count = S.tools[tool];
    fillRR(ctx, cx, cy, cw, ch, 5,
      active ? 'rgba(58,44,16,0.95)' : 'rgba(7,12,24,0.9)',
      active ? PAL.goldBright : 'rgba(224,181,106,0.42)',
      active ? 2 : 1);
    drawToolIcon(ctx, tool, cx + 15, cy + ch / 2, 11, active ? PAL.goldBright : PAL.cream);
    txt(ctx, `[${i + 1}] ${TOOL_NAMES[tool]} ×${count}`, cx + 28, cy + 12, {
      size: 12, weight: '800', color: active ? PAL.goldBright : PAL.cream, maxWidth: 86,
    });
    txt(ctx, active ? `${TOOL_SUB[tool]} · ACTIVE` : TOOL_SUB[tool], cx + 28, cy + 25, {
      size: 10.5, weight: '800', color: active ? PAL.gold : PAL.muted, maxWidth: 84,
    });
    txt(ctx, `$${TUNE.prices[tool]}`, cx + 134, cy + 25, { size: 11.5, weight: '800', color: PAL.gold, align: 'right' });
  });

  // ---- controls x=454 ----
  txt(ctx, 'WASD move · SHIFT sneak · E interact', 454, 15, { size: 11, weight: '800', color: PAL.cream, maxWidth: 220 });
  txt(ctx, 'CLICK throw · 1/2/3 tools · P pause · R retry', 454, 30, { size: 11, weight: '800', color: PAL.cream, maxWidth: 220 });

  // ---- counts x=688 ----
  const wardens = ROUNDS_META.reduce((a, r) => a + r.wardens, 0);
  const l1 = `${ROUNDS_META.length} rounds × ${VARIANTS_PER_ROUND} charts = ${TOTAL_LEVELS} levels`;
  const l2 = `${TOTAL_LEVELS} × 3 = ${TOTAL_MEDALS} medals · ${wardens} wardens · ${COVER_KINDS.length} cover kinds`;
  txt(ctx, l1, 688, 15, { size: fitSize(ctx, l1, 232, 11.5, 9.5, '800'), weight: '800', color: PAL.gold, maxWidth: 232 });
  txt(ctx, l2, 688, 30, { size: fitSize(ctx, l2, 232, 11.5, 9.5, '700'), weight: '700', color: PAL.muted, maxWidth: 232 });

  ctx.restore();
}
