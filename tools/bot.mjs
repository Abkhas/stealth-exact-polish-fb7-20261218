// Headless bot: clears all 64 levels (8 rounds x 8 night charts) unseen, checks the forecast
// against what the simulation does, and runs scripted system tests: lamp snuff, chalk lure,
// catch/recovery, BANK, CARRY, watch lens, harbor bell, gangway lee/hold, lamp-lighter, WARY
// decay, gate lock, tool buy, forecast rows, fog bank.
import { buildLevel } from '../game/systems/level.js';
import { step } from '../game/systems/step.js';
import { TUNE } from '../game/data/tuning.js';
import { CELL, pxToCell, isSolidCell, inGrid, idx } from '../game/world/grid.js';
import { findPath } from '../game/world/pathfind.js';
import { wideCanMove } from '../game/world/connectivity.js';
import { hasLOS } from '../game/world/collision.js';
import { angleDiff, dist } from '../game/src/math.js';
import { inShadeEllipse } from '../game/systems/shade.js';
import { weatherAt, forecastRows } from '../game/systems/weather.js';
import { addSuspicion } from '../game/systems/mind.js';
import { snuffLamp } from '../game/systems/lamplight.js';
import { selectTool } from '../game/systems/tools.js';
import { inGangwayLee } from '../game/world/gangway.js';
import { ROUNDS_META, VARIANTS_PER_ROUND } from '../game/data/rounds.js';
import { TAU } from '../game/src/config.js';
import { pathToFileURL } from 'node:url';
import { getForecast } from '../game/systems/forecast.js';
import { updateWarden } from '../game/actors/warden.js';

const DT = 1 / 60;
const PRED_HORIZON = 3.0;
const PRED_EVERY = 0.1;
const PRED_DT = 1 / 30;
const NEAR_MASK = 0x7f; // samples 0..6 = next 0.6 s
const BODY_R = 6; // player half-width used to widen predicted cones
const DESK_STOP = 25;
const cc = (c) => ({ x: c.x * CELL + CELL / 2, y: c.y * CELL + CELL / 2 });
const mkInput = () => ({ mx: 0, my: 0, sneak: false, interact: false, interactPressed: false, throwPressed: false });

// ---------- forecast-driven danger map ----------
// One clone of the level, all wardens stepped forward with the player parked off-grid, sampled every
// sampleEvery seconds. Wardens cannot react to the parked player, so the samples are a clean
// "if I stay unseen" prediction used for path cost, path safety, fleeing and the pick window.
function cloneForPredict(S) {
  const wardens = S.wardens.map((w) => ({
    ...w,
    lastSeen: w.lastSeen ? { ...w.lastSeen } : null,
    investigate: w.investigate ? { ...w.investigate } : null,
    path: w.path ? w.path.map((c) => ({ x: c.x, y: c.y })) : null, pathKey: w.pathKey, pathI: w.pathI,
  }));
  return {
    ...S,
    player: {
      ...S.player,
      x: -9999, y: -9999, cx: -9999, cy: -9999, carrying: 0, carriedFrom: [],
      grace: 0, inShade: false, inLee: false, lit: false, hidden: false,
    },
    wardens,
    lamps: S.lamps.map((l) => ({ ...l })),
    desks: S.desks.map((d) => ({ ...d })),
    eye: null,
    plank: null,
    badges: {},
    flags: {},
    rings: [],
    toasts: [],
    prompt: null,
  };
}

export function predictWardens(S, horizon = PRED_HORIZON, sampleEvery = PRED_EVERY, dt = PRED_DT) {
  const S2 = cloneForPredict(S);
  const n = Math.round(horizon / dt);
  const every = Math.max(1, Math.round(sampleEvery / dt));
  const samples = S.wardens.map((w) => [{ t: 0, x: w.x, y: w.y, angle: w.angle, state: w.state }]);
  for (let i = 1; i <= n; i++) {
    S2.time += dt;
    S2.weather = weatherAt(S2, S2.time);
    for (const w of S2.wardens) updateWarden(S2, w, dt);
    if (i % every === 0) {
      for (let k = 0; k < S2.wardens.length; k++) {
        const w = S2.wardens[k];
        samples[k].push({ t: i * dt, x: w.x, y: w.y, angle: w.angle, state: w.state });
      }
    }
  }
  return { samples, n: samples[0].length, step: sampleEvery };
}

function proxCost(d, st) {
  if (st === 2) {
    if (d < 26) return 700; if (d < 46) return 320; if (d < 76) return 120; if (d < 115) return 40; if (d < 165) return 10; if (d < 215) return 2;
  } else if (st === 1) {
    if (d < 28) return 600; if (d < 46) return 240; if (d < 76) return 90; if (d < 110) return 26; if (d < 155) return 6; if (d < 205) return 1.5;
  } else {
    if (d < 24) return 600; if (d < 40) return 260; if (d < 60) return 80; if (d < 88) return 22; if (d < 126) return 5; if (d < 172) return 1.2; if (d < 215) return 0.3;
  }
  return 0;
}

export function makeDanger(S, pred) {
  const samples = pred.samples, nS = pred.n, step = pred.step;
  const g = S.grid, cols = g.cols, rows = g.rows;
  const cache = new Array(cols * rows);
  const weAt = new Array(nS);
  for (let j = 0; j < nS; j++) weAt[j] = weatherAt(S, S.time + j * step);
  const alarmK = S.alarm >= TUNE.alarmStir ? TUNE.coneRangeAlarm : 1;
  const eye = S.eye;
  const eyeX = eye ? eye.x : 0, eyeY = eye ? eye.y : 0;
  const eyeBase = eye ? eye.base : 0, eyePhase = eye ? eye.phase : 0;
  const cosEyeHalf = Math.cos(TUNE.eyeHalf);
  const wInfo = S.wardens.map((w, k) => {
    const s = samples[k];
    const kr = w.kindSpec?.coneRange ?? 1, kh = w.kindSpec?.coneHalf ?? 1;
    const cs = new Float32Array(nS), sn = new Float32Array(nS), ch = new Float32Array(nS), sh = new Float32Array(nS), rg = new Float32Array(nS);
    for (let j = 0; j < nS; j++) {
      const q = s[j];
      cs[j] = Math.cos(q.angle); sn[j] = Math.sin(q.angle);
      const seen = q.state === 'SEEN';
      const half = TUNE.coneHalf * kh * (seen ? 1.25 : 1);
      ch[j] = Math.cos(half); sh[j] = Math.sin(half);
      rg[j] = TUNE.coneRange * kr * (weAt[j].rain.active ? TUNE.coneRangeRain : 1) * alarmK * (seen ? 1.2 : 1);
    }
    return { s, cs, sn, ch, sh, rg };
  });

  function computePoint(px, py) {
    const inLee = S.plank ? inGangwayLee(S.plank, px, py) : false;
    let visMask = 0, eyeMask = 0;
    const nearAt = new Float32Array(nS);
    const nearSt = new Uint8Array(nS);
    for (let j = 0; j < nS; j++) nearAt[j] = Infinity;
    for (let j = 0; j < nS; j++) {
      const we = weAt[j];
      const inSh = inShadeEllipse(we.shadeEllipse, px, py);
      const shR = we.shade.active ? 14 : 26;
      let vis = false;
      for (let k = 0; k < wInfo.length; k++) {
        const wi = wInfo[k];
        const s = wi.s[j];
        const dx = px - s.x, dy = py - s.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < nearAt[j]) {
          nearAt[j] = d;
          nearSt[j] = s.state === 'SEEN' ? 2 : (s.state === 'WARY' || s.state === 'SEARCHING') ? 1 : 0;
        }
        if (vis) continue;
        if (d > wi.rg[j] + BODY_R) continue;
        if (d > 4) {
          // The player is a disc of radius BODY_R, not a point: widen the cone by asin(BODY_R / d).
          const dd = Math.max(d, BODY_R);
          const chB = wi.ch[j] * Math.sqrt(Math.max(0, 1 - (BODY_R / dd) ** 2)) - wi.sh[j] * (BODY_R / dd);
          if (dx * wi.cs[j] + dy * wi.sn[j] < d * chB) continue;
        }
        if (inSh && d > shR) continue;
        if (inLee && d > 22) continue;
        if (!hasLOS(g, s.x, s.y, px, py)) continue;
        vis = true;
      }
      if (vis) visMask |= (1 << j);
      if (eye) {
        const dx = px - eyeX, dy = py - eyeY;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= TUNE.eyeRange * (we.rain.active ? TUNE.coneRangeRain : 1)) {
          const t = S.time + j * step;
          const ang = eyeBase + Math.sin((t + eyePhase) * (TAU / TUNE.eyePeriod)) * TUNE.eyeSweep;
          if (d <= 4 || dx * Math.cos(ang) + dy * Math.sin(ang) >= d * cosEyeHalf) {
            if (!(inSh && d > shR) && !(inLee && d > 22) && hasLOS(g, eyeX, eyeY, px, py)) eyeMask |= (1 << j);
          }
        }
      }
    }
    const inShNow = inShadeEllipse(S.weather.shadeEllipse, px, py);
    let lit = false;
    if (!inShNow) {
      for (const l of S.lamps) {
        if (l.lit && Math.sqrt((l.x - px) ** 2 + (l.y - py) ** 2) <= TUNE.lampRadius) { lit = true; break; }
      }
    }
    let visNear = 0, visMid = 0, visFar = 0, eyeNear = 0, eyeMid = 0, eyeFar = 0;
    let proxNear = 0, proxMid = 0, proxFar = 0;
    let nearMin = Infinity, nearSoon = Infinity;
    for (let j = 0; j < nS; j++) {
      const bit = 1 << j;
      const v = (visMask & bit) !== 0, ey = (eyeMask & bit) !== 0;
      if (j <= 5) { if (v) visNear++; if (ey) eyeNear++; }
      else if (j <= 14) { if (v) visMid++; if (ey) eyeMid++; }
      else { if (v) visFar++; if (ey) eyeFar++; }
      const nd = nearAt[j];
      if (nd < nearMin) nearMin = nd;
      if (j <= 6 && nd < nearSoon) nearSoon = nd;
      const pc = proxCost(nd, nearSt[j]);
      if (j <= 5) { if (pc > proxNear) proxNear = pc; }
      else if (j <= 14) { if (pc > proxMid) proxMid = pc; }
      else if (pc > proxFar) proxFar = pc;
    }
    let cost = 1
      + 800 * visNear + 180 * visMid + 20 * visFar
      + 700 * eyeNear + 140 * eyeMid + 15 * eyeFar
      + proxNear + 0.35 * proxMid + 0.08 * proxFar;
    if (lit) cost += 1.0;
    if (inShNow || inLee) cost *= 0.55;
    return { cost, visMask, eyeMask, nearAt, nearMin, nearSoon, visNear, visMid, visFar, eyeNear, eyeMid, eyeFar, proxNear, proxMid, proxFar, lit, inSh: inShNow, inLee };
  }
  function evalPoint(px, py) { return computePoint(px, py); }
  function evalCell(x, y) {
    const i = y * cols + x;
    let e = cache[i];
    if (e) return e;
    e = computePoint(x * CELL + 8, y * CELL + 8);
    cache[i] = e;
    return e;
  }
  return { evalCell, evalPoint, nS, step };
}

