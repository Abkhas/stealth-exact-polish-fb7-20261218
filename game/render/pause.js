// Pause overlay and round-complete overlay with buttons (hit rects exported for main.js).
import { W, H, TAU, FONT_SERIF } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { fmtMoney, fmtTime } from '../src/math.js';
import { panel, txt, fillRR, rr } from './text.js';
import { drawMedal, drawCharter } from './icons.js';

export const PAUSE_BUTTONS = [
  { id: 'resume', label: 'RESUME  (P / ESC)', x: 362, y: 356, w: 300, h: 42 },
  { id: 'retry', label: 'RETRY ROUND  (R)', x: 362, y: 406, w: 300, h: 42 },
  { id: 'rounds', label: 'ROUNDS LIST  (L)', x: 362, y: 456, w: 300, h: 42 },
];

export const COMPLETE_BUTTONS = [
  { id: 'next', label: 'NEXT ROUND  (ENTER)', x: 362, y: 470, w: 300, h: 42 },
  { id: 'retry', label: 'RETRY  (R)', x: 362, y: 520, w: 300, h: 42 },
  { id: 'rounds', label: 'ROUNDS LIST  (L)', x: 362, y: 570, w: 300, h: 42 },
];

function button(ctx, b, primary) {
  const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  if (primary) {
    g.addColorStop(0, '#f6dc9c');
    g.addColorStop(1, '#b98a3e');
  } else {
    g.addColorStop(0, '#1a2a48');
    g.addColorStop(1, '#0e1a30');
  }
  fillRR(ctx, b.x, b.y, b.w, b.h, 8, g, primary ? '#fff0c8' : PAL.gold, 2);
  txt(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, {
    size: 15, weight: '800', color: primary ? '#1a1206' : PAL.cream, align: 'center', baseline: 'middle',
  });
}

export function buttonAt(list, mx, my) {
  for (const b of list) {
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) return b.id;
  }
  return null;
}

export function drawPause(ctx, S) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,6,14,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 292, 196, 440, 330, { r: 10 });
  txt(ctx, 'PAUSED', W / 2, 250, { size: 40, weight: '700', family: FONT_SERIF, color: PAL.goldBright, align: 'center' });
  txt(ctx, `ROUND ${S.meta.id} · ${S.meta.name}`, W / 2, 280, { size: 15, weight: '800', color: PAL.cream, align: 'center' });
  txt(ctx, `Time ${fmtTime(S.time)} · Par ${fmtTime(S.meta.par).slice(0, 4)} · Alarm ${Math.round(S.alarm)}%`, W / 2, 304, {
    size: 13, weight: '700', color: PAL.muted, align: 'center',
  });
  for (const b of PAUSE_BUTTONS) button(ctx, b, b.id === 'resume');
  txt(ctx, 'Every round: 3 medals — HUSH · SWIFT · CLEAN', W / 2, 514, { size: 12, weight: '700', color: PAL.muted, align: 'center' });
  ctx.restore();
}

export function drawComplete(ctx, S) {
  const f = S.finished;
  if (!f) return;
  ctx.save();
  ctx.fillStyle = 'rgba(3,6,14,0.74)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 292, 76, 440, 540, { r: 10 });
  txt(ctx, 'ROUND CLEAR', W / 2, 128, { size: 36, weight: '700', family: FONT_SERIF, color: PAL.goldBright, align: 'center' });
  txt(ctx, `ROUND ${S.meta.id} · ${S.meta.name} · ${S.meta.mode}`, W / 2, 154, { size: 14, weight: '800', color: PAL.cream, align: 'center' });

  // Score.
  drawCharter(ctx, W / 2 - 96, 196, 15, PAL.cyan, true);
  txt(ctx, fmtMoney(f.score), W / 2 + 14, 214, { size: 44, weight: '800', color: PAL.goldBright, align: 'center' });
  txt(ctx, 'CHARTER SCORE', W / 2, 236, { size: 12, weight: '800', color: PAL.muted, align: 'center' });

  // Breakdown lines.
  const lines = [
    [`BANKED ${fmtMoney(f.banked)}`, 'kept in hand', '#9ff0cc'],
    [`CARRIED ${f.carried} × $360 = ${fmtMoney(f.carryValue)}`, 'paid at the night gate', '#a8f6ff'],
    [`TIME ${fmtTime(f.time)}`, f.time <= S.meta.par ? `SWIFT (par ${fmtTime(S.meta.par).slice(0, 4)})` : `over par ${fmtTime(S.meta.par).slice(0, 4)}`, f.time <= S.meta.par ? PAL.green : PAL.coral],
  ];
  lines.forEach(([a, b, col], i) => {
    const y = 264 + i * 19;
    txt(ctx, a, 322, y, { size: 13, weight: '800', color: col });
    txt(ctx, b, 702, y, { size: 12.5, weight: '700', color: PAL.cream, align: 'right' });
  });

  // Medals.
  const m = f.medals || {};
  const medalDefs = [
    ['hush', 'HUSH', 'never SEEN'],
    ['swift', 'SWIFT', `time ≤ par`],
    ['clean', 'CLEAN', 'never caught'],
  ];
  medalDefs.forEach(([kind, name, sub], i) => {
    const cx = 372 + i * 140, cy = 372;
    const on = !!m[kind];
    ctx.fillStyle = on ? 'rgba(201,164,90,0.14)' : 'rgba(255,255,255,0.03)';
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = on ? PAL.goldBright : 'rgba(120,120,130,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawMedal(ctx, kind, cx, cy, 21, on);
    txt(ctx, name, cx, cy + 46, { size: 14, weight: '800', color: on ? PAL.goldBright : PAL.dim, align: 'center' });
    txt(ctx, sub, cx, cy + 61, { size: 11.5, weight: '700', color: on ? PAL.cream : PAL.dim, align: 'center' });
  });
  txt(ctx, `${f.medalCount} / 3 medals this run · caught ${f.caught} · seen ${f.seen}`, W / 2, 452, {
    size: 12.5, weight: '800', color: PAL.muted, align: 'center',
  });

  for (const b of COMPLETE_BUTTONS) button(ctx, b, b.id === 'next');
  ctx.restore();
  void rr;
}
