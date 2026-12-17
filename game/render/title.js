// Campaign title screen: giant serif title, tagline, left rounds panel, right hands panel,
// centre medallion, start button and the scale footer strip.
import { W, H, TAU, FONT_SERIF, TITLE, TAGLINE } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { TUNE } from '../data/tuning.js';
import { ROUNDS_META, TOTAL_LEVELS, TOTAL_MEDALS, VARIANTS_PER_ROUND } from '../data/rounds.js';
import { COVER_KINDS } from '../data/coverKinds.js';
import { fmtTime, fmtMoney } from '../src/math.js';
import { isRoundUnlocked, roundMedalCount, roundClearedCount, clearedLevels, totalMedals, levelMedals } from '../state/campaign.js';
import { panel, txt, fillRR, gradTxt, rr, fitSize } from './text.js';
import { drawLedger, drawAnchor, drawLock, drawMedal, drawToolIcon } from './icons.js';

export const TITLE_START = { x: 362, y: 486, w: 300, h: 42 };
export const TITLE_ROW = { x: 36, y: 270, w: 296, rowH: 23.5, top: 240 };

function rowRect(i) {
  return { x: TITLE_ROW.x + 6, y: TITLE_ROW.y + i * TITLE_ROW.rowH, w: TITLE_ROW.w - 12, h: TITLE_ROW.rowH - 1.5 };
}

export function titleRowAt(mx, my) {
  for (let i = 0; i < ROUNDS_META.length; i++) {
    const r = rowRect(i);
    if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) return i;
  }
  return -1;
}

function drawBackdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b1630');
  g.addColorStop(0.55, '#081120');
  g.addColorStop(1, '#040810');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Tide waves.
  ctx.save();
  ctx.strokeStyle = 'rgba(63,224,240,0.09)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 268 + row * 46 + Math.sin(x * 0.018 + row * 1.3) * 9;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  // Vignette.
  const v = ctx.createRadialGradient(W / 2, 280, 120, W / 2, 320, 640);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  // Brass frame.
  ctx.strokeStyle = PAL.goldDeep;
  ctx.lineWidth = 3;
  rr(ctx, 8, 8, W - 16, H - 16, 10);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(246,220,156,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, 13, 13, W - 26, H - 26, 7);
  ctx.stroke();
}

function drawMedallion(ctx, cx, cy, r) {
  // Outer brass ring.
  const ring = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  ring.addColorStop(0, '#f6dc9c');
  ring.addColorStop(0.5, '#b98a3e');
  ring.addColorStop(1, '#6e5226');
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#0a1428';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 9, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(63,224,240,0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 15, 0, TAU);
  ctx.stroke();
  // Wave marks inside.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 10, 0, TAU);
  ctx.clip();
  ctx.strokeStyle = 'rgba(63,224,240,0.30)';
  ctx.lineWidth = 2.2;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = cx - r; x <= cx + r; x += 8) {
      const y = cy + 22 + row * 15 + Math.sin(x * 0.07 + row) * 4;
      if (x === cx - r) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  // Ledger + anchor.
  drawLedger(ctx, cx, cy - 12, 24, PAL.goldBright, true);
  drawAnchor(ctx, cx, cy + 30, 16, '#9fdce6');
  // Rivets.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.fillStyle = '#f6dc9c';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * (r - 4.5), cy + Math.sin(a) * (r - 4.5), 2.2, 0, TAU);
    ctx.fill();
  }
}

