// Noise rings and cork landing marks.
import { TAU } from '../src/config.js';
import { PAL } from '../data/palette.js';

const RING_COLORS = {
  amber: [255, 176, 60],
  gold: [246, 220, 156],
  cyan: [63, 224, 240],
  red: [255, 70, 88],
};

export function drawRings(ctx, S) {
  for (const r of S.rings) {
    const k = Math.min(1, r.t / r.dur);
    const ease = 1 - (1 - k) * (1 - k);
    const rad = r.r0 + (r.r1 - r.r0) * ease;
    const [cr, cg, cb] = RING_COLORS[r.color] || RING_COLORS.amber;
    const alpha = (1 - k) * 1.0;
    ctx.strokeStyle = `rgba(${cr},${cg},${cb},${alpha})`;
    ctx.lineWidth = 3.0 * (1 - k * 0.4);
    ctx.beginPath();
    ctx.arc(r.x, r.y, rad, 0, TAU);
    ctx.stroke();
  }
  for (const m of S.corkMarks || []) {
    const a = Math.max(0, Math.min(1, m.t / 1.6));
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(-0.5);
    ctx.fillStyle = `rgba(217,167,102,${0.35 + a * 0.5})`;
    ctx.strokeStyle = 'rgba(40,22,8,0.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-5, -2.5);
    ctx.lineTo(4.5, -3.5);
    ctx.lineTo(5.5, 2.5);
    ctx.lineTo(-4, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
