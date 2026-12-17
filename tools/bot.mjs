// Headless bot: plays all 12 rounds (32 charts each are covered by validate.mjs) and runs
// scripted system tests: lamp pinch, cork decoy, catch/recovery, BANK, CARRY, brass eye,
// tide bell, gangplank lee/hold, lamp-lighter, WARY decay, gate lock, tool buy, forecast, shade.
import { buildLevel } from '../game/systems/level.js';
import { step } from '../game/systems/step.js';
import { TUNE } from '../game/data/tuning.js';
import { CELL, pxToCell, isSolidCell, inGrid } from '../game/world/grid.js';
import { findPath } from '../game/world/pathfind.js';
import { wideCanMove } from '../game/world/connectivity.js';
import { hasLOS } from '../game/world/collision.js';
import { angleDiff, dist } from '../game/src/math.js';
import { inShadeEllipse } from '../game/systems/shade.js';
import { weatherAt, forecastRows } from '../game/systems/weather.js';
import { addSuspicion } from '../game/systems/mind.js';
import { snuffLamp } from '../game/systems/lamplight.js';
import { selectTool } from '../game/systems/tools.js';
import { inPlankLee } from '../game/world/gangplank.js';
import { ROUNDS_META } from '../game/data/rounds.js';

const DT = 1 / 60;
const cc = (c) => ({ x: c.x * CELL + CELL / 2, y: c.y * CELL + CELL / 2 });
const mkInput = () => ({ mx: 0, my: 0, sneak: false, interact: false, interactPressed: false, throwPressed: false });

// ---------- path cost grid: warden danger, sight cones, lamp light, shade ----------
function buildCostGrid(S) {
  const g = S.grid, cols = g.cols, rows = g.rows;
  const out = new Float32Array(cols * rows);
  const shade = S.weather.shadeEllipse;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const px = x * CELL + 8, py = y * CELL + 8;
      let m = 1;
      for (const w of S.wardens) {
        const dx = px - w.x, dy = py - w.y;
        const d = Math.hypot(dx, dy);
        if (w.state === 'SEEN') {
          if (d < 44) m += 80; else if (d < 96) m += 30; else if (d < 160) m += 8;
        } else if (w.state === 'WARY' || w.state === 'SEARCHING') {
          if (d < 36) m += 45; else if (d < 76) m += 9; else if (d < 130) m += 2;
        } else {
          if (d < 30) m += 34; else if (d < 64) m += 7; else if (d < 120) m += 1.3;
        }
        if (w.state !== 'SEEN' && d < 200) {
          const a = Math.atan2(dy, dx);
          if (Math.abs(angleDiff(a, w.angle)) < 0.6 && hasLOS(g, w.x, w.y, px, py)) m += 16;
        }
      }
      if (shade && inShadeEllipse(shade, px, py)) m *= 0.8;
      for (const l of S.lamps) {
        if (l.lit && Math.hypot(l.x - px, l.y - py) <= TUNE.lampRadius) { m += 0.8; break; }
      }
      out[y * cols + x] = m;
    }
  }
  return out;
}

