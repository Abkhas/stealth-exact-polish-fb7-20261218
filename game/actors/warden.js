// Wardens: patrol routes, WARY investigation, SEEN chase, SEARCHING sweep and the catch check.
import { TUNE } from '../data/tuning.js';
import { CELL, pxToCell, roomIndexAt } from '../world/grid.js';
import { moveCircle } from '../world/collision.js';
import { findPath } from '../world/pathfind.js';
import { wideCanMove } from '../world/connectivity.js';
import { routeForRoom } from '../world/patrol.js';
import { canSee } from '../systems/vision.js';
import { updateMind, enterOnRounds, enterSearching } from '../systems/mind.js';
import { catchPlayer } from '../systems/catchRecovery.js';
import { angleTo, dist, turnToward } from '../src/math.js';
import { WARDEN_KINDS } from '../data/wardenNames.js';

export function makeWarden(S, def, i) {
  const route = routeForRoom(S, def.route);
  const n = route.length;
  const start = ((S.variant.patrolShift + i * 3) % n + n) % n;
  const c = route[start];
  const next = route[(start + S.variant.patrolDir + n) % n];
  const x = c.x * CELL + CELL / 2, y = c.y * CELL + CELL / 2;
  const home = S.rooms.find((r) => r.key === def.route);
  const kind = def.kind && WARDEN_KINDS[def.kind] ? def.kind : 'auditor';
  const spec = WARDEN_KINDS[kind];
  return {
    id: i, name: def.name, kind, kindSpec: spec, routeKey: def.route, homeRoomId: home ? home.id : -1,
    route, routeIdx: start, routeDir: S.variant.patrolDir,
    x, y, cx: c.x, cy: c.y,
    angle: Math.atan2(next.y - c.y, next.x - c.x),
    state: 'ON_ROUNDS', susp: 0, maxSusp: 0, lastSeen: null, lastSeenRoom: -1,
    investigate: null, scanT: 0, scanDir: i % 2 === 0 ? 1 : -1, chaseT: 0, lostT: 0, sees: false,
    lampLighter: !!def.lampLighter || kind === 'lampLighter', speech: null, speechT: 0,
    path: null, pathKey: null, pathI: 1, alertSeen: false,
  };
}

function stepToward(S, w, tx, ty, speed, dt) {
  const dx = tx - w.x, dy = ty - w.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.4) return true;
  const step = Math.min(d, speed * dt);
  const nx = dx / d, ny = dy / d;
  const moved = moveCircle(S.grid, w.x, w.y, TUNE.wardenRadius, nx * step, ny * step);
  const ax = moved.x - w.x, ay = moved.y - w.y;
  w.x = moved.x; w.y = moved.y;
  w.cx = Math.floor(w.x / CELL); w.cy = Math.floor(w.y / CELL);
  if (Math.abs(ax) + Math.abs(ay) > 0.01) w.angle = turnToward(w.angle, Math.atan2(ay, ax), TUNE.wardenTurn * (w.kindSpec?.turn ?? 1) * dt);
  return d <= step + 0.01;
}

// Follow a cached wide-passage A* path to (tx, ty). Returns true on arrival at the target cell.
function moveWardenTo(S, w, tx, ty, speed, dt) {
  const tc = pxToCell(tx, ty);
  if (w.cx === tc.x && w.cy === tc.y) return stepToward(S, w, tx, ty, speed, dt);
  const key = `${w.cx},${w.cy}>${tc.x},${tc.y}`;
  if (w.pathKey !== key || !w.path) {
    w.pathKey = key;
    w.path = findPath(S.grid, w.cx, w.cy, tc.x, tc.y, null, wideCanMove);
    w.pathI = 1;
  }
  if (!w.path || w.path.length < 2) return stepToward(S, w, tx, ty, speed, dt);
  while (w.pathI < w.path.length - 1) {
    const c = w.path[w.pathI];
    const px = c.x * CELL + CELL / 2, py = c.y * CELL + CELL / 2;
    if (Math.hypot(px - w.x, py - w.y) < 5) w.pathI++; else break;
  }
  const c = w.path[Math.min(w.pathI, w.path.length - 1)];
  const px = c.x * CELL + CELL / 2, py = c.y * CELL + CELL / 2;
  stepToward(S, w, px, py, speed, dt);
  if (w.pathI >= w.path.length - 1) {
    const last = w.path[w.path.length - 1];
    const lx = last.x * CELL + CELL / 2, ly = last.y * CELL + CELL / 2;
    if (Math.hypot(lx - w.x, ly - w.y) < 4) return true;
  }
  return false;
}

