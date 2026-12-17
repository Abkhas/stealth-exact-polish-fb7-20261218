// 20 cover kinds drawn as small vector props. Tall cover gets a drop shadow and a lit top edge.
import { TAU } from '../src/config.js';

const CELL = 16;

function shadow(ctx, x, y, w, h, tall) {
  if (!tall) return;
  ctx.fillStyle = 'rgba(2,5,12,0.5)';
  ctx.fillRect(x + 3, y + 4, w, h);
}

function box(ctx, x, y, w, h, fill, edge, hi) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2);
  if (hi) {
    ctx.fillStyle = hi;
    ctx.fillRect(x + 1.5, y + 1.5, w - 3, 2);
  }
}

function crate(ctx, x, y, w, h, tone = '#8a5a2e') {
  box(ctx, x, y, w, h, tone, '#3a2210', 'rgba(255,220,160,0.28)');
  ctx.strokeStyle = 'rgba(40,22,8,0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + w - 2, y + h - 2);
  ctx.moveTo(x + w - 2, y + 2); ctx.lineTo(x + 2, y + h - 2);
  ctx.stroke();
}

function barrel(ctx, cx, cy, r) {
  ctx.fillStyle = '#5d3d22';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#2c1a0c';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = '#c9a45a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 2.2, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,160,0.25)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.22, 0, TAU);
  ctx.fill();
}