export function renderTitle(ctx, camp, opts = {}) {
  const selected = Math.max(1, Math.min(ROUNDS_META.length, opts.selected || camp.lastRound || 1));
  const meta = ROUNDS_META[selected - 1];
  const unlocked = isRoundUnlocked(camp, selected);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawBackdrop(ctx);

  // ---- Title block ----
  txt(ctx, 'TIDEWATCH CUSTOMS HOUSE · A STEALTH CAMPAIGN', W / 2, 34, {
    size: 13, weight: '800', color: PAL.gold, align: 'center',
  });
  gradTxt(ctx, 'THE TIDEWATCH', W / 2, 96, { size: 60, weight: '700', family: FONT_SERIF, strokeW: 4 });
  gradTxt(ctx, 'LEDGER', W / 2, 190, { size: 108, weight: '700', family: FONT_SERIF, strokeW: 5 });
  // Side flourishes.
  for (const s of [-1, 1]) {
    ctx.strokeStyle = 'rgba(201,164,90,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 + s * 160, 156);
    ctx.lineTo(W / 2 + s * 300, 156);
    ctx.stroke();
    ctx.fillStyle = PAL.goldBright;
    ctx.beginPath();
    ctx.arc(W / 2 + s * 308, 156, 4, 0, TAU);
    ctx.fill();
  }
  txt(ctx, TAGLINE, W / 2, 222, { size: 16.5, weight: '700', color: '#e9dcc0', align: 'center' });

  // ---- Left: ROUNDS ----
  panel(ctx, 36, 240, 296, 334);
  txt(ctx, 'ROUNDS', 48, 261, { size: 13, weight: '800', color: PAL.gold });
  txt(ctx, `${ROUNDS_META.length} named · par times`, 320, 261, { size: 11, weight: '700', color: PAL.muted, align: 'right' });
  ROUNDS_META.forEach((r, i) => {
    const rc = rowRect(i);
    const open = isRoundUnlocked(camp, r.id);
    const sel = r.id === selected;
    const cleared = roundClearedCount(camp, r.id) > 0;
    if (sel) fillRR(ctx, rc.x, rc.y, rc.w, rc.h, 4, 'rgba(201,164,90,0.22)', PAL.goldBright, 1.6);
    else if (i % 2 === 1) fillRR(ctx, rc.x, rc.y, rc.w, rc.h, 4, 'rgba(255,255,255,0.025)');
    const cy = rc.y + rc.h / 2 + 0.5;
    // Disc.
    ctx.fillStyle = sel ? PAL.goldBright : cleared ? '#4fbf8f' : open ? '#3a5a8c' : '#2a3142';
    ctx.beginPath();
    ctx.arc(rc.x + 13, cy, 6, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Number.
    txt(ctx, String(r.id), rc.x + 13, cy + 0.5, {
      size: 10, weight: '800', color: sel ? '#1a1206' : '#0b1220', align: 'center', baseline: 'middle',
    });
    // Name.
    const nameCol = sel ? PAL.goldBright : open ? PAL.cream : PAL.dim;
    const ns = fitSize(ctx, r.name, 122, 14, 10.5, '800');
    txt(ctx, r.name, rc.x + 26, cy + 1, { size: ns, weight: '800', color: nameCol, baseline: 'middle' });
    // Mode chip.
    const isHeist = r.mode === 'HEIST';
    const mCol = isHeist ? PAL.cyan : PAL.green;
    fillRR(ctx, rc.x + 152, cy - 8, 62, 16, 4, 'rgba(6,11,22,0.9)', mCol, 1.1);
    txt(ctx, r.mode, rc.x + 183, cy + 0.5, { size: 9.5, weight: '800', color: mCol, align: 'center', baseline: 'middle' });
    // Par.
    txt(ctx, fmtTime(r.par).slice(0, 4), rc.x + rc.w - 8, cy + 1, {
      size: 12, weight: '800', color: open ? PAL.gold : PAL.dim, align: 'right', baseline: 'middle',
    });
    if (!open) drawLock(ctx, rc.x + 236, cy, 5.5, PAL.dim, false);
  });

  // ---- Right: IN YOUR HANDS ----
  panel(ctx, 692, 240, 296, 334);
  txt(ctx, 'IN YOUR HANDS', 704, 261, { size: 13, weight: '800', color: PAL.gold });
  const hands = [
    ['WASD / arrows', 'move'],
    ['SHIFT', 'sneak — quiet steps'],
    ['E', 'interact · take · bank'],
    ['CLICK', 'throw active tool'],
    ['1 · 2 · 3', 'cork · lint · pick'],
    ['P / ESC · R · L', 'pause · retry · rounds'],
  ];
  hands.forEach(([k, v], i) => {
    const y = 283 + i * 17;
    txt(ctx, k, 704, y, { size: 12, weight: '800', color: PAL.goldBright });
    txt(ctx, v, 826, y, { size: 12, weight: '700', color: PAL.cream, maxWidth: 150 });
  });
  // Priced tools.
  ctx.strokeStyle = 'rgba(201,164,90,0.3)';
  ctx.beginPath(); ctx.moveTo(704, 381.5); ctx.lineTo(976, 381.5); ctx.stroke();
  txt(ctx, 'PRICED TOOLS', 704, 397, { size: 11, weight: '800', color: PAL.gold });
  const tools = [
    ['cork', `CORK ${fmtMoney(TUNE.prices.cork)} — decoy clatter`],
    ['lint', `LINT ${fmtMoney(TUNE.prices.lint)} — snuff a lamp 12s`],
    ['pick', `PICK ${fmtMoney(TUNE.prices.pick)} — crack a desk lock`],
  ];
  tools.forEach(([tool, label], i) => {
    const y = 416 + i * 18;
    drawToolIcon(ctx, tool, 712, y - 4, 7, PAL.cream);
    txt(ctx, label, 724, y, { size: 11.5, weight: '700', color: PAL.cream, maxWidth: 256 });
  });
  ctx.beginPath(); ctx.moveTo(704, 466.5); ctx.lineTo(976, 466.5); ctx.stroke();
  txt(ctx, 'THE DECISION', 704, 481, { size: 11, weight: '800', color: PAL.gold });
  txt(ctx, `BANK ${fmtMoney(TUNE.bankValue)}`, 704, 497, { size: 12.5, weight: '800', color: '#9ff0cc' });
  txt(ctx, 'safe · bell rings · WARY +15%', 786, 497, { size: 11.5, weight: '700', color: PAL.cream, maxWidth: 190 });
  txt(ctx, `CARRY ${fmtMoney(TUNE.carryValue)}`, 704, 513, { size: 12.5, weight: '800', color: '#a8f6ff' });
  txt(ctx, 'louder steps · catch loses all', 792, 513, { size: 11.5, weight: '700', color: PAL.cream, maxWidth: 184 });
  ctx.beginPath(); ctx.moveTo(704, 523.5); ctx.lineTo(976, 523.5); ctx.stroke();
  txt(ctx, 'FORECAST', 704, 538, { size: 11, weight: '800', color: PAL.gold });
  txt(ctx, 'RAIN masks steps · SHADE hides', 704, 553, { size: 11.5, weight: '700', color: PAL.cream, maxWidth: 270 });
  txt(ctx, 'TIDE BELL masks every step', 704, 567, { size: 11.5, weight: '700', color: PAL.cream, maxWidth: 270 });

  // ---- Centre column ----
  drawMedallion(ctx, 512, 346, 84);

  // Round info.
  txt(ctx, `ROUND ${meta.id} · ${meta.name.toUpperCase()}`, W / 2, 456, {
    size: fitSize(ctx, `ROUND ${meta.id} · ${meta.name.toUpperCase()}`, 340, 21, 14, '800'), weight: '800', color: PAL.goldBright, align: 'center',
  });
  const mCol = meta.mode === 'HEIST' ? PAL.cyan : PAL.green;
  txt(ctx, `${meta.mode} · PAR ${fmtTime(meta.par).slice(0, 4)} · ${meta.wardens} WARDENS`, W / 2, 474, {
    size: 12.5, weight: '800', color: mCol, align: 'center',
  });

  // Start button.
  const b = TITLE_START;
  const bg = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  bg.addColorStop(0, unlocked ? '#f6dc9c' : '#5a5a5a');
  bg.addColorStop(1, unlocked ? '#b98a3e' : '#3a3a3a');
  fillRR(ctx, b.x, b.y, b.w, b.h, 9, bg, unlocked ? '#fff0c8' : '#777', 2);
  txt(ctx, unlocked ? `PRESS ENTER — START ROUND ${meta.id}` : `ROUND ${meta.id} LOCKED — CLEAR ROUND ${meta.id - 1}`, W / 2, b.y + b.h / 2 + 1, {
    size: 15.5, weight: '800', color: unlocked ? '#1a1206' : '#ccc', align: 'center', baseline: 'middle', maxWidth: b.w - 16,
  });
  txt(ctx, '↑ ↓ choose round · ENTER start · L rounds list', W / 2, 549, {
    size: 12, weight: '700', color: PAL.muted, align: 'center',
  });

  // ---- Footer strip ----
  panel(ctx, 36, 584, 952, 44);
  const l1 = `${ROUNDS_META.length} ROUNDS · ${ROUNDS_META.reduce((a, r) => a + r.wardens, 0)} WARDENS · 8 SYSTEMS · ${TOTAL_LEVELS} TIDE CHARTS · ${TOTAL_MEDALS.toLocaleString('en-US')} MEDALS · ${COVER_KINDS.length} COVER KINDS`;
  txt(ctx, l1, W / 2, 601, { size: fitSize(ctx, l1, 920, 13.5, 10, '800'), weight: '800', color: PAL.goldBright, align: 'center' });
  const l2 = `Cleared ${clearedLevels(camp)} / ${TOTAL_LEVELS} charts · ${totalMedals(camp).toLocaleString('en-US')} / ${TOTAL_MEDALS.toLocaleString('en-US')} medals · ${ROUNDS_META.length} rounds × ${VARIANTS_PER_ROUND} charts × 3 medals = ${TOTAL_LEVELS} levels`;
  txt(ctx, l2, W / 2, 618, { size: fitSize(ctx, l2, 920, 11.5, 9.5, '700'), weight: '700', color: PAL.cream, align: 'center' });

  void roundMedalCount; void levelMedals; void drawMedal;
  ctx.restore();
}