// Seconds from now until the first sample where the cell is seen, in an eye cone, or a warden is
// within catch reach. Returns PRED_HORIZON when the cell stays safe through the horizon.
function safeUntil(e, fromJ) {
  const n = e.nearAt.length;
  for (let j = Math.max(0, fromJ | 0); j < n; j++) {
    if (((e.visMask >>> j) & 1) || ((e.eyeMask >>> j) & 1) || e.nearAt[j] < 24) return j * PRED_EVERY;
  }
  return PRED_HORIZON;
}

// Safe prefix length of a path. Each cell counts as occupied from half a segment before the bot
// reaches it to half a segment after; every prediction sample in that window must be clear of
// cones, eye cones and catch reach. With checkStop, the stopping cell (within stopRem of the
// target) is checked at arrival too; otherwise the path counts as safe once it reaches stopRem.
function pathSafe(danger, path, p, speed, tx, ty, stopRem, checkStop) {
  let d = 0, px = p.x, py = p.y, prevSeg = 0;
  const tcx = tx * CELL + 8, tcy = ty * CELL + 8;
  const nS = danger.nS, step = danger.step;
  const lastJ = nS - 1;
  for (let i = 0; i < path.length; i++) {
    const c = path[i];
    const cx = c.x * CELL + 8, cy = c.y * CELL + 8;
    const isStop = stopRem >= 0 && Math.sqrt((cx - tcx) ** 2 + (cy - tcy) ** 2) <= stopRem;
    if (isStop && !checkStop) return path.length;
    const seg = Math.sqrt((cx - px) ** 2 + (cy - py) ** 2);
    const nx = i + 1 < path.length ? path[i + 1].x * CELL + 8 : cx;
    const ny = i + 1 < path.length ? path[i + 1].y * CELL + 8 : cy;
    const nextSeg = Math.sqrt((nx - cx) ** 2 + (ny - cy) ** 2);
    d += seg;
    px = cx; py = cy;
    const t = d / speed;
    if (t > PRED_HORIZON) return i;
    const tIn = Math.max(0, (d - seg - prevSeg * 0.5) / speed);
    const tOut = isStop ? t : t + nextSeg * 0.5 / speed;
    const j0 = Math.max(0, Math.floor(tIn / step + 1e-9));
    const j1 = Math.min(lastJ, Math.ceil(tOut / step - 1e-9));
    const e = danger.evalCell(c.x, c.y);
    for (let j = j0; j <= j1; j++) {
      if (((e.visMask >>> j) & 1) || ((e.eyeMask >>> j) & 1) || e.nearAt[j] < 26) return i;
    }
    if (isStop) return path.length;
    prevSeg = seg;
  }
  return path.length;
}

// Best safe cell to run to: lowest danger cost plus a small travel penalty among cells that stay
// safe for minStay seconds after arrival, reachable along a path that is safe at every step.
// The current cell competes on the same score; when it wins, the path is empty (stay put).
function pickFleeCell(S, danger, p, speed, minStay = 0.6, bias = null, biasK = 0.05) {
  const g = S.grid, cols = g.cols, rows = g.rows;
  const pcx = Math.floor(p.x / CELL), pcy = Math.floor(p.y / CELL);
  const costFn = (x, y) => danger.evalCell(x, y).cost;
  const cands = [];
  const R = 18;
  for (let y = Math.max(1, pcy - R); y <= Math.min(rows - 2, pcy + R); y++) {
    for (let x = Math.max(1, pcx - R); x <= Math.min(cols - 2, pcx + R); x++) {
      if (isSolidCell(g, x, y)) continue;
      const px = x * CELL + 8, py = y * CELL + 8;
      const d = Math.sqrt((px - p.x) ** 2 + (py - p.y) ** 2);
      if (d > 300) continue;
      const e = danger.evalCell(x, y);
      let sc = e.cost + 0.035 * d;
      if (bias) sc += biasK * Math.sqrt((px - bias.x) ** 2 + (py - bias.y) ** 2);
      const arrival = d / speed;
      if (arrival + minStay > PRED_HORIZON) continue;
      const jArr = Math.min(danger.nS - 1, Math.round(arrival / PRED_EVERY));
      if (safeUntil(e, jArr) < arrival + minStay) continue;
      cands.push({ x, y, sc });
    }
  }
  cands.sort((a, b) => a.sc - b.sc);
  if (process.env.BOT_PF) {
    const own = danger.evalCell(pcx, pcy);
    const j0 = Math.round((Math.hypot(pcx * CELL + 8 - p.x, pcy * CELL + 8 - p.y) / speed) / PRED_EVERY);
    console.log(`PF t=${S.time.toFixed(1)} p=${p.x.toFixed(0)},${p.y.toFixed(0)} cell=${pcx},${pcy} spd=${speed} ms=${minStay} bias=${bias ? bias.x.toFixed(0) + ',' + bias.y.toFixed(0) + '/' + biasK : '-'} ownCost=${own.cost.toFixed(1)} ownSU=${safeUntil(own, j0).toFixed(1)} v=${own.visNear}/${own.visMid}/${own.visFar} e=${own.eyeNear}/${own.eyeMid}/${own.eyeFar} px=${own.proxNear.toFixed(0)}/${own.proxMid.toFixed(0)}/${own.proxFar.toFixed(0)} lit=${own.lit ? 1 : 0} sh=${own.inSh ? 1 : 0} n=${cands.length} top=${cands.slice(0, 5).map((c) => `${c.x},${c.y}:${c.sc.toFixed(1)}`).join(' ')}`);
  }
  const top = Math.min(cands.length, 48);
  for (let i = 0; i < top; i++) {
    const c = cands[i];
    if (c.x === pcx && c.y === pcy) return { x: c.x, y: c.y, path: [], stay: true };
    let pth = findPath(g, pcx, pcy, c.x, c.y, costFn, wideCanMove);
    if (!pth) pth = findPath(g, pcx, pcy, c.x, c.y, costFn, null);
    if (!pth || pth.length < 2) continue;
    const sub = pth.slice(1);
    while (sub.length && sub[0].x === pcx && sub[0].y === pcy) sub.shift();
    if (!sub.length) return { x: c.x, y: c.y, path: [], stay: true };
    const ps = pathSafe(danger, sub, p, speed, c.x, c.y, -1);
    if (ps === sub.length) return { x: c.x, y: c.y, path: sub };
  }
  // No cell stays safe: run to the cell with the lowest danger cost.
  let bestAny = null, ba = Infinity;
  for (let y = Math.max(1, pcy - R); y <= Math.min(rows - 2, pcy + R); y++) {
    for (let x = Math.max(1, pcx - R); x <= Math.min(cols - 2, pcx + R); x++) {
      if (isSolidCell(g, x, y)) continue;
      const px = x * CELL + 8, py = y * CELL + 8;
      const d = Math.sqrt((px - p.x) ** 2 + (py - p.y) ** 2);
      if (d > 300) continue;
      let sc = danger.evalCell(x, y).cost + 0.035 * d;
      if (bias) sc += biasK * Math.sqrt((px - bias.x) ** 2 + (py - bias.y) ** 2);
      if (sc < ba) { ba = sc; bestAny = { x, y }; }
    }
  }
  if (bestAny) {
    let pth = findPath(g, pcx, pcy, bestAny.x, bestAny.y, costFn, wideCanMove);
    if (!pth) pth = findPath(g, pcx, pcy, bestAny.x, bestAny.y, costFn, null);
    const sub = pth ? pth.slice(1) : [];
    return { x: bestAny.x, y: bestAny.y, path: sub, unsafe: true };
  }
  return null;
}