function followRoute(S, w, dt) {
  const c = w.route[w.routeIdx];
  const px = c.x * CELL + CELL / 2, py = c.y * CELL + CELL / 2;
  const arrived = stepToward(S, w, px, py, TUNE.wardenSpeed * (w.kindSpec?.speed ?? 1), dt);
  if (arrived) w.routeIdx = (w.routeIdx + w.routeDir + w.route.length) % w.route.length;
}

export function updateWarden(S, w, dt) {
  const p = S.player;
  const vis = canSee(S, w, p);
  w.sees = vis.sees;
  if (vis.sees) {
    w.lastSeen = { x: p.x, y: p.y };
    const ri = roomIndexAt(S.grid, p.cx, p.cy);
    if (ri >= 0) w.lastSeenRoom = ri;
  }
  updateMind(S, w, vis, dt);

  if (w.state === 'ON_ROUNDS') {
    followRoute(S, w, dt);
  } else if (w.state === 'WARY') {
    if (vis.sees) {
      w.investigate = { x: p.x, y: p.y };
      w.pathKey = null;
      w.angle = turnToward(w.angle, angleTo(w.x, w.y, p.x, p.y), TUNE.wardenTurn * (w.kindSpec?.turn ?? 1) * dt);
      moveWardenTo(S, w, p.x, p.y, TUNE.wardenSpeed * (w.kindSpec?.speed ?? 1), dt);
    } else if (w.investigate) {
      const arrived = moveWardenTo(S, w, w.investigate.x, w.investigate.y, TUNE.wardenSpeed * (w.kindSpec?.speed ?? 1), dt);
      if (arrived) {
        w.investigate = null;
        w.scanT = Math.max(w.scanT, 1.4);
      }
    } else {
      w.scanT -= dt;
      w.angle += w.scanDir * 1.5 * dt;
      if (w.scanT <= 0) enterOnRounds(S, w, false);
    }
  } else if (w.state === 'SEEN') {
    if (vis.sees) { w.lostT = 0; w.investigate = { x: p.x, y: p.y }; }
    else w.lostT += dt;
    const tx = w.lastSeen ? w.lastSeen.x : w.x;
    const ty = w.lastSeen ? w.lastSeen.y : w.y;
    if (vis.sees) w.angle = turnToward(w.angle, angleTo(w.x, w.y, p.x, p.y), TUNE.wardenTurn * (w.kindSpec?.turn ?? 1) * dt);
    moveWardenTo(S, w, tx, ty, TUNE.wardenChaseSpeed * (w.kindSpec?.speed ?? 1), dt);
    if (w.lostT >= TUNE.seenHold) enterSearching(S, w);
  } else if (w.state === 'SEARCHING') {
    w.scanT -= dt;
    if (w.investigate) {
      const arrived = moveWardenTo(S, w, w.investigate.x, w.investigate.y, TUNE.wardenSpeed * (w.kindSpec?.speed ?? 1), dt);
      if (arrived) {
        w.investigate = null;
        w.scanT = Math.max(w.scanT, 1.6);
      }
    } else {
      w.angle += w.scanDir * 1.7 * dt;
    }
    if (w.scanT <= 0) enterOnRounds(S, w, false);
  }

  if (p.grace <= 0 && dist(w.x, w.y, p.x, p.y) <= TUNE.catchDist) catchPlayer(S, w);
}
