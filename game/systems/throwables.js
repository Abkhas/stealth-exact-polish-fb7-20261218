// Throwables: a chalk lure clatters and pulls wardens; a snuffer snuffs the signal lamp it lands beside.
import { TUNE } from '../data/tuning.js';
import { isSolidCell, pxToCell, roomIndexAt } from '../world/grid.js';
import { addSuspicion } from './mind.js';
import { addRing } from './rings.js';
import { addToast } from './fx.js';
import { setBadge } from './badges.js';
import { pickSpeech } from './speech.js';
import { snuffLamp } from './lamplight.js';
import { PAL } from '../data/palette.js';
import { dist } from '../src/math.js';

// Exact suspicion a warden will hold after a chalk lure lands within earshot.
export function lureBeliefPercent(S, w, tx, ty) {
  if (!w || w.state === 'SEEN') return 100;
  const d = Math.hypot(w.x - tx, w.y - ty);
  if (d > TUNE.corkNoise) return Math.round(w.susp);
  return Math.min(100, Math.round(w.susp + TUNE.corkSus * (w.kindSpec?.memory ?? 1)));
}

export function throwTool(S, tool, tx, ty) {
  const p = S.player;
  if (S.tools[tool] <= 0) {
    addToast(S, `No ${tool} left — press its key again to buy`, PAL.coral, 1.6);
    return false;
  }
  let dx = tx - p.x, dy = ty - p.y;
  let d = Math.hypot(dx, dy);
  if (d < 1) return false;
  const range = tool === 'cork' ? TUNE.corkRange : TUNE.lintRange;
  if (d > range) { dx = (dx / d) * range; dy = (dy / d) * range; d = range; }
  const speed = tool === 'cork' ? TUNE.corkSpeed : TUNE.lintSpeed;
  S.tools[tool]--;
  p.angle = Math.atan2(dy, dx);
  S.projectiles.push({ tool, x: p.x, y: p.y, vx: (dx / d) * speed, vy: (dy / d) * speed, speed, dist: 0, max: d, t: 0 });
  S.flags.throws = (S.flags.throws || 0) + 1;
  return true;
}

function landProjectile(S, pr) {
  const cell = pxToCell(pr.x, pr.y);
  const roomId = roomIndexAt(S.grid, cell.x, cell.y);
  if (pr.tool === 'cork') {
    addRing(S, pr.x, pr.y, TUNE.corkNoise, 'amber', 0.7);
    setBadge(S, 'clatter', 2.4);
    S.flags.everClatter = true;
    S.flags.corkTosses = (S.flags.corkTosses || 0) + 1;
    if (roomId >= 0) S.lastHeardRoom = roomId;
    addToast(S, 'CLATTER — chalk lure', PAL.amber, 1.8);
    for (const w of S.wardens) {
      if (w.state === 'SEEN') continue;
      if (dist(w.x, w.y, pr.x, pr.y) > TUNE.corkNoise) continue;
      addSuspicion(S, w, TUNE.corkSus, pr.x, pr.y, TUNE.corkLure, roomId >= 0 ? roomId : undefined);
      if (w.speechT <= 0) { w.speech = pickSpeech('CORK', S.speechSeq++); w.speechT = 2.2; }
    }
    return;
  }
  let best = null, bd = TUNE.lintRadius;
  for (const lamp of S.lamps) {
    if (!lamp.lit) continue;
    const d = dist(pr.x, pr.y, lamp.x, lamp.y);
    if (d <= bd) { bd = d; best = lamp; }
  }
  if (best) snuffLamp(S, best, TUNE.lintSnuff);
  else {
    addRing(S, pr.x, pr.y, 22, 'amber', 0.4);
    addToast(S, 'Snuffer landed on bare floor', PAL.muted, 1.6);
  }
}

export function updateProjectiles(S, dt) {
  if (!S.projectiles.length) return;
  const keep = [];
  for (const pr of S.projectiles) {
    pr.t += dt;
    let stepLen = pr.speed * dt;
    let landed = false;
    const remaining = pr.max - pr.dist;
    if (stepLen >= remaining) { stepLen = remaining; landed = true; }
    const nx = pr.x + (pr.vx / pr.speed) * stepLen;
    const ny = pr.y + (pr.vy / pr.speed) * stepLen;
    const c = pxToCell(nx, ny);
    if (isSolidCell(S.grid, c.x, c.y)) landed = true;
    else {
      pr.x = nx; pr.y = ny; pr.dist += stepLen;
      if (pr.dist >= pr.max - 0.01) landed = true;
    }
    if (landed) landProjectile(S, pr);
    else keep.push(pr);
  }
  S.projectiles = keep;
}