// 8-direction BFS inside the 5x5 window around the bot, no corner cutting. Returns the cells after
// the start cell, or null when the target is outside the window or blocked.
function localPath(S, pcx, pcy, tx, ty) {
  const g = S.grid;
  const x0 = pcx - 2, y0 = pcy - 2;
  if (tx < x0 || ty < y0 || tx > x0 + 4 || ty > y0 + 4) return null;
  if (tx === pcx && ty === pcy) return [];
  const W = 5;
  const prev = new Int8Array(W * W).fill(-1);
  const q = [pcx, pcy];
  const si = (pcy - y0) * W + (pcx - x0);
  prev[si] = si + 1;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  let head = 0;
  while (head < q.length) {
    const cx = q[head++], cy = q[head++];
    if (cx === tx && cy === ty) break;
    for (let di = 0; di < 8; di++) {
      const dx = DIRS[di][0], dy = DIRS[di][1];
      const nx = cx + dx, ny = cy + dy;
      if (nx < x0 || ny < y0 || nx > x0 + 4 || ny > y0 + 4) continue;
      if (isSolidCell(g, nx, ny)) continue;
      const ni = (ny - y0) * W + (nx - x0);
      if (prev[ni] !== -1) continue;
      if (dx !== 0 && dy !== 0 && (isSolidCell(g, cx + dx, cy) || isSolidCell(g, cx, cy + dy))) continue;
      prev[ni] = ((cy - y0) * W + (cx - x0)) + 1;
      q.push(nx, ny);
    }
  }
  const ti = (ty - y0) * W + (tx - x0);
  if (prev[ti] === -1) return null;
  const out = [];
  let cur = ti;
  while (cur !== si) {
    out.push({ x: x0 + (cur % W), y: y0 + ((cur / W) | 0) });
    cur = prev[cur] - 1;
  }
  out.reverse();
  return out;
}

// Is it safe to stand at the desk stop point and pick for the full pick time, and can the bot
// leave afterwards? Predicts through the pick and a short escape: the stop point must stay
// unseen until the pick and take finish, and a path of up to 3 cells from the stop point must
// reach a cell that stays unseen through the rest of the horizon. The stop point is 25 px from
// the desk toward the bot.
function pickWindow(S, desk, p, arriveIn) {
  const tEnd = arriveIn + TUNE.pickTime + 0.13;
  const horizon = tEnd + 1.8;
  const pred = predictWardens(S, horizon, 0.1, 1 / 15);
  const samples = pred.samples;
  const nS = pred.n;
  const dxc = p.x - desk.x, dyc = p.y - desk.y;
  const dd = Math.hypot(dxc, dyc);
  const ux = dd > 1 ? dxc / dd : 1, uy = dd > 1 ? dyc / dd : 0;
  const off = Math.min(dd, DESK_STOP);
  const sx = desk.x + ux * off, sy = desk.y + uy * off;
  const rainK = S.weather.rain.active ? TUNE.coneRangeRain : 1;
  const alarmK = S.alarm >= TUNE.alarmStir ? TUNE.coneRangeAlarm : 1;
  const seenAt = (x, y, j) => {
    const t = samples[0][j].t;
    const we = weatherAt(S, S.time + t);
    const inSh = inShadeEllipse(we.shadeEllipse, x, y);
    const inLee = S.plank ? inGangwayLee(S.plank, x, y) : false;
    for (let k = 0; k < S.wardens.length; k++) {
      const s = samples[k][j];
      const dx = x - s.x, dy = y - s.y;
      const d = Math.hypot(dx, dy);
      const ks = S.wardens[k].kindSpec;
      const range = TUNE.coneRange * (ks?.coneRange ?? 1) * rainK * alarmK * (s.state === 'SEEN' ? 1.2 : 1);
      if (d > range + BODY_R) continue;
      const half = TUNE.coneHalf * (ks?.coneHalf ?? 1) * (s.state === 'SEEN' ? 1.25 : 1) + Math.asin(Math.min(1, BODY_R / Math.max(d, BODY_R)));
      if (d > 4 && Math.abs(angleDiff(Math.atan2(dy, dx), s.angle)) > half) continue;
      if (inSh && d > (we.shade.active ? 14 : 26)) continue;
      if (inLee && d > 22) continue;
      if (!hasLOS(S.grid, s.x, s.y, x, y)) continue;
      return true;
    }
    return false;
  };
  const t0 = Math.max(0, arriveIn - 0.05);
  let minD = Infinity, seen = false;
  for (let j = 0; j < nS; j++) {
    const t = samples[0][j].t;
    if (t < t0) continue;
    if (t > tEnd) break;
    for (let k = 0; k < S.wardens.length; k++) {
      const s = samples[k][j];
      const d = Math.hypot(sx - s.x, sy - s.y);
      if (d < minD) minD = d;
    }
    if (seenAt(sx, sy, j)) { seen = true; break; }
  }
  let escape = false;
  if (!seen) {
    const g = S.grid;
    const stepT = nS > 1 ? samples[0][1].t : PRED_EVERY;
    const tLast = samples[0][nS - 1].t;
    const jFrom = (t) => Math.max(0, Math.min(nS - 1, Math.floor(t / stepT + 1e-9)));
    const jTo = (t) => Math.max(0, Math.min(nS - 1, Math.floor(t / stepT + 1e-9)));
    const free = (cx, cy, tA, tB) => {
      const x = cx * CELL + 8, y = cy * CELL + 8;
      for (let j = jFrom(tA); j <= jTo(tB); j++) if (seenAt(x, y, j)) return false;
      return true;
    };
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    const scx = Math.floor(sx / CELL), scy = Math.floor(sy / CELL);
    const q = [{ cx: scx, cy: scy, px: sx, py: sy, d: 0, t: tEnd }];
    const used = new Set([scx + ',' + scy]);
    while (q.length && !escape) {
      const cur = q.shift();
      if (cur.d >= 3) continue;
      for (const [dx, dy] of DIRS) {
        const nx = cur.cx + dx, ny = cur.cy + dy;
        if (isSolidCell(g, nx, ny)) continue;
        if (dx && dy && (isSolidCell(g, cur.cx + dx, cur.cy) || isSolidCell(g, cur.cx, cur.cy + dy))) continue;
        const key = nx + ',' + ny;
        if (used.has(key)) continue;
        used.add(key);
        const cx = nx * CELL + 8, cy = ny * CELL + 8;
        const tA = cur.t + Math.hypot(cx - cur.px, cy - cur.py) / TUNE.walkSpeed;
        if (tA > tLast) continue;
        if (!free(nx, ny, tA - 0.05, tA + 0.15)) continue;
        if (free(nx, ny, tA + 0.15, tLast)) { escape = true; break; }
        q.push({ cx: nx, cy: ny, px: cx, py: cy, d: cur.d + 1, t: tA });
      }
    }
  }
  return { ok: !seen && minD >= 22 && escape, minD, seen, escape };
}

function nearestDesk(S, cands) {
  const p = S.player;
  let best = null, bd = Infinity;
  for (const d of cands) {
    const q = Math.hypot(d.x - p.x, d.y - p.y);
    if (q < bd) { bd = q; best = d; }
  }
  return best;
}

function chooseGoal(S, policy, bankDone) {
  const p = S.player;
  const heist = S.meta.mode === 'HEIST';
  const prize = S.desks.find((d) => d.prize) || null;
  if (policy === 'bank' && !bankDone) {
    if (p.carrying > 0) {
      const d = nearestDesk(S, S.desks.filter((d) => !d.locked));
      return { type: 'desk', desk: d, act: 'bank' };
    }
    const cand = S.desks.filter((d) => d.hasLedger && !d.locked && (!heist || d !== prize));
    if (cand.length) return { type: 'desk', desk: nearestDesk(S, cand), act: 'take' };
  }
  if (heist) {
    if (prize && prize.hasLedger) return { type: 'desk', desk: prize, act: 'take' };
    return { type: 'gate' };
  }
  if (S.gateOpen) return { type: 'gate' };
  const cand = S.desks.filter((d) => d.hasLedger && !d.locked);
  if (cand.length) return { type: 'desk', desk: nearestDesk(S, cand), act: 'take' };
  return { type: 'gate' };
}