function pickFleeCell(S) {
  const g = S.grid, p = S.player;
  let best = null, bs = -Infinity;
  for (let y = 1; y < g.rows - 1; y++) for (let x = 1; x < g.cols - 1; x++) {
    if (isSolidCell(g, x, y) || !wideCanMove(g, x, y)) continue;
    const px = x * CELL + 8, py = y * CELL + 8;
    let md = Infinity;
    for (const w of S.wardens) md = Math.min(md, Math.hypot(w.x - px, w.y - py));
    const sc = md - 0.12 * Math.hypot(p.x - px, p.y - py);
    if (sc > bs) { bs = sc; best = { x, y }; }
  }
  return best;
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

// Plays one level with a policy ('carry' or 'bank'). Returns measured stats.
export function runRound(roundId, variant = 0, policy = 'carry', opts = {}) {
  const S = buildLevel(roundId, variant);
  const maxT = opts.maxT || 210;
  const p = S.player;
  let path = [], pathT = 0, goalKey = '', goal = null;
  let lastX = p.x, lastY = p.y, stuckT = 0, ignoreDangerT = 0;
  let bankDone = false, prevBells = 0, bellInfo = null, prevCaught = 0;
  let lastInteractT = -1, lastSelectT = -1;
  let fleeT = 0, fleeCooldown = 0, fleeTarget = null, prevFleeing = false, flees = 0;

  const finishStats = () => ({
    roundId, variant, policy, finished: !!S.finished, time: S.time, score: S.finished ? S.finished.score : S.banked + p.carrying * TUNE.carryValue,
    banked: S.banked, bankedCount: S.bankedCount, carried: p.carrying, caught: S.caughtCount, seen: S.seenCount,
    medals: S.finished ? S.finished.medals : null, medalCount: S.finished ? S.finished.medalCount : 0,
    flags: { ...S.flags }, bellInfo, alarm: S.alarm, flees,
  });

  while (!S.finished && S.time < maxT) {
    const input = mkInput();
    const now = S.time;

    // ---- goal selection ----
    goal = chooseGoal(S, policy, bankDone);
    const gk = goal.type === 'gate' ? 'gate' : `desk${goal.desk.id}:${goal.act}:${goal.desk.hasLedger}:${goal.desk.locked}`;
    if (gk !== goalKey) { goalKey = gk; path = []; pathT = 0; }

    // ---- nearest warden for sneak/run ----
    let near = Infinity, alert = Infinity, seenNear = Infinity, danger = false, waryNear = false;
    for (const w of S.wardens) {
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d < near) near = d;
      if (w.state === 'WARY' || w.state === 'SEARCHING') { if (d < alert) alert = d; if (d < 52) danger = true; if (d < 140) waryNear = true; }
      if (w.state === 'SEEN') { if (d < alert) alert = d; if (d < seenNear) seenNear = d; if (d < 125) danger = true; }
      if (w.state === 'ON_ROUNDS' && d < 34) danger = true;
    }
    input.sneak = !waryNear && near < 150 && seenNear > 90;

    // ---- flee when a warden gets too close (unless the open gate is a short sprint away) ----
    const gateClose = goal.type === 'gate' && S.gateOpen && dist(p.x, p.y, S.gate.x, S.gate.y) < 170;
    if (fleeT <= 0 && fleeCooldown <= 0 && danger && !gateClose) { fleeTarget = pickFleeCell(S); fleeT = 1.3; fleeCooldown = 2.6; flees++; }
    if (fleeT > 0) fleeT -= DT;
    if (fleeCooldown > 0) fleeCooldown -= DT;
    const fleeing = fleeT > 0 && !!fleeTarget;
    if (fleeing !== prevFleeing) { prevFleeing = fleeing; path = []; pathT = 0; }

    // ---- at desk? ----
    let atDesk = null;
    if (!fleeing && goal.type === 'desk') {
      const d = goal.desk;
      if (dist(p.x, p.y, d.x, d.y) <= TUNE.deskRange - 4) atDesk = d;
    }

    if (atDesk) {
      const d = atDesk;
      if (d.locked) {
        if (S.tools.active !== 'pick' && S.tools.pick > 0) {
          if (now - lastSelectT > 0.2) { input.selectTool = 'pick'; lastSelectT = now; }
        }
        if (S.tools.active === 'pick' && S.tools.pick > 0) input.interact = true;
      } else if (d.hasLedger) {
        if (now - lastInteractT > 0.25) { input.interactPressed = true; lastInteractT = now; }
      } else if (p.carrying > 0) {
        if (now - lastInteractT > 0.25) { input.interactPressed = true; lastInteractT = now; }
      }
    } else {
      // ---- move toward goal ----
      const target = fleeing ? fleeTarget : goal.type === 'gate' ? { x: S.gate.cx, y: S.gate.cy } : { x: goal.desk.cx, y: goal.desk.cy };
      const stopDist = fleeing ? 6 : goal.type === 'gate' ? TUNE.gateRadius - 2 : TUNE.deskRange - 5;
      if (dist(p.x, p.y, target.x * CELL + 8, target.y * CELL + 8) > stopDist) {
        if (now - pathT > 0.22 || !path.length) {
          pathT = now;
          const sc = pxToCell(p.x, p.y);
          let cost = null;
          if (ignoreDangerT <= 0) {
            const cg = buildCostGrid(S);
            cost = (x, y) => cg[y * S.grid.cols + x];
          }
          let pth = findPath(S.grid, sc.x, sc.y, target.x, target.y, cost, wideCanMove);
          if (!pth) pth = findPath(S.grid, sc.x, sc.y, target.x, target.y, cost, null);
          path = pth ? pth.slice(1) : [];
        }
        if (path.length) {
          let c = path[0];
          let cpx = cc(c);
          while (path.length > 1 && Math.hypot(p.x - cpx.x, p.y - cpx.y) < 6) { path.shift(); c = path[0]; cpx = cc(c); }
          const dx = cpx.x - p.x, dy = cpx.y - p.y;
          const dl = Math.hypot(dx, dy);
          if (dl > 0.5) { input.mx = dx / dl; input.my = dy / dl; }
        } else {
          const gx = target.x * CELL + 8, gy = target.y * CELL + 8;
          const dx = gx - p.x, dy = gy - p.y, dl = Math.hypot(dx, dy);
          if (dl > 0.5) { input.mx = dx / dl; input.my = dy / dl; }
        }
      }
    }

    // ---- stuck detection ----
    if (ignoreDangerT > 0) ignoreDangerT -= DT;
    if (input.mx || input.my) {
      if (Math.hypot(p.x - lastX, p.y - lastY) < 0.4) {
        stuckT += DT;
        if (stuckT > 0.6) { stuckT = 0; path = []; pathT = 0; ignoreDangerT = 1.5; }
      } else { stuckT = 0; lastX = p.x; lastY = p.y; }
    } else { lastX = p.x; lastY = p.y; stuckT = 0; }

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
      prevBells = S.flags.deskBells;
    }
    if (S.caughtCount > prevCaught) {
      if (opts.debug) console.log(`  [catch t=${S.time.toFixed(1)}] at (${bx.toFixed(0)},${by.toFixed(0)}) goal=${goalKey} fleeing=${fleeing}`);
      prevCaught = S.caughtCount; path = []; pathT = 0; goalKey = '';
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
  if (!spot) { check('cork decoy lures warden (WARY)', false, 'no throw spot'); return; }
  teleport(S, spot.from.x, spot.from.y);
  S.player.grace = 0.05;
  step(S, { throwPressed: true, aimX: spot.target.px, aimY: spot.target.py }, DT);
  runSteps(S, 60);
  const landed = S.flags.corkTosses === 1 && S.flags.everClatter === true && S.badges.clatter > 0;
  const lured = w.state === 'WARY' && w.investigate && Math.hypot(w.investigate.x - spot.target.px, w.investigate.y - spot.target.py) < 24;
  check('cork decoy clatters', landed, `tosses=${S.flags.corkTosses} clatter=${S.badges.clatter.toFixed(1)}`);
  check('cork decoy lures warden (WARY)', lured, `state=${w.state} susp=${w.susp.toFixed(0)}`);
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
  const px = eye.x + Math.cos(eye.base) * 40, py = eye.y + Math.sin(eye.base) * 40;
  teleport(S, px, py);
  let fired = false, firedAt = 0;
  for (let i = 0; i < 60 * 6 && !fired; i++) {
    step(S, {}, DT);
    if (S.flags.everEye) { fired = true; firedAt = S.time; }
  }
  const wary = S.wardens.filter((w) => w.susp >= 30 || w.state === 'WARY').length;
  check('brass eye fires (alarm +9, wardens alerted)', fired && S.alarm >= TUNE.eyeAlarm - 0.5 && wary === S.wardens.length,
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
  check('tide bell rings at 0:30 and stirs wardens to last-seen room', ringT > 29.9 && ringT < 30.3 && allWary && w0 && others,
    `t=${ringT.toFixed(2)} states=${snap ? snap.map((s) => s.state).join(',') : 'none'}`);
}

function testForecast() {
  const S = buildLevel(1, 0);
  const f0 = forecastRows(weatherAt(S, 0));
  const f19 = forecastRows(weatherAt(S, 19));
  const ok0 = f0[0].label === 'RAIN' && f0[0].text === 'in 0:18' && f0[1].label === 'SHADE' && f0[1].text === 'in 0:09' && f0[2].label === 'TIDE BELL' && f0[2].text === 'in 0:30';
  const ok19 = f19[0].active && f19[0].text === 'NOW 0:04';
  check('forecast rows at t=0 (rain 0:18, shade 0:09, bell 0:30)', ok0, f0.map((r) => `${r.label} ${r.text}`).join(' | '));
  check('forecast shows active rain at t=19', ok19, f19.map((r) => `${r.label} ${r.text}`).join(' | '));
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
  check('cloud shade hides player (inShade + hidden)', S.player.inShade && S.player.hidden, `ellipse=(${e.x.toFixed(0)},${e.y.toFixed(0)}) inShade=${S.player.inShade} hidden=${S.player.hidden}`);
}

function testGangplank() {
  const S = buildLevel(4, 0);
  S.player.grace = 999;
  runSteps(S, Math.ceil(4.05 / DT));
  const pl = S.plank;
  const atEnd = pl.step === pl.steps && Math.abs(pl.cx - 160) < 1 && Math.abs(pl.cy - 488) < 1;
  teleport(S, pl.cx, pl.cy);
  step(S, {}, DT);
  const lee = inPlankLee(pl, S.player.x, S.player.y) && S.player.inLee && S.player.hidden;
  // Hold test: stand on the far cell so the cart cannot slide into it.
  const S2 = buildLevel(4, 0);
  S2.player.grace = 999;
  teleport(S2, 9 * CELL + 8, 30 * CELL + 8);
  runSteps(S2, Math.ceil(4.2 / DT));
  check('gangplank eases to far end of track', atEnd, `step=${pl.step}/${pl.steps} at (${pl.cx.toFixed(0)},${pl.cy.toFixed(0)})`);
  check('gangplank lee hides player', lee, `inLee=${S.player.inLee} hidden=${S.player.hidden}`);
  check('gangplank holds when player blocks target cell', S2.plank.held === true && S2.plank.step < S2.plank.steps, `held=${S2.plank.held} step=${S2.plank.step}/${S2.plank.steps}`);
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
  check('lamp-lighter warden relights pinched lamp', tRel > 0 && lamp.lit && nearLamp, `t=${tRel.toFixed(2)} relights=${S.flags.lampRelights} wrenDist=${wren ? dist(wren.x, wren.y, lamp.x, lamp.y).toFixed(0) : '-'}`);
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
  check('priced tools: buy lint $150, refuse when short, cork free from stock', failBuy && okBuy && freeCork, `banked=${S.banked} lint=${S.tools.lint} active=${S.tools.active}`);
}

// ---------- main ----------
const started = Date.now();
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

console.log('\n--- bot campaign (12 rounds, chart 0) ---');
const rows = [];
let allDone = true;
for (const m of ROUNDS_META) {
  const r = runRound(m.id, 0, 'carry', { maxT: 210 });
  rows.push(r);
  if (!r.finished) allDone = false;
  console.log(`R${String(m.id).padStart(2)} ${m.mode.padEnd(7)} ${m.name.padEnd(22)} ${r.finished ? 'WON ' : 'FAIL'} t=${r.time.toFixed(1).padStart(5)}s score=$${String(r.score).padStart(3)} banked=$${r.banked} caught=${r.caught} seen=${r.seen} medals=${r.medalCount} corks=${r.flags.corkTosses || 0} bells=${r.flags.bellRings || 0}`);
}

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
  check(`bot completes round ${m.id} (${m.mode})`, r && r.finished, r ? `t=${r.time.toFixed(1)}s score=$${r.score}` : 'missing');
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed in ${((Date.now() - started) / 1000).toFixed(1)}s`);
if (failed.length || !allDone) {
  console.log('BOT FAILED');
  for (const f of failed) console.log('  - ' + f.name + (f.detail ? ` (${f.detail})` : ''));
  process.exit(1);
}
console.log('BOT OK');
