// Weather and screen effects: cloud-shade ellipse, rain streaks, tide-bell pulse, catch flash, eye flash.
import { TAU } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { txt } from './text.js';

const BW = 784, BH = 528;

export function drawShade(ctx, S) {
  const e = S.weather && S.weather.shadeEllipse;
  if (!e) return;
  const active = S.weather.shade.active;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(1, e.ry / e.rx);
  const r = e.rx;
  const g = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
  g.addColorStop(0, active ? 'rgba(46,36,104,0.50)' : 'rgba(40,32,92,0.34)');
  g.addColorStop(0.7, active ? 'rgba(34,28,84,0.32)' : 'rgba(30,26,76,0.20)');
  g.addColorStop(1, 'rgba(26,22,66,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = active ? 'rgba(176,160,255,0.55)' : 'rgba(150,140,230,0.28)';
  ctx.lineWidth = 2 / (e.ry / e.rx);
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, r - 3, 0, TAU);
  ctx.stroke();
  ctx.restore();
  txt(ctx, active ? 'CLOUD SHADE' : 'shade', e.x, e.y - e.ry + 12, {
    size: active ? 11.5 : 10.5, weight: '800',
    color: active ? '#cfc4ff' : 'rgba(180,170,240,0.6)', align: 'center', shadow: true,
  });
}

export function drawWeatherFx(ctx, S) {
  const W = S.weather;
  if (!W) return;
  // Rain streaks.
  if (W.rain.active) {
    ctx.save();
    ctx.strokeStyle = 'rgba(170,205,255,0.30)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 70; i++) {
      const seed = (i * 97.13) % 1;
      const x = ((i * 131 + S.time * 260 * (0.7 + seed * 0.6)) % (BW + 60)) - 30;
      const y = ((i * 71.7 + S.time * 420 * (0.7 + seed * 0.6)) % (BH + 40)) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 13);
    }
    ctx.stroke();
    ctx.restore();
  }
  // Tide-bell pulse on the board border.
  if (W.bell.active) {
    const pulse = 0.5 + 0.5 * Math.sin(S.time * 9);
    ctx.save();
    ctx.strokeStyle = `rgba(255,196,100,${0.45 + pulse * 0.4})`;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, BW - 6, BH - 6);
    ctx.restore();
    txt(ctx, 'TIDE BELL — footfall masked', BW / 2, 24, {
      size: 13, weight: '800', color: '#ffe2b0', align: 'center', shadow: true,
    });
  }
  // Desk bell flash.
  if (S.bellFlash > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,196,100,${Math.min(0.9, S.bellFlash)})`;
    ctx.lineWidth = 5;
    ctx.strokeRect(2.5, 2.5, BW - 5, BH - 5);
    ctx.restore();
  }
  // Catch flash.
  if (S.flash) {
    const a = Math.max(0, S.flash.t / 0.55);
    ctx.fillStyle = `rgba(255,60,80,${a * 0.32})`;
    ctx.fillRect(0, 0, BW, BH);
  }
  // Brass eye flash.
  if (S.eyeFlash > 0) {
    const a = Math.min(1, S.eyeFlash);
    ctx.save();
    ctx.strokeStyle = `rgba(255,70,88,${a * 0.85})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, BW - 8, BH - 8);
    ctx.restore();
  }
}
