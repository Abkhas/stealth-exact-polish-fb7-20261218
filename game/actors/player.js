// The tide-clerk: movement, footfall, aim and the light/shade state read by warden sight.
import { TUNE } from '../data/tuning.js';
import { CELL, pxToCell } from '../world/grid.js';
import { moveCircle } from '../world/collision.js';
import { inShadeEllipse } from '../systems/shade.js';
import { inPlankLee } from '../world/gangplank.js';
import { emitFootfall } from '../systems/footfall.js';

export function makePlayer(S) {
  const s = S.start;
  return {
    x: s.x, y: s.y, cx: s.cx, cy: s.cy, angle: 0, aimX: s.x + 40, aimY: s.y,
    sneak: false, moving: false, stepT: 0, grace: 0, bob: 0,
    inShade: false, inLee: false, lit: false, hidden: false,
    carrying: 0, carriedFrom: [],
  };
}

export function updatePlayer(S, input, dt) {
  const p = S.player;
  let mx = input.mx || 0, my = input.my || 0;
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  p.sneak = !!input.sneak;
  p.moving = len > 0.01;
  if (p.moving) {
    const speed = p.sneak ? TUNE.sneakSpeed : TUNE.walkSpeed;
    const moved = moveCircle(S.grid, p.x, p.y, TUNE.playerRadius, mx * speed * dt, my * speed * dt);
    p.x = moved.x; p.y = moved.y;
    p.angle = Math.atan2(my, mx);
    p.stepT -= dt;
    if (p.stepT <= 0) {
      p.stepT = p.sneak ? TUNE.stepSneak : TUNE.stepWalk;
      emitFootfall(S);
    }
    p.bob += dt * (p.sneak ? 5 : 9);
  } else {
    p.stepT = Math.max(0, p.stepT - dt);
  }
  const c = pxToCell(p.x, p.y);
  p.cx = c.x; p.cy = c.y;

  if (input.aimX !== undefined && input.aimY !== undefined) {
    p.aimX = input.aimX; p.aimY = input.aimY;
    if (!p.moving) p.angle = Math.atan2(p.aimY - p.y, p.aimX - p.x);
  } else {
    p.aimX = p.x + Math.cos(p.angle) * 60;
    p.aimY = p.y + Math.sin(p.angle) * 60;
  }

  if (p.grace > 0) p.grace = Math.max(0, p.grace - dt);

  p.inShade = inShadeEllipse(S.weather.shadeEllipse, p.x, p.y);
  p.inLee = inPlankLee(S.plank, p.x, p.y);
  let lampLit = false;
  for (const l of S.lamps) {
    if (l.lit && Math.hypot(l.x - p.x, l.y - p.y) <= TUNE.lampRadius) { lampLit = true; break; }
  }
  p.lit = lampLit && !p.inShade;
  p.hidden = p.inShade || p.inLee;
}