export function drawCover(ctx, c) {
  const x = c.x * CELL, y = c.y * CELL, w = c.w * CELL, h = c.h * CELL;
  const cx = x + w / 2, cy = y + h / 2;
  shadow(ctx, x, y, w, h, c.tall);
  switch (c.kind) {
    case 'crate':
      crate(ctx, x + 1.5, y + 1.5, w - 3, h - 3);
      break;
    case 'crateStack':
      crate(ctx, x + 1, y + 2, w / 2 - 1.5, h - 4, '#8a5a2e');
      crate(ctx, x + w / 2 + 0.5, y + 2, w / 2 - 1.5, h - 4, '#9a6a38');
      ctx.fillStyle = '#b07a44';
      ctx.fillRect(x + 3, y + 4, 5, 3);
      ctx.fillRect(x + w / 2 + 3, y + 4, 5, 3);
      break;
    case 'ledgerShelf': {
      box(ctx, x + 1, y + 1.5, w - 2, h - 3, '#5a3d22', '#2a1a0c', 'rgba(255,220,160,0.25)');
      const cols = ['#3fe0f0', '#e2c27a', '#c96a5a', '#6aa6ff', '#6ee7a0', '#d9a766', '#b98af0', '#f1e8d4'];
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = cols[i];
        ctx.fillRect(x + 3 + i * 3.3, y + 4, 2.4, h - 9);
      }
      ctx.fillStyle = 'rgba(20,12,4,0.5)';
      ctx.fillRect(x + 1, y + h / 2, w - 2, 1.2);
      break;
    }
    case 'barrel':
      barrel(ctx, cx, cy, 6.6);
      break;
    case 'cargoNet': {
      ctx.strokeStyle = '#b89a6a';
      ctx.lineWidth = 1.2;
      for (let i = 0; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(x + 2 + i * ((w - 4) / 6), y + 2);
        ctx.lineTo(x + 2 + i * ((w - 4) / 6), y + h - 2);
        ctx.stroke();
      }
      for (let j = 0; j <= 3; j++) {
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 2 + j * ((h - 4) / 3));
        ctx.lineTo(x + w - 2, y + 2 + j * ((h - 4) / 3));
        ctx.stroke();
      }
      ctx.fillStyle = '#3a4a5e';
      ctx.beginPath();
      ctx.arc(cx, cy + 1, 6, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#8fa6c0';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      break;
    }
    case 'customsLocker':
      box(ctx, x + 1.5, y + 1.5, w - 3, h - 3, '#3b4a66', '#18202f', 'rgba(200,220,255,0.25)');
      ctx.fillStyle = '#1c2638';
      ctx.fillRect(x + 3, y + 3, w - 6, 4);
      ctx.fillRect(x + 3, y + h / 2, w - 6, 4);
      ctx.fillStyle = '#e2c27a';
      ctx.fillRect(cx - 1.5, y + 9, 3, 2.5);
      ctx.fillRect(cx - 1.5, y + h - 11, 3, 2.5);
      break;
    case 'bollard':
      ctx.fillStyle = '#2a3346';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1, 6, 6.4, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#c9a45a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#59657e';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 1, 4, 4, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#e2c27a';
      ctx.beginPath();
      ctx.arc(cx, cy - 1, 1.6, 0, TAU);
      ctx.fill();
      break;
    case 'capstan':
      ctx.fillStyle = '#5a3d22';
      ctx.beginPath();
      ctx.arc(cx, cy, 6.6, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#2a1a0c';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = '#c9a45a';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6);
        ctx.stroke();
      }
      ctx.fillStyle = '#e2c27a';
      ctx.beginPath();
      ctx.arc(cx, cy, 2, 0, TAU);
      ctx.fill();
      break;
    case 'anchorBlock':
      box(ctx, x + 1.5, y + 1.5, w - 3, h - 3, '#39435a', '#161c2a', 'rgba(200,220,255,0.22)');
      ctx.strokeStyle = '#e2c27a';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy - 3.5, 1.8, 0, TAU);
      ctx.moveTo(cx, cy - 1.5); ctx.lineTo(cx, cy + 4.5);
      ctx.moveTo(cx - 3, cy - 0.5); ctx.lineTo(cx + 3, cy - 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy + 1, 4.2, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      break;
    case 'sailBale':
      box(ctx, x + 1, y + 2, w - 2, h - 4, '#d8cdb4', '#6a5f48', 'rgba(255,255,255,0.4)');
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 2); ctx.lineTo(x + 8, y + h - 2);
      ctx.moveTo(x + w - 8, y + 2); ctx.lineTo(x + w - 8, y + h - 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,100,70,0.35)';
      ctx.fillRect(x + 3, y + h - 6, w - 6, 2);
      break;
    case 'fishCrate': {
      box(ctx, x + 1.5, y + 1.5, w - 3, h - 3, '#3f6a7a', '#152b34', 'rgba(200,245,255,0.3)');
      ctx.fillStyle = '#c8dbe4';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(x + 4.5 + i * 3.5, cy + 1, 2.4, 1.2, 0.3, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(x + 3, y + 3, w - 6, 1.4);
      break;
    }
    case 'cableDrum':
      ctx.fillStyle = '#6b4a28';
      ctx.beginPath();
      ctx.arc(cx, cy, 6.6, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#2a1a0c';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = '#c9a45a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.4, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 2.2, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = '#1a1208';
      ctx.beginPath();
      ctx.arc(cx, cy, 1, 0, TAU);
      ctx.fill();
      break;
    case 'handcart':
      box(ctx, x + 2, y + 3, w - 4, h - 7, '#7a5230', '#2a1a0c', 'rgba(255,220,160,0.28)');
      ctx.fillStyle = '#9a6a38';
      ctx.fillRect(x + 4, y + 5, w - 12, 4);
      ctx.fillStyle = '#c9a45a';
      ctx.beginPath();
      ctx.arc(x + 6, y + h - 3.5, 2.6, 0, TAU);
      ctx.arc(x + w - 6, y + h - 3.5, 2.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#1a1208';
      ctx.beginPath();
      ctx.arc(x + 6, y + h - 3.5, 1, 0, TAU);
      ctx.arc(x + w - 6, y + h - 3.5, 1, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#b89a6a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + w - 3, y + 3); ctx.lineTo(x + w + 0.5, y + 0.5);
      ctx.stroke();
      break;
    case 'dinghy':
      ctx.fillStyle = '#6a4a2a';
      ctx.beginPath();
      ctx.moveTo(x + 2, cy);
      ctx.quadraticCurveTo(x + w / 2, y - 1, x + w - 2, cy);
      ctx.quadraticCurveTo(x + w / 2, y + h + 1, x + 2, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#2a1a0c';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.strokeStyle = '#c9a45a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + 5, cy); ctx.lineTo(x + w - 5, cy);
      ctx.stroke();
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(x + w / 2 - 5, cy - 3.5, 10, 2);
      break;
    case 'mooringPost':
      ctx.fillStyle = '#5a3d22';
      ctx.fillRect(cx - 4, y + 3, 8, h - 6);
      ctx.strokeStyle = '#2a1a0c';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cx - 4, y + 3, 8, h - 6);
      ctx.strokeStyle = '#c9a45a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 5, y + 5); ctx.lineTo(cx + 5, y + 5);
      ctx.moveTo(cx - 5, y + h - 5); ctx.lineTo(cx + 5, y + h - 5);
      ctx.stroke();
      ctx.strokeStyle = '#b89a6a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx, y + 9, 4.5, 0.2, Math.PI * 1.6);
      ctx.stroke();
      break;
    case 'ropeCoil':
      ctx.strokeStyle = '#b89a6a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, 5.4, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = '#d9b97a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = '#8a6a3a';
      ctx.beginPath();
      ctx.arc(cx, cy, 1.4, 0, TAU);
      ctx.fill();
      break;
    case 'bench':
      box(ctx, x + 1.5, y + 4, w - 3, h - 8, '#6b4a28', '#2a1a0c', 'rgba(255,220,160,0.3)');
      ctx.fillStyle = 'rgba(30,18,8,0.55)';
      ctx.fillRect(x + 5, y + 6, w - 10, 1.2);
      ctx.fillStyle = '#3a2410';
      ctx.fillRect(x + 4, y + h - 5, 2.5, 4);
      ctx.fillRect(x + w - 6.5, y + h - 5, 2.5, 4);
      break;
    case 'tideChartTable':
      box(ctx, x + 1.5, y + 2.5, w - 3, h - 5, '#7a5a34', '#2a1a0c', 'rgba(255,220,160,0.3)');
      ctx.fillStyle = '#e6dcc0';
      ctx.fillRect(x + 5, y + 4.5, w - 10, h - 9);
      ctx.strokeStyle = '#3b6a8a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 8);
      ctx.quadraticCurveTo(cx, y + 5, x + w - 6, y + 9);
      ctx.stroke();
      ctx.fillStyle = '#c96a5a';
      ctx.beginPath();
      ctx.arc(x + w - 9, y + 7.5, 1.3, 0, TAU);
      ctx.fill();
      break;
    case 'floorChart':
      ctx.fillStyle = '#d9cfb4';
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      ctx.strokeStyle = '#7a6a4a';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
      ctx.strokeStyle = 'rgba(59,106,138,0.75)';
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 9);
      ctx.bezierCurveTo(x + 10, y + 4, x + 18, y + 16, x + w - 4, y + 10);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(160,60,50,0.7)';
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 18);
      ctx.bezierCurveTo(x + 14, y + 22, x + 20, y + 12, x + w - 5, y + 18);
      ctx.stroke();
      ctx.fillStyle = 'rgba(160,60,50,0.85)';
      ctx.beginPath();
      ctx.arc(cx + 4, y + 13, 1.8, 0, TAU);
      ctx.fill();
      break;
    default:
      box(ctx, x + 1.5, y + 1.5, w - 3, h - 3, '#6b4a28', '#2a1a0c', 'rgba(255,220,160,0.25)');
  }
}