// Full-simulation rollout of a gate dash: clone the real level state and walk `path` (cell list,
// first cell = next waypoint) at walk speed with the same waypoint logic the bot uses. Returns true
// only when the bot escapes at the gate before any warden sees or catches it. Footfall noise, WARY
// tracking, weather, gates and doors all run for real, so a passing rollout is a safe dash.
function rolloutGate(S, path, stopPx) {
  const dbg = process.env.BOT_ROLLDBG;
  if (!path || !path.length) return false;
  const S2 = structuredClone(S);
  if (S2.finished) return false;
  const baseSeen = S.seenCount, baseCaught = S.caughtCount;
  const p2 = S2.player;
  const gx = S.gate.x, gy = S.gate.y;
  const input = mkInput();
  const maxT = Math.min(6, path.length * CELL / TUNE.walkSpeed + 1.5);
  let wi = 0, res = false, why = 'timeout';
  for (let t = 0; t < maxT; t += DT) {
    if (S2.seenCount > baseSeen || S2.caughtCount > baseCaught) { res = false; why = 'caught/seen'; break; }
    if (S2.finished) { res = true; why = 'fin'; break; }
    while (wi < path.length - 1) {
      const c = path[wi];
      if (Math.hypot(p2.x - (c.x * CELL + 8), p2.y - (c.y * CELL + 8)) < 6) wi++; else break;
    }
    const c = path[wi];
    const cpx = c.x * CELL + 8, cpy = c.y * CELL + 8;
    const dx = cpx - p2.x, dy = cpy - p2.y, dl = Math.hypot(dx, dy);
    input.mx = dl > 0.5 ? dx / dl : 0;
    input.my = dl > 0.5 ? dy / dl : 0;
    input.sneak = false;
    step(S2, input, DT);
  }
  if (dbg) console.log(`  [roll] t0=${S.time.toFixed(2)} len=${path.length} res=${res} why=${why} t1=${S2.time.toFixed(2)} p2=(${p2.x.toFixed(0)},${p2.y.toFixed(0)}) ${S2.wardens.map((w) => `${w.name[0]}:${w.state}:${w.x.toFixed(0)},${w.y.toFixed(0)}:${w.susp.toFixed(0)}`).join(' ')}`);
  return res;
}

