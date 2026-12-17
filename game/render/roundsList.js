// Rounds list screen: 12 cards (2 columns x 6 rows) with mode, par, chart and medal progress.
import { W, H, TAU, FONT_SERIF, TITLE } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { ROUNDS_META, VARIANTS_PER_ROUND, TOTAL_LEVELS, TOTAL_MEDALS } from '../data/rounds.js';
import { fmtTime } from '../src/math.js';
import { isRoundUnlocked, roundMedalCount, roundClearedCount, clearedLevels, totalMedals, nextChart } from '../state/campaign.js';
import { panel, txt, fillRR, rr, fitSize } from './text.js';
import { drawLock, drawMedal } from './icons.js';

const CARD_W = 456, CARD_H = 72, GAP = 10, X0 = 56, Y0 = 100;

export function roundCardRect(i) {
  const col = i % 2, row = Math.floor(i / 2);
  return { x: X0 + col * (CARD_W + 0), y: Y0 + row * (CARD_H + GAP), w: CARD_W, h: CARD_H };
}

export function roundCardAt(mx, my) {
  for (let i = 0; i < ROUNDS_META.length; i++) {
    const r = roundCardRect(i);
    if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) return ROUNDS_META[i].id;
  }
  return 0;
}

export function renderRounds(ctx, camp, opts = {}) {
  const selected = opts.selected || camp.lastRound || 1;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b1630');
  bg.addColorStop(1, '#040810');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = PAL.goldDeep;
  ctx.lineWidth = 3;
  rr(ctx, 8, 8, W - 16, H - 16, 10);
  ctx.stroke();

  txt(ctx, TITLE, X0, 46, { size: 32, weight: '700', family: FONT_SERIF, color: PAL.goldBright });
  txt(ctx, `ROUNDS · 12 rounds × ${VARIANTS_PER_ROUND} tide charts = ${TOTAL_LEVELS} levels · ${TOTAL_MEDALS.toLocaleString('en-US')} medals`, X0, 68, {
    size: 13.5, weight: '800', color: PAL.cream,
  });
  txt(ctx, 'ESC or L — back to title', W - X0, 46, { size: 13, weight: '800', color: PAL.muted, align: 'right' });
  txt(ctx, `Cleared ${clearedLevels(camp)} / ${TOTAL_LEVELS} · ${totalMedals(camp).toLocaleString('en-US')} / ${TOTAL_MEDALS.toLocaleString('en-US')} medals`, W - X0, 68, {
    size: 13, weight: '800', color: PAL.gold, align: 'right',
  });

  ROUNDS_META.forEach((r, i) => {
    const c = roundCardRect(i);
    const open = isRoundUnlocked(camp, r.id);
    const sel = r.id === selected;
    const cleared = roundClearedCount(camp, r.id);
    const medals = roundMedalCount(camp, r.id);
    const isHeist = r.mode === 'HEIST';
    const mCol = isHeist ? PAL.cyan : PAL.green;

    panel(ctx, c.x, c.y, c.w, c.h, { r: 7, edge: sel ? PAL.goldBright : open ? '#7d6636' : '#3a3f4c' });
    if (sel && open) fillRR(ctx, c.x + 2, c.y + 2, c.w - 4, c.h - 4, 5, null, 'rgba(246,220,156,0.5)', 1.2);

    // Disc.
    const dx = c.x + 30, dy = c.y + c.h / 2;
    ctx.fillStyle = !open ? '#2a3142' : cleared > 0 ? '#3fbf8f' : sel ? PAL.goldBright : '#3a5a8c';
    ctx.beginPath();
    ctx.arc(dx, dy, 17, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    txt(ctx, String(r.id), dx, dy + 1, { size: 16, weight: '800', color: !open ? '#8a90a0' : '#0b1220', align: 'center', baseline: 'middle' });

    // Name + meta.
    const nameCol = !open ? PAL.dim : sel ? PAL.goldBright : PAL.cream;
    txt(ctx, r.name, c.x + 58, c.y + 27, { size: fitSize(ctx, r.name, 230, 19, 13, '800'), weight: '800', color: nameCol });
    const sub = `${r.mode} · PAR ${fmtTime(r.par).slice(0, 4)} · ${r.wardens} WARDENS`;
    txt(ctx, sub, c.x + 58, c.y + 44, { size: 12, weight: '800', color: open ? mCol : PAL.dim });

    // Progress bar + counts.
    const bx = c.x + 58, by = c.y + 52, bw = 200, bh = 8;
    fillRR(ctx, bx, by, bw, bh, 4, 'rgba(4,8,16,0.9)', 'rgba(201,164,90,0.35)', 1);
    const frac = Math.min(1, medals / (VARIANTS_PER_ROUND * 3));
    if (frac > 0) fillRR(ctx, bx + 1, by + 1, Math.max(3, (bw - 2) * frac), bh - 2, 3, sel ? PAL.goldBright : '#c9a45a');
    txt(ctx, `${medals}/${VARIANTS_PER_ROUND * 3} medals · ${cleared}/${VARIANTS_PER_ROUND} charts`, c.x + 268, c.y + 60, {
      size: 11.5, weight: '800', color: open ? PAL.cream : PAL.dim,
    });

    // Right block: status / lock.
    if (!open) {
      drawLock(ctx, c.x + c.w - 34, c.y + 30, 9, PAL.dim, false);
      txt(ctx, 'LOCKED', c.x + c.w - 14, c.y + 52, { size: 12, weight: '800', color: PAL.dim, align: 'right' });
    } else {
      txt(ctx, sel ? 'SELECTED' : 'OPEN', c.x + c.w - 14, c.y + 26, {
        size: 12, weight: '800', color: sel ? PAL.goldBright : PAL.muted, align: 'right',
      });
      txt(ctx, `START ▶`, c.x + c.w - 14, c.y + 52, { size: 13, weight: '800', color: mCol, align: 'right' });
      if (cleared > 0) drawMedal(ctx, 'hush', c.x + c.w - 66, c.y + 24, 8, true);
    }
  });

  const selMeta = ROUNDS_META[selected - 1];
  const unlocked = isRoundUnlocked(camp, selected);
  txt(ctx, unlocked
    ? `ENTER — start Round ${selected} · ${selMeta.name} (chart ${nextChart(camp, selected) + 1}) · ↑ ↓ select · click a card`
    : `Round ${selected} is locked — clear Round ${selected - 1} first`, W / 2, 622, {
    size: 13.5, weight: '800', color: unlocked ? PAL.goldBright : PAL.muted, align: 'center',
  });
  ctx.restore();
}
