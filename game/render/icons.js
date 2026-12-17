// Small vector icons: tools, medals, locks, ledgers, anchors. No emoji, no bitmaps.
import { TAU } from '../src/config.js';

export function drawCorkIcon(ctx, cx, cy, s, color = '#d9a766') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.5);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(40,22,8,0.9)';
  ctx.lineWidth = Math.max(1, s * 0.09);
  ctx.beginPath();
  ctx.moveTo(-s * 0.55, -s * 0.3);
  ctx.lineTo(s * 0.45, -s * 0.42);
  ctx.lineTo(s * 0.58, s * 0.3);
  ctx.lineTo(-s * 0.42, s * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(90,50,18,0.55)';
  for (const [dx, dy] of [[-0.2, -0.05], [0.15, 0.1], [0.28, -0.18]]) {
    ctx.beginPath();
    ctx.arc(dx * s, dy * s, s * 0.07, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function drawLintIcon(ctx, cx, cy, s, color = '#cfd6e6') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(30,36,52,0.9)';
  ctx.lineWidth = Math.max(1, s * 0.08);
  ctx.beginPath();
  ctx.moveTo(-s * 0.55, s * 0.25);
  ctx.quadraticCurveTo(-s * 0.5, -s * 0.45, -s * 0.05, -s * 0.2);
  ctx.quadraticCurveTo(s * 0.2, -s * 0.6, s * 0.45, -s * 0.15);
  ctx.quadraticCurveTo(s * 0.65, s * 0.2, s * 0.25, s * 0.35);
  ctx.quadraticCurveTo(-s * 0.1, s * 0.55, -s * 0.55, s * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(70,80,104,0.8)';
  ctx.lineWidth = Math.max(1, s * 0.07);
  ctx.beginPath();
  ctx.moveTo(-s * 0.25, s * 0.05);
  ctx.quadraticCurveTo(0, -s * 0.15, s * 0.25, s * 0.05);
  ctx.stroke();
  ctx.restore();
}

export function drawPickIcon(ctx, cx, cy, s, color = '#e2c27a') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.45);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.5, s * 0.16);
  ctx.beginPath();
  ctx.moveTo(-s * 0.15, s * 0.55);
  ctx.lineTo(-s * 0.05, -s * 0.25);
  ctx.stroke();
  ctx.lineWidth = Math.max(1.5, s * 0.14);
  ctx.beginPath();
  ctx.moveTo(-s * 0.45, -s * 0.2);
  ctx.quadraticCurveTo(-s * 0.05, -s * 0.62, s * 0.42, -s * 0.3);
  ctx.stroke();
  ctx.restore();
}

export function drawToolIcon(ctx, tool, cx, cy, s, color) {
  if (tool === 'cork') drawCorkIcon(ctx, cx, cy, s, color);
  else if (tool === 'lint') drawLintIcon(ctx, cx, cy, s, color);
  else drawPickIcon(ctx, cx, cy, s, color);
}

export function drawLock(ctx, cx, cy, s, color = '#e2c27a', open = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.4, s * 0.16);
  ctx.beginPath();
  if (open) {
    ctx.arc(s * 0.18, -s * 0.22, s * 0.3, Math.PI, TAU * 0.98);
  } else {
    ctx.arc(0, -s * 0.2, s * 0.3, Math.PI, TAU);
  }
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillRect(-s * 0.46, -s * 0.12, s * 0.92, s * 0.7);
  ctx.fillStyle = 'rgba(20,16,8,0.85)';
  ctx.beginPath();
  ctx.arc(0, s * 0.16, s * 0.12, 0, TAU);
  ctx.fill();
  ctx.fillRect(-s * 0.05, s * 0.16, s * 0.1, s * 0.24);
  ctx.restore();
}

export function drawLedger(ctx, cx, cy, s, color = '#3fe0f0', glow = false) {
  ctx.save();
  ctx.translate(cx, cy);
  if (glow) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.4);
    g.addColorStop(0, 'rgba(63,224,240,0.42)');
    g.addColorStop(1, 'rgba(63,224,240,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, s * 2.4, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(6,26,34,0.95)';
  ctx.lineWidth = Math.max(1, s * 0.14);
  ctx.beginPath();
  ctx.rect(-s * 0.85, -s * 0.62, s * 1.7, s * 1.24);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(240,250,252,0.92)';
  ctx.fillRect(-s * 0.66, -s * 0.42, s * 1.32, s * 0.84);
  ctx.strokeStyle = 'rgba(20,60,72,0.55)';
  ctx.lineWidth = Math.max(0.8, s * 0.09);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, -s * 0.2 + i * s * 0.24);
    ctx.lineTo(s * 0.5, -s * 0.2 + i * s * 0.24);
    ctx.stroke();
  }
  ctx.fillStyle = '#e2c27a';
  ctx.fillRect(-s * 0.1, -s * 0.62, s * 0.2, s * 1.24);
  ctx.restore();
}

export function drawAnchor(ctx, cx, cy, s, color = '#c9a45a') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.4, s * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -s * 0.62, s * 0.18, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.44);
  ctx.lineTo(0, s * 0.62);
  ctx.moveTo(-s * 0.34, -s * 0.2);
  ctx.lineTo(s * 0.34, -s * 0.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, s * 0.08, s * 0.56, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();
  ctx.restore();
}

// Medal disc: kind = hush (eye) | swift (hourglass) | clean (shield).
export function drawMedal(ctx, kind, cx, cy, r, on = true) {
  ctx.save();
  ctx.translate(cx, cy);
  const ring = on ? '#f6dc9c' : '#4a4f60';
  const face = on ? '#c9a45a' : '#232838';
  const ink = on ? '#1a1408' : '#5c6274';
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  g.addColorStop(0, on ? '#fbe7b4' : '#343a4e');
  g.addColorStop(1, face);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = ring;
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.stroke();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = Math.max(1.2, r * 0.11);
  ctx.lineCap = 'round';
  if (kind === 'hush') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, 0);
    ctx.quadraticCurveTo(0, -r * 0.48, r * 0.5, 0);
    ctx.quadraticCurveTo(0, r * 0.48, -r * 0.5, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.17, 0, TAU);
    ctx.fill();
  } else if (kind === 'swift') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.46);
    ctx.lineTo(r * 0.34, -r * 0.46);
    ctx.lineTo(-r * 0.34, r * 0.46);
    ctx.lineTo(r * 0.34, r * 0.46);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, r * 0.22);
    ctx.lineTo(r * 0.22, r * 0.22);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.52);
    ctx.lineTo(r * 0.42, -r * 0.32);
    ctx.lineTo(r * 0.36, r * 0.16);
    ctx.lineTo(0, r * 0.54);
    ctx.lineTo(-r * 0.36, r * 0.16);
    ctx.lineTo(-r * 0.42, -r * 0.32);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, 0);
    ctx.lineTo(-r * 0.03, r * 0.16);
    ctx.lineTo(r * 0.22, -r * 0.16);
    ctx.stroke();
  }
  ctx.restore();
}