// Plays one level with a policy ('carry' or 'bank'). Returns measured stats.
export function runRound(roundId, variant = 0, policy = 'carry', opts = {}) {
  const S = buildLevel(roundId, variant);
  const maxT = opts.maxT || 210;
  const p = S.player;
  let path = [], pathT = -1, pathKey = '', goalKey = '', goal = null;
  let predT = -1, danger = null;
  let pickT = -1, pickWin = null;
  let lastX = p.x, lastY = p.y, stuckT = 0;
  let bankDone = false, bellInfo = null, prevCaught = 0, prevSeen = 0;
  let lastInteractT = -1, lastSelectT = -1;
  let fleeCell = null, fleeT = -1, prevFleeing = false, flees = 0;
  let waitInfo = null, waitPickT = -1, waitInfoKey = '', waitCommit = false;
  let safeMoveT = -1;
  let peakSusp = 0, peakInfo = '', waitT = 0, traceT = -1;
  let dash = null, gcRoll = false, gcRollPathT = -1;

  // Gate path refreshed every 0.1 s; full = safe prefix at `spd` with the gate stop cell checked;
  // roll = full-simulation rollout of a walk-speed dash along the whole path (cached per path).
  const gateCheck = (now, spd, allowRoll) => {
    const gx = S.gate.cx, gy = S.gate.cy;
    const tkey = `g${gx},${gy}`;
    if (now - pathT >= 0.1 - 1e-6 || !path.length || pathKey !== tkey) {
      pathT = now; pathKey = tkey;
      const sc = pxToCell(p.x, p.y);
      const cost = (x, y) => danger.evalCell(x, y).cost;
      let pth = findPath(S.grid, sc.x, sc.y, gx, gy, cost, wideCanMove);
      if (!pth) pth = findPath(S.grid, sc.x, sc.y, gx, gy, cost, null);
      path = pth ? pth.slice(1) : [];
      while (path.length && path[0].x === sc.x && path[0].y === sc.y) path.shift();
    }
    const full = path.length ? pathSafe(danger, path, p, spd, gx, gy, TUNE.gateRadius, true) : 0;
    let roll = false;
    if (allowRoll && path.length && path.length <= 40) {
      if (gcRollPathT !== pathT) { gcRollPathT = pathT; gcRoll = rolloutGate(S, path, TUNE.gateRadius - 2); }
      roll = gcRoll;
    }
    return { full, roll };
  };

  const finishStats = () => ({
    roundId, variant, policy, finished: !!S.finished, time: S.time, score: S.finished ? S.finished.score : S.banked + p.carrying * TUNE.carryValue,
    banked: S.banked, bankedCount: S.bankedCount, carried: p.carrying, caught: S.caughtCount, seen: S.seenCount,
    medals: S.finished ? S.finished.medals : null, medalCount: S.finished ? S.finished.medalCount : 0,
    flags: { ...S.flags }, bellInfo, alarm: S.alarm, flees, peakSusp, peakInfo, waitT,
  });

  while (!S.finished && S.time < maxT) {
    const input = mkInput();
    const now = S.time;

    for (const w of S.wardens) if (w.susp > peakSusp) { peakSusp = w.susp; peakInfo = `${w.name} ${w.state} t=${now.toFixed(1)}`; }

    // ---- goal selection ----
    goal = chooseGoal(S, policy, bankDone);
    const gk = goal.type === 'gate' ? 'gate' : `desk${goal.desk.id}:${goal.act}:${goal.desk.hasLedger}:${goal.desk.locked}`;
    if (gk !== goalKey) { goalKey = gk; path = []; pathT = -1; pickWin = null; waitInfo = null; waitInfoKey = ''; waitCommit = false; }

    // ---- refresh prediction + danger every 0.1 s ----
    if (!danger || now - predT >= PRED_EVERY - 1e-6) {
      predT = now;
      danger = makeDanger(S, predictWardens(S, PRED_HORIZON, PRED_EVERY));
    }
    const pc = pxToCell(p.x, p.y);
    const here = danger.evalPoint(p.x, p.y);
    const hereVisSoon = (here.visMask & NEAR_MASK) !== 0;
    const hereEyeSoon = (here.eyeMask & NEAR_MASK) !== 0;

    let near = Infinity, anySeen = false, seenState = false, warn = false;
    for (const w of S.wardens) {
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d < near) near = d;
      if (w.state === 'SEEN') seenState = true;
      if (w.state === 'SEEN' || w.sees) anySeen = true;
      if (w.sees && w.susp >= 27) warn = true;
    }
    if (S.eye && S.eye.sees) anySeen = true;
    const carrying = p.carrying > 0;
    const onRug = S.grid.rug[idx(S.grid, pc.x, pc.y)] === 1;
    const weNow = S.weather;
    const walkR = TUNE.footWalk * (carrying ? TUNE.footCarry : 1) * (onRug ? TUNE.footRug : 1) * (weNow.rain.active ? TUNE.footRain : 1) * (weNow.bell.active ? TUNE.bellMask : 1);
    input.sneak = near < walkR + 38 || anySeen || warn;

    // ---- committed gate dash: re-validate every 0.1 s with a full-sim rollout ----
    let dashNow = false;
    if (dash) {
      if (goal.type !== 'gate' || seenState) dash = null;
      else {
        if (now - dash.t >= 0.1 - 1e-6) {
          dash.t = now;
          while (dash.i < dash.path.length - 1) {
            const c = dash.path[dash.i];
            if (Math.hypot(p.x - (c.x * CELL + 8), p.y - (c.y * CELL + 8)) < 6) dash.i++; else break;
          }
          if (!rolloutGate(S, dash.path.slice(dash.i), TUNE.gateRadius - 2)) {
            if (opts.debug) console.log(`  [dash cancel t=${now.toFixed(2)}] p=(${p.x.toFixed(0)},${p.y.toFixed(0)}) i=${dash.i}/${dash.path.length}`);
            dash = null; gcRollPathT = -1; gcRoll = false;
          }
        }
        if (dash) dashNow = true;
      }
    }

    // ---- flee when seen, predicted in a cone soon, or about to be caught ----
    const committed = S.pickHold > 0.02 && S.tools.active === 'pick';
    // While a wait-cell path is safe for the next cells, the bot is leaving the danger at its feet:
    // only a warden that actually sees it can interrupt the move.
    const onSafePath = now - safeMoveT <= 0.12;
    const fleeNow = committed
      ? (here.nearSoon < 23 || seenState || warn)
      : (anySeen || warn || (!onSafePath && (hereVisSoon || hereEyeSoon || here.nearSoon < 24)));
    let fleeing = false, lastMoveK = 0, lastWaitMove = false, lastMp = '-', lastGc = '-';
    if (dashNow) {
      // committed dash: run the gate path instead of fleeing
    } else if (fleeNow) {
      // If a full walk-speed dash along the gate path passes the rollout, commit to it.
      if (goal.type === 'gate' && !committed && !anySeen && !seenState && !warn) {
        const gc = gateCheck(now, TUNE.walkSpeed, true);
        if (gc.roll) {
          dash = { path: path.slice(), i: 0, t: now }; dashNow = true;
          if (opts.debug) console.log(`  [dash start t=${now.toFixed(2)}] p=(${p.x.toFixed(0)},${p.y.toFixed(0)}) len=${dash.path.length} flee`);
        }
      }
      if (!dashNow) {
        if (!prevFleeing || !fleeCell || now - fleeT > 0.25) {
          fleeCell = pickFleeCell(S, danger, p, TUNE.walkSpeed);
          fleeT = now;
          if (!prevFleeing) flees++;
        }
        fleeing = !!fleeCell;
        if (fleeing) input.sneak = false;
      }
    }
    if (fleeing !== prevFleeing) { prevFleeing = fleeing; path = []; pathT = -1; waitInfo = null; waitInfoKey = ''; waitCommit = false; }

    // ---- locked desk: wait for a clean pick window before stepping in ----
    let waitForPick = false;
    if (!fleeing && goal.type === 'desk' && goal.desk.locked) {
      const d = goal.desk;
      const dd = dist(p.x, p.y, d.x, d.y);
      if (dd <= 110) {
        const canWalk = !anySeen && !seenState && !warn && near > walkR + 38;
        const spd = canWalk ? TUNE.walkSpeed : TUNE.sneakSpeed;
        const arriveIn = Math.max(0, (dd - DESK_STOP) / spd) + 0.12;
        if (!pickWin || now - pickT >= 0.12) {
          pickT = now;
          pickWin = pickWindow(S, d, p, arriveIn);
        }
        if (!pickWin.ok && !committed) waitForPick = true;
        else if (pickWin.ok && canWalk) input.sneak = false;
      } else {
        pickWin = null;
      }
    } else {
      pickWin = null;
    }

    // ---- at desk? ----
    let atDesk = null;
    if (!fleeing && !waitForPick && goal.type === 'desk') {
      const d = goal.desk;
      if (dist(p.x, p.y, d.x, d.y) <= DESK_STOP) atDesk = d;
    }

    if (atDesk) {
      const d = atDesk;
      if (d.locked) {
        if (S.tools.active !== 'pick') {
          if (S.tools.pick > 0 && now - lastSelectT > 0.15) { input.selectTool = 'pick'; lastSelectT = now; }
        } else if (S.tools.pick > 0) {
          input.interact = true;
        }
      } else if (d.hasLedger || p.carrying > 0) {
        if (now - lastInteractT > 0.25) { input.interactPressed = true; lastInteractT = now; }
      }
    } else {
      // ---- move toward the goal, a flee cell, or a safe waiting cell ----
      const spd = input.sneak ? TUNE.sneakSpeed : TUNE.walkSpeed;
      const target = fleeing ? fleeCell : goal.type === 'gate' ? { x: S.gate.cx, y: S.gate.cy } : { x: goal.desk.cx, y: goal.desk.cy };
      const stopDist = fleeing ? 8 : goal.type === 'gate' ? TUNE.gateRadius - 2 : DESK_STOP;
      let tpx = target.x * CELL + 8, tpy = target.y * CELL + 8;
      let movePath = null, moveK = 0, waitMove = false;
      // A wait target chosen because the goal path was blocked stays in force until the bot reaches
      // it or its path stops being safe: otherwise the bot flips between the goal and the wait cell.
      let stayWait = false, wkStay = 0, wPath = null;
      if (!waitForPick && !fleeing && !dashNow && goal.type !== 'gate' && waitCommit && waitInfo && !waitInfo.unsafe) {
        if (pc.x === waitInfo.x && pc.y === waitInfo.y) {
          waitCommit = false;
        } else {
          let wi = 0;
          while (wi < waitInfo.path.length && !(waitInfo.path[wi].x === pc.x && waitInfo.path[wi].y === pc.y)) wi++;
          if (wi >= waitInfo.path.length) {
            wPath = findPath(S.grid, pc.x, pc.y, waitInfo.x, waitInfo.y, (x, y) => danger.evalCell(x, y).cost, wideCanMove);
            if (wPath) { wPath = wPath.slice(1); while (wPath.length && wPath[0].x === pc.x && wPath[0].y === pc.y) wPath.shift(); }
          } else {
            wPath = waitInfo.path.slice(wi);
          }
          if (wPath && wPath.length) {
            wkStay = pathSafe(danger, wPath, p, spd, waitInfo.x, waitInfo.y, -1);
            if (wkStay > 0) { waitInfo.path = wPath; stayWait = true; } else waitCommit = false;
          } else waitCommit = false;
        }
      }
      if (waitForPick) {
        // no pick window yet: wait at the safest reachable cell near the desk
        const wkey = `p${pc.x},${pc.y}`;
        if (!waitInfo || waitInfoKey !== wkey || now - waitPickT > 0.1) {
          waitPickT = now; waitInfoKey = wkey;
          waitInfo = pickFleeCell(S, danger, p, spd, 1.2, { x: goal.desk.x, y: goal.desk.y }, 0.4);
        }
        if (waitInfo && waitInfo.path.length) {
          const wk = pathSafe(danger, waitInfo.path, p, spd, waitInfo.x, waitInfo.y, -1);
          if (wk > 0) { movePath = waitInfo.path; moveK = wk; waitMove = true; }
        }
      } else if (Math.hypot(p.x - tpx, p.y - tpy) > stopDist) {
        if (dashNow) {
          while (dash.i < dash.path.length - 1) {
            const c = dash.path[dash.i];
            if (Math.hypot(p.x - (c.x * CELL + 8), p.y - (c.y * CELL + 8)) < 6) dash.i++; else break;
          }
          movePath = dash.path.slice(dash.i);
          moveK = movePath.length;
          input.sneak = false;
        } else if (fleeing) {
          movePath = fleeCell.path || [];
          moveK = fleeCell.unsafe ? movePath.length : pathSafe(danger, movePath, p, spd, target.x, target.y, -1);
          if (moveK === 0 && now - fleeT > 0.1) {
            fleeCell = pickFleeCell(S, danger, p, spd);
            fleeT = now;
            if (fleeCell) {
              target.x = fleeCell.x; target.y = fleeCell.y;
              tpx = fleeCell.x * CELL + 8; tpy = fleeCell.y * CELL + 8;
              movePath = fleeCell.path || [];
              moveK = fleeCell.unsafe ? movePath.length : pathSafe(danger, movePath, p, spd, fleeCell.x, fleeCell.y, -1);
            }
          }
        } else {
          let gc = null;
          if (goal.type === 'gate') {
            gc = gateCheck(now, spd, !anySeen && !seenState && !warn);
            lastGc = `${gc.full}/${path.length}/${spd}`;
            if (gc.roll) {
              dash = { path: path.slice(), i: 0, t: now };
              dashNow = true;
              if (opts.debug) console.log(`  [dash start t=${now.toFixed(2)}] p=(${p.x.toFixed(0)},${p.y.toFixed(0)}) len=${dash.path.length} move`);
              movePath = dash.path.slice(0);
              moveK = movePath.length;
              input.sneak = false;
            }
          } else {
            const tkey = `g${target.x},${target.y}`;
            if (now - pathT > 0.3 || !path.length || pathKey !== tkey) {
              const sc = pxToCell(p.x, p.y);
              const cost = (x, y) => danger.evalCell(x, y).cost;
              let pth = findPath(S.grid, sc.x, sc.y, target.x, target.y, cost, wideCanMove);
              if (!pth) pth = findPath(S.grid, sc.x, sc.y, target.x, target.y, cost, null);
              const np = pth ? pth.slice(1) : [];
              while (np.length && np[0].x === sc.x && np[0].y === sc.y) np.shift();
              // Hysteresis: keep the route we are on while its next steps are still safe.
              const keep = pathKey === tkey && path.length && np.length &&
                (np[0].x !== path[0].x || np[0].y !== path[0].y) &&
                pathSafe(danger, path, p, spd, target.x, target.y, DESK_STOP + 6, false) >= 3;
              pathT = now; pathKey = tkey;
              if (!keep) path = np;
            }
          }
          if (!dashNow && path.length) {
            movePath = path;
            if (gc) {
              moveK = gc.full;
            } else {
              moveK = pathSafe(danger, path, p, spd, target.x, target.y, DESK_STOP + 6, false);
            }
            if (stayWait || moveK === 0 || (moveK < path.length && moveK < 2)) {
              // first step is unsafe, or the safe run is too short to commit: wait at the safest
              // nearby cell instead of stepping into a dead end
              if (stayWait) {
                movePath = wPath; moveK = wkStay; waitMove = true;
              } else {
                const wkey = `${pc.x},${pc.y}`;
                if (!waitInfo || waitInfoKey !== wkey || now - waitPickT > 0.1) {
                  waitPickT = now; waitInfoKey = wkey;
                  waitInfo = pickFleeCell(S, danger, p, spd, 1.2, { x: p.x, y: p.y }, 0.12);
                }
                if (waitInfo && waitInfo.path.length) {
                  const wk = pathSafe(danger, waitInfo.path, p, spd, waitInfo.x, waitInfo.y, -1);
                  if (wk > 0) { movePath = waitInfo.path; moveK = wk; waitMove = true; waitCommit = !waitInfo.unsafe; }
                  else { movePath = null; moveK = 0; waitCommit = false; }
                } else { movePath = null; moveK = 0; waitCommit = false; }
              }
            }
          }
        }
      }
      lastMoveK = moveK; lastWaitMove = waitMove; lastMp = movePath && movePath.length ? `${movePath[0].x},${movePath[0].y}` : '-';
      if (waitMove && moveK >= 2 && movePath && movePath.length) safeMoveT = now;
      if (moveK > 0 && movePath && movePath.length) {
        let c = movePath[0];
        let cpx = c.x * CELL + 8, cpy = c.y * CELL + 8;
        while (movePath.length > 1 && Math.hypot(p.x - cpx, p.y - cpy) < 6) {
          movePath.shift(); c = movePath[0]; cpx = c.x * CELL + 8; cpy = c.y * CELL + 8;
        }
        const dx = cpx - p.x, dy = cpy - p.y, dl = Math.hypot(dx, dy);
        if (dl > 0.5) { input.mx = dx / dl; input.my = dy / dl; }
      } else if (!fleeing && !waitForPick && !path.length) {
        const dx = tpx - p.x, dy = tpy - p.y, dl = Math.hypot(dx, dy);
        if (dl > 0.5) { input.mx = dx / dl; input.my = dy / dl; }
      } else {
        waitT += DT;
      }
    }

    // ---- stuck detection ----
    if (input.mx || input.my) {
      if (Math.hypot(p.x - lastX, p.y - lastY) < 0.4) {
        stuckT += DT;
        if (stuckT > 0.6) { stuckT = 0; path = []; pathT = -1; pathKey = ''; }
      } else { stuckT = 0; lastX = p.x; lastY = p.y; }
    } else { lastX = p.x; lastY = p.y; stuckT = 0; }

    if (opts.trace && now - traceT >= (opts.traceEvery || 1)) {
      traceT = now;
      const ws = S.wardens.map((w) => `${w.name[0]}(${w.x.toFixed(0)},${w.y.toFixed(0)},${(w.angle * 180 / Math.PI).toFixed(0)}°,${w.state[0]}${w.sees ? '!' : ''}${w.susp >= 20 ? w.susp.toFixed(0) : ''})`).join(' ');
      console.log(`  t=${now.toFixed(1)} p=(${p.x.toFixed(0)},${p.y.toFixed(0)}) sn=${input.sneak ? 1 : 0} nr=${near.toFixed(0)} wr=${walkR.toFixed(0)} ${ws} goal=${goalKey} flee=${fleeing}${fleeCell ? `->(${fleeCell.x},${fleeCell.y})${fleeCell.unsafe ? '!' : ''}` : ''} waitPick=${waitForPick} pickWin=${pickWin ? `${pickWin.ok}/${pickWin.minD.toFixed(0)}/${pickWin.seen}` : '-'} here=${here.cost.toFixed(0)}/${hereVisSoon ? 'V' : '-'}${hereEyeSoon ? 'E' : '-'}/${here.nearSoon.toFixed(0)}/${here.nearMin.toFixed(0)} path=${path.length}[${path.slice(0, 14).map((c) => `${c.x},${c.y}`).join(' ')}] mk=${lastMoveK}${lastWaitMove ? 'w' : ''} gc=${lastGc} mp=${lastMp} inp=${input.mx.toFixed(2)},${input.my.toFixed(2)}${waitInfo ? ` waitCell=(${waitInfo.x},${waitInfo.y})` : ''} wait=${waitT.toFixed(1)}`);
    }

    // ---- snapshot before step for the desk-bell test ----
    const bx = p.x, by = p.y;
    const before = S.wardens.map((w) => ({ state: w.state, susp: w.susp, d: dist(w.x, w.y, p.x, p.y) }));
    const prevB = S.flags.deskBells || 0;
    step(S, input, DT);

    if ((S.flags.deskBells || 0) > prevB) {
      bankDone = true;
      const raised = [];
      S.wardens.forEach((w, i) => {
        const b = before[i];
        if (b.state === 'WARY' || b.state === 'SEARCHING') raised.push({ name: w.name, kind: 'searching+15', delta: +(w.susp - b.susp).toFixed(1) });
        else if (b.state === 'ON_ROUNDS' && b.d <= TUNE.deskBellNoise) raised.push({ name: w.name, kind: 'onrounds+15', delta: +(w.susp - b.susp).toFixed(1), to: w.state });
      });
      bellInfo = { bells: S.flags.deskBells, raised, alarmAfter: S.alarm };
    }
    if (S.seenCount > prevSeen) {
      if (opts.debug) console.log(`  [seen t=${S.time.toFixed(1)}] at (${p.x.toFixed(0)},${p.y.toFixed(0)}) goal=${goalKey} fleeing=${fleeing} ${S.wardens.map((w) => `${w.name[0]}:${w.state}:${w.susp.toFixed(0)}`).join(' ')}`);
      prevSeen = S.seenCount;
    }
    if (S.caughtCount > prevCaught) {
      if (opts.debug) console.log(`  [catch t=${S.time.toFixed(1)}] at (${bx.toFixed(0)},${by.toFixed(0)}) goal=${goalKey} fleeing=${fleeing}`);
      prevCaught = S.caughtCount; path = []; pathT = -1; goalKey = ''; pickWin = null; waitInfo = null; waitInfoKey = ''; fleeCell = null;
    }
  }
  return finishStats();
}

