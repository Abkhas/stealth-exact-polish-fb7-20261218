// Noise rings and chalk landing marks.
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
    ctx.fillStyle = `rgba(246,238,220,${0.45 + a * 0.5})`;
    ctx.strokeStyle = 'rgba(40,46,58,0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-6, -2.8, 12, 5.6, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