// ---------- scripted system tests ----------
const results = [];
function check(name, cond, detail = '') {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}
function teleport(S, x, y) { S.player.x = x; S.player.y = y; S.player.cx = Math.floor(x / CELL); S.player.cy = Math.floor(y / CELL); }
function runSteps(S, n, inputFn) {
  for (let i = 0; i < n && !S.finished; i++) {
    const inp = inputFn ? inputFn(i) : {};
    step(S, inp, DT);
  }
}

function testLampPinch() {
  const S = buildLevel(1, 0);
  const lamp = S.lamps[0];
  teleport(S, lamp.x, lamp.y);
  step(S, { interactPressed: true }, DT);
  const snuffed = !lamp.lit && S.flags.lampSnuffs === 1 && S.flags.everLamp === true && Math.abs(lamp.snuffT - TUNE.lampSnuffTime) < 0.2;
  teleport(S, S.start.x, S.start.y);
  S.player.grace = 999;
  runSteps(S, Math.ceil((TUNE.lampSnuffTime + 0.4) / DT));
  check('lamp pinch (E) snuffs lamp', snuffed, `lit=${lamp.lit} snuffs=${S.flags.lampSnuffs}`);
  check('lamp relights after timer', lamp.lit && lamp.snuffT === 0, `lit=${lamp.lit} t=${S.time.toFixed(1)}`);
}

function findThrowSpot(S, w) {
  // Floor cell near the warden, and a floor cell 80-140 px away with clear LOS to it.
  const g = S.grid;
  const targets = [];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const x = w.cx + dx, y = w.cy + dy;
    if (!inGrid(g, x, y) || isSolidCell(g, x, y) || (dx === 0 && dy === 0)) continue;
    const c = cc({ x, y });
    if (Math.hypot(c.x - w.x, c.y - w.y) > 40) continue;
    targets.push({ x, y, px: c.x, py: c.y });
  }
  for (const t of targets) {
    for (let y = 2; y < 31; y++) for (let x = 2; x < 47; x++) {
      if (isSolidCell(g, x, y)) continue;
      const c = cc({ x, y });
      const d = Math.hypot(c.x - t.px, c.y - t.py);
      if (d < 80 || d > 140) continue;
      if (!hasLOS(g, c.x, c.y, t.px, t.py)) continue;
      return { from: c, target: t };
    }
  }
  return null;
}

function testCorkDecoy() {
  const S = buildLevel(1, 0);
  const w = S.wardens[0];
  const spot = findThrowSpot(S, w);
  if (!spot) { check('chalk lure pulls warden (WARY)', false, 'no throw spot'); return; }
  teleport(S, spot.from.x, spot.from.y);
  S.player.grace = 0.05;
  step(S, { throwPressed: true, aimX: spot.target.px, aimY: spot.target.py }, DT);
  runSteps(S, 60);
  const landed = S.flags.corkTosses === 1 && S.flags.everClatter === true && S.badges.clatter > 0;
  const lured = w.state === 'WARY' && w.investigate && Math.hypot(w.investigate.x - spot.target.px, w.investigate.y - spot.target.py) < 24;
  check('chalk lure clatters', landed, `tosses=${S.flags.corkTosses} clatter=${S.badges.clatter.toFixed(1)}`);
  check('chalk lure pulls warden (WARY)', lured, `state=${w.state} susp=${w.susp.toFixed(0)}`);
}

function testCatchRecovery() {
  const S = buildLevel(1, 0);
  const desk = S.desks[0];
  teleport(S, desk.x, desk.y);
  step(S, { interactPressed: true }, DT);
  const took = S.player.carrying === 1 && !desk.hasLedger && S.gateOpen;
  // Gate is open but standing at gate only finishes when gate is open; test closed gate first.
  const S2 = buildLevel(1, 0);
  teleport(S2, S2.gate.x, S2.gate.y);
  runSteps(S2, 10);
  check('locked gate does not finish', S2.finished === null && S2.gateOpen === false);
  // Catch: step next to a warden.
  const w = S.wardens[0];
  teleport(S, w.x + 6, w.y);
  step(S, {}, DT);
  const p = S.player;
  const recovered = S.caughtCount === 1 && p.carrying === 0 && desk.hasLedger === true && S.gateOpen === false &&
    Math.hypot(p.x - S.start.x, p.y - S.start.y) < 1 && p.grace > 1 && S.flags.everCaught === true &&
    S.wardens.every((o) => o.state === 'ON_ROUNDS');
  check('take ledger opens gate', took, `carry=${S.player.carrying} gate=${S.gateOpen}`);
  check('catch returns ledger, respawns, relocks gate', recovered, `caught=${S.caughtCount} carry=${p.carrying} desk=${desk.hasLedger} gate=${S.gateOpen} grace=${p.grace.toFixed(2)}`);
}

function testEye() {
  const S = buildLevel(5, 0);
  const eye = S.eye;
  // Find an open floor spot in the lens fan with line of sight (dressing varies by chart).
  let placed = false;
  for (const d of [40, 56, 72, 88, 104, 120]) {
    for (const da of [0, 0.12, -0.12, 0.24, -0.24, 0.34, -0.34]) {
      const px = eye.x + Math.cos(eye.base + da) * d, py = eye.y + Math.sin(eye.base + da) * d;
      const cx = Math.floor(px / CELL), cy = Math.floor(py / CELL);
      if (!inGrid(S.grid, cx, cy) || isSolidCell(S.grid, cx, cy)) continue;
      if (!hasLOS(S.grid, eye.x, eye.y, px, py)) continue;
      if (inShadeEllipse(S.weather.shadeEllipse, px, py)) continue;
      teleport(S, px, py); placed = true; break;
    }
    if (placed) break;
  }
  let fired = false, firedAt = 0;
  for (let i = 0; i < 60 * 6 && !fired; i++) {
    step(S, {}, DT);
    if (S.flags.everEye) { fired = true; firedAt = S.time; }
  }
  const wary = S.wardens.filter((w) => w.susp >= 30 || w.state === 'WARY').length;
  check('watch lens fires (alarm +9, wardens alerted)', fired && S.alarm >= TUNE.eyeAlarm - 0.5 && wary === S.wardens.length,
    `fired=${fired} t=${firedAt.toFixed(2)} alarm=${S.alarm.toFixed(1)} wary=${wary}/${S.wardens.length}`);
}

function testTideBell() {
  const S = buildLevel(1, 0);
  S.player.grace = 999;
  S.wardens[0].lastSeenRoom = 0; // TL
  let ringT = -1, snap = null;
  for (let i = 0; i < 60 * 33; i++) {
    if (S.time >= 29.8 && S.alarm < 75) S.alarm = 80;
    step(S, {}, DT);
    if (S.flags.bellRings > 0 && !snap) {
      ringT = S.time;
      snap = S.wardens.map((w) => ({ name: w.name, state: w.state, susp: w.susp, ix: w.investigate ? w.investigate.x : -1, iy: w.investigate ? w.investigate.y : -1 }));
    }
  }
  const tl = S.rooms[0], br = S.rooms[6];
  const tlx = tl.cx * CELL + 8, tly = tl.cy * CELL + 8;
  const brx = br.cx * CELL + 8, bry = br.cy * CELL + 8;
  const allWary = snap && snap.every((s) => s.state === 'WARY' && s.susp >= 44.5);
  const w0 = snap && Math.hypot(snap[0].ix - tlx, snap[0].iy - tly) < 2;
  const others = snap && snap.slice(1).every((s) => Math.hypot(s.ix - brx, s.iy - bry) < 2);
  check('harbor bell rings at 0:30 and stirs wardens to last-seen room', ringT > 29.9 && ringT < 30.3 && allWary && w0 && others,
    `t=${ringT.toFixed(2)} states=${snap ? snap.map((s) => s.state).join(',') : 'none'}`);
}

function testForecast() {
  const S = buildLevel(1, 0);
  const f0 = forecastRows(weatherAt(S, 0));
  const f19 = forecastRows(weatherAt(S, 19));
  const ok0 = f0[0].label === 'SQUALL' && f0[0].text === 'in 0:18' && f0[1].label === 'FOG BANK' && f0[1].text === 'in 0:09' && f0[2].label === 'HARBOR BELL' && f0[2].text === 'in 0:30';
  const ok19 = f19[0].active && f19[0].text === 'NOW 0:04';
  check('forecast rows at t=0 (squall 0:18, fog 0:09, bell 0:30)', ok0, f0.map((r) => `${r.label} ${r.text}`).join(' | '));
  check('forecast shows active squall at t=19', ok19, f19.map((r) => `${r.label} ${r.text}`).join(' | '));
}

function testShade() {
  const S = buildLevel(1, 0);
  const t = 4;
  S.time = t;
  S.weather = weatherAt(S, t);
  const e = S.weather.shadeEllipse;
  S.player.grace = 999;
  teleport(S, e.x, e.y);
  step(S, {}, DT);
  check('fog bank hides player (inShade + hidden)', S.player.inShade && S.player.hidden, `ellipse=(${e.x.toFixed(0)},${e.y.toFixed(0)}) inShade=${S.player.inShade} hidden=${S.player.hidden}`);
}

function testGangplank() {
  const S = buildLevel(4, 0);
  S.player.grace = 999;
  runSteps(S, Math.ceil(4.05 / DT));
  const pl = S.plank;
  const atEnd = pl.step === pl.steps && Math.abs(pl.cx - 160) < 1 && Math.abs(pl.cy - 488) < 1;
  teleport(S, pl.cx, pl.cy);
  step(S, {}, DT);
  const lee = inGangwayLee(pl, S.player.x, S.player.y) && S.player.inLee && S.player.hidden;
  // Hold test: stand on the far cell so the cart cannot slide into it.
  const S2 = buildLevel(4, 0);
  S2.player.grace = 999;
  teleport(S2, 9 * CELL + 8, 30 * CELL + 8);
  runSteps(S2, Math.ceil(4.2 / DT));
  check('gangway eases to far end of track', atEnd, `step=${pl.step}/${pl.steps} at (${pl.cx.toFixed(0)},${pl.cy.toFixed(0)})`);
  check('gangway lee hides player', lee, `inLee=${S.player.inLee} hidden=${S.player.hidden}`);
  check('gangway holds when player blocks target cell', S2.plank.held === true && S2.plank.step < S2.plank.steps, `held=${S2.plank.held} step=${S2.plank.step}/${S2.plank.steps}`);
}

function testLampLighter() {
  const S = buildLevel(7, 0);
  const lamp = S.lamps[1];
  snuffLamp(S, lamp, TUNE.lampSnuffTime);
  teleport(S, S.start.x, S.start.y);
  S.player.grace = 999;
  let tRel = -1;
  for (let i = 0; i < 60 * 11 && tRel < 0; i++) {
    step(S, {}, DT);
    if (S.flags.lampRelights >= 1) tRel = S.time;
  }
  const wren = S.wardens.find((w) => w.lampLighter);
  const nearLamp = wren && dist(wren.x, wren.y, lamp.x, lamp.y) <= TUNE.lampLighterRange + 4;
  check('lamp-lighter warden relights snuffed lamp', tRel > 0 && lamp.lit && nearLamp, `t=${tRel.toFixed(2)} relights=${S.flags.lampRelights} dist=${wren ? dist(wren.x, wren.y, lamp.x, lamp.y).toFixed(0) : '-'}`);
}

function testWaryDecay() {
  const S = buildLevel(1, 0);
  S.player.grace = 999;
  const w = S.wardens[0];
  addSuspicion(S, w, 40, w.x + 8, w.y, 2.6);
  const started = w.state === 'WARY' && Math.abs(w.susp - 40) < 0.01;
  runSteps(S, 60);
  const decayed = Math.abs(w.susp - (40 - TUNE.susDecay)) < 0.6;
  runSteps(S, 150);
  check('WARY suspicion decays at 16/s', started && decayed, `susp=${w.susp.toFixed(1)}`);
  check('WARY returns to ON ROUNDS after scan', w.state === 'ON_ROUNDS', `state=${w.state}`);
}

function testBuyTool() {
  const S = buildLevel(6, 0);
  S.banked = 100;
  const failBuy = selectTool(S, 'lint') === false && S.tools.lint === 0 && S.tools.active === 'cork' && S.banked === 100;
  S.banked = 200;
  const okBuy = selectTool(S, 'lint') === true && S.tools.lint === 1 && S.tools.active === 'lint' && S.banked === 50 && S.flags.bought === 1;
  const freeCork = selectTool(S, 'cork') === true && S.tools.active === 'cork' && S.tools.cork === 2 && S.banked === 50;
  check('priced tools: buy snuffer $150, refuse when short, chalk free from stock', failBuy && okBuy && freeCork, `banked=${S.banked} lint=${S.tools.lint} active=${S.tools.active}`);
}

// Forecast vs actual: (a) WARY scan -> ON_ROUNDS stateEndSecs/endSusp; (b) caughtSecs for a player
// standing in the open in front of a warden.
function testForecastVsActual() {
  {
    const S = buildLevel(1, 0);
    teleport(S, S.gate.x, S.gate.y);
    S.player.grace = 999;
    const w = S.wardens[0];
    addSuspicion(S, w, 40, w.x + 8, w.y, 2.6);
    const f = getForecast(S, w);
    const t0 = S.time;
    let actualT = -1, actualSusp = 0;
    for (let i = 0; i < 60 * 9; i++) {
      step(S, {}, DT);
      if (w.state === 'ON_ROUNDS') { actualT = S.time - t0; actualSusp = w.susp; break; }
    }
    const ok = f.nextState === 'ON_ROUNDS' && f.stateEndSecs != null && actualT > 0 &&
      Math.abs(f.stateEndSecs - actualT) < 0.15 && Math.abs(f.endSusp - actualSusp) < 2;
    check('forecast WARY->ON_ROUNDS end time and suspicion match actual', ok,
      `pred ${f.stateEndSecs != null ? f.stateEndSecs.toFixed(2) : '-'}s/${f.endSusp != null ? f.endSusp.toFixed(1) : '-'}% actual ${actualT.toFixed(2)}s/${actualSusp.toFixed(1)}%`);
  }
  {
    const S = buildLevel(1, 0);
    const w = S.wardens[0];
    let placed = false;
    for (const d of [56, 44, 36, 28]) {
      const px = w.x + Math.cos(w.angle) * d, py = w.y + Math.sin(w.angle) * d;
      teleport(S, px, py);
      S.weather = weatherAt(S, S.time);
      if (inGrid(S.grid, Math.floor(px / CELL), Math.floor(py / CELL)) && hasLOS(S.grid, w.x, w.y, px, py)) { placed = true; break; }
    }
    if (!placed) { check('forecast caughtSecs matches actual catch time', false, 'no open spot in front of warden'); return; }
    const f = getForecast(S, w);
    const t0 = S.time;
    let actualT = -1;
    for (let i = 0; i < 60 * 9; i++) {
      step(S, {}, DT);
      if (S.caughtCount > 0) { actualT = S.time - t0; break; }
    }
    const ok = f.caughtSecs != null && actualT > 0 && Math.abs(f.caughtSecs - actualT) < 0.25;
    check('forecast caughtSecs matches actual catch time', ok,
      `pred ${f.caughtSecs != null ? f.caughtSecs.toFixed(2) : '-'}s actual ${actualT.toFixed(2)}s`);
  }
}

// ---------- main ----------
function main() {
const started = Date.now();
const onlyRound = process.env.BOT_ROUND ? Number(process.env.BOT_ROUND) : 0;
const onlyChart = process.env.BOT_CHART !== undefined && process.env.BOT_CHART !== '' ? Number(process.env.BOT_CHART) : -1;
const skipScripted = process.env.BOT_SKIP_SCRIPTED === '1';

if (!skipScripted) {
  console.log('--- scripted system tests ---');
  testLampPinch();
  testCorkDecoy();
  testCatchRecovery();
  testEye();
  testTideBell();
  testForecast();
  testShade();
  testGangplank();
  testLampLighter();
  testWaryDecay();
  testBuyTool();
  testForecastVsActual();
}

console.log('\n--- bot campaign: all 64 levels (8 rounds x 8 night charts) ---');
const rows = [];
let levels = 0, passed = 0, worstSusp = 0, worstInfo = '', totalT = 0, maxTime = 0, maxTimeInfo = '';
const fails = [];
const t0 = Date.now();
for (const m of ROUNDS_META) {
  if (onlyRound && m.id !== onlyRound) continue;
  let rp = 0, rw = 0, rmax = 0, rsum = 0, rn = 0;
  for (let v = 0; v < VARIANTS_PER_ROUND; v++) {
    if (onlyChart >= 0 && v !== onlyChart) continue;
    const r = runRound(m.id, v, 'carry', {
      maxT: 210,
      trace: process.env.BOT_TRACE === '1',
      traceEvery: Number(process.env.BOT_TRACE_EVERY || 1),
      debug: process.env.BOT_DEBUG === '1',
    });
    if (v === 0) rows.push(r);
    levels++; rn++;
    rsum += r.time;
    if (r.time > rmax) rmax = r.time;
    if (r.peakSusp > rw) rw = r.peakSusp;
    if (r.peakSusp > worstSusp) { worstSusp = r.peakSusp; worstInfo = `R${m.id} chart ${v}: ${r.peakInfo}`; }
    if (r.time > maxTime) { maxTime = r.time; maxTimeInfo = `R${m.id} chart ${v}`; }
    totalT += r.time;
    if (r.finished && r.seen === 0 && r.caught === 0) { passed++; rp++; }
    else fails.push(r);
  }
  if (rn) console.log(`R${String(m.id).padStart(2)} ${m.mode.padEnd(7)} ${m.name.padEnd(22)} ${String(rp).padStart(2)}/${rn} clean  avg t=${(rsum / rn).toFixed(1)}s  max t=${rmax.toFixed(1)}s  peak susp=${rw.toFixed(1)}%`);
}
console.log(`\n${passed}/${levels} levels clean in ${((Date.now() - t0) / 1000).toFixed(1)}s (sim ${totalT.toFixed(0)}s, slowest ${maxTime.toFixed(1)}s ${maxTimeInfo})`);
console.log(`worst peak suspicion: ${worstSusp.toFixed(1)}% (${worstInfo})`);
if (fails.length) {
  console.log(`\nFailures (${fails.length}):`);
  for (const r of fails.slice(0, 60)) console.log(`  R${r.roundId} chart ${r.variant}: finished=${r.finished} seen=${r.seen} caught=${r.caught} t=${r.time.toFixed(1)}s peak=${r.peakSusp.toFixed(0)}% (${r.peakInfo}) wait=${r.waitT.toFixed(1)}s`);
}
if (!onlyRound && onlyChart < 0) {
  check('all 64 levels cleared unseen (seen=0, caught=0)', passed === levels && levels === 64, `${passed}/${levels}`);
}

if (!onlyRound && onlyChart < 0) {
  console.log('\n--- BANK vs CARRY on round 6 ---');
  const r6carry = runRound(6, 0, 'carry', { maxT: 210 });
  const r6bank = runRound(6, 0, 'bank', { maxT: 210 });
  console.log(`CARRY: finished=${r6carry.finished} score=$${r6carry.score} banked=$${r6carry.banked} carried=${r6carry.carried} t=${r6carry.time.toFixed(1)}s`);
  console.log(`BANK:  finished=${r6bank.finished} score=$${r6bank.score} banked=$${r6bank.banked} bankedCount=${r6bank.bankedCount} carried=${r6bank.carried} bells=${r6bank.flags.deskBells || 0} t=${r6bank.time.toFixed(1)}s`);
  if (r6bank.bellInfo) console.log(`  desk bell raised: ${r6bank.bellInfo.raised.map((x) => `${x.name} ${x.kind} +${x.delta}`).join('; ') || 'none'}`);
  check('CARRY round 6: $360 at the gate', r6carry.finished && r6carry.score === 360 && r6carry.banked === 0 && r6carry.carried === 1, `score=${r6carry.score}`);
  check('BANK round 6: +$180 banked, desk bell rings, gate opens', r6bank.finished && r6bank.banked >= 180 && r6bank.bankedCount >= 1 && (r6bank.flags.deskBells || 0) >= 1 && r6bank.flags.everBank === true,
    `banked=${r6bank.banked} bells=${r6bank.flags.deskBells}`);
  check('BANK desk bell raises warden suspicion +15', !!r6bank.bellInfo && r6bank.bellInfo.raised.some((x) => x.delta >= 14.5), r6bank.bellInfo ? r6bank.bellInfo.raised.map((x) => `${x.name}:${x.delta}`).join(',') : 'no bell event');
  for (const m of ROUNDS_META) {
    const r = rows.find((x) => x.roundId === m.id);
    check(`bot completes round ${m.id} (${m.mode}) unseen`, r && r.finished && r.seen === 0 && r.caught === 0, r ? `t=${r.time.toFixed(1)}s score=$${r.score} seen=${r.seen} caught=${r.caught}` : 'missing');
  }
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed in ${((Date.now() - started) / 1000).toFixed(1)}s`);
if (failed.length || (fails.length && !onlyRound)) {
  console.log('BOT FAILED');
  for (const f of failed) console.log('  - ' + f.name + (f.detail ? ` (${f.detail})` : ''));
  process.exit(1);
}
console.log('BOT OK');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
