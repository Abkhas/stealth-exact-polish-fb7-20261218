// Validates all 384 levels (12 rounds x 32 tide charts): wide-passage reachability of every
// important cell, patrol routes, room dressing, cover-kind coverage and the 48 warden names.
import { buildLevel } from '../game/systems/level.js';
import { wideReach } from '../game/world/connectivity.js';
import { isSolidCell, inGrid, idx } from '../game/world/grid.js';
import { COVER_KINDS } from '../game/data/coverKinds.js';
import { WARDEN_NAMES } from '../game/data/wardenNames.js';
import { ROUNDS_META, VARIANTS_PER_ROUND } from '../game/data/rounds.js';

const fails = [];
const fail = (msg) => { if (fails.length < 40) fails.push(msg); else if (fails.length === 40) fails.push('...'); };
const kindsUsed = new Set();
const namesUsed = [];
let minRoomCover = Infinity, minRoomCoverAt = '';
let totalWardens = 0, totalDesks = 0, totalLamps = 0, totalEyes = 0, totalPlanks = 0;
let levels = 0;

for (const meta of ROUNDS_META) {
  for (let v = 0; v < VARIANTS_PER_ROUND; v++) {
    let S;
    try { S = buildLevel(meta.id, v); } catch (e) { fail(`R${meta.id} v${v}: build threw ${e.message}`); continue; }
    levels++;
    const tag = `R${meta.id} v${v}`;
    const g = S.grid;

    // 1. Wide-passage reachability from the start to every important cell.
    const res = wideReach(g, S.start.cx, S.start.cy, S.important);
    if (!res.ok) fail(`${tag}: unreachable important cells: ${res.missed.slice(0, 4).map((c) => `${c.x},${c.y}`).join(' ')}`);

    // 2. Patrol routes: at least 4 cells, all floor, none solid, all reachable.
    for (const w of S.wardens) {
      if (w.route.length < 4) fail(`${tag}: ${w.name} route too short (${w.route.length})`);
      for (const c of w.route) {
        if (!inGrid(g, c.x, c.y) || isSolidCell(g, c.x, c.y)) fail(`${tag}: ${w.name} route cell ${c.x},${c.y} is solid`);
        if (!res.seen[c.x + c.y * g.cols]) fail(`${tag}: ${w.name} route cell ${c.x},${c.y} unreachable`);
      }
    }

    // 3. Key fixtures reachable and on floor.
    for (const d of S.desks) {
      if (isSolidCell(g, d.cx, d.cy) || !res.seen[d.cx + d.cy * g.cols]) fail(`${tag}: desk ${d.name} blocked`);
    }
    for (const l of S.lamps) {
      if (isSolidCell(g, l.cx, l.cy) || !res.seen[l.cx + l.cy * g.cols]) fail(`${tag}: lamp ${l.name} blocked`);
    }
    if (S.eye && (isSolidCell(g, S.eye.cx, S.eye.cy) || !res.seen[S.eye.cx + S.eye.cy * g.cols])) fail(`${tag}: eye blocked`);
    if (!res.seen[S.gate.cx + S.gate.cy * g.cols]) fail(`${tag}: gate cell unreachable`);

    // 4. Dressing: every present room except the hall has cover; hall has cover too.
    const perRoom = new Map();
    for (const c of S.cover) {
      kindsUsed.add(c.kind);
      perRoom.set(c.roomId, (perRoom.get(c.roomId) || 0) + 1);
      if (c.tall) {
        for (const cc of c.cells) {
          if (g.extra[idx(g, cc.x, cc.y)] < 0) fail(`${tag}: tall cover ${c.kind} at ${cc.x},${cc.y} not solid`);
          if (S.resv[idx(g, cc.x, cc.y)]) fail(`${tag}: tall cover ${c.kind} on reserved cell ${cc.x},${cc.y}`);
        }
      }
      if (c.roomId >= 0 && !S.rooms[c.roomId].present) fail(`${tag}: cover in absent room ${c.roomId}`);
    }
    for (const room of S.rooms) {
      if (!room.present) continue;
      const n = perRoom.get(room.id) || 0;
      if (n < minRoomCover) { minRoomCover = n; minRoomCoverAt = `${tag} ${room.name}`; }
      if (n < 4) fail(`${tag}: room ${room.name} has only ${n} cover`);
    }
    if (S.rugs.length < 6) fail(`${tag}: only ${S.rugs.length} rugs`);
    if (S.rugs.length) kindsUsed.add('rug');

    // 5. Wardens, names, counts.
    if (S.wardens.length !== meta.wardens) fail(`${tag}: ${S.wardens.length} wardens, expected ${meta.wardens}`);
    totalWardens += S.wardens.length;
    if (v === 0) for (const w of S.wardens) namesUsed.push(w.name);
    totalDesks += S.desks.length; totalLamps += S.lamps.length;
    if (S.eye) totalEyes++;
    if (S.plank) totalPlanks++;
  }
}

// 6. Global counts.
if (levels !== 384) fail(`expected 384 levels, built ${levels}`);
if (totalWardens !== 48 * VARIANTS_PER_ROUND) fail(`warden total ${totalWardens} != ${48 * VARIANTS_PER_ROUND}`);
if (namesUsed.length !== 48) fail(`round wardens ${namesUsed.length} != 48`);
const uniq = new Set(namesUsed);
if (uniq.size !== 48) fail(`unique warden names ${uniq.size} != 48`);
const missingNames = WARDEN_NAMES.filter((n) => !uniq.has(n));
if (missingNames.length) fail(`warden names unused: ${missingNames.join(', ')}`);
if (kindsUsed.size !== COVER_KINDS.length) {
  const missing = COVER_KINDS.filter((k) => !kindsUsed.has(k.id)).map((k) => k.id);
  fail(`cover kinds used ${kindsUsed.size}/${COVER_KINDS.length}; missing: ${missing.join(', ')}`);
}

console.log(`levels built: ${levels}`);
console.log(`wardens: ${totalWardens} (${namesUsed.length} unique names)`);
console.log(`cover kinds used: ${kindsUsed.size}/${COVER_KINDS.length}`);
console.log(`min cover in a room: ${minRoomCover} (${minRoomCoverAt})`);
console.log(`fixtures per round: desks ${totalDesks / 32}, lamps ${totalLamps / 32}, eyes ${totalEyes / 32}, planks ${totalPlanks / 32}`);
if (fails.length) {
  console.log(`VALIDATE FAILED: ${fails.length} failure(s)`);
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
console.log('VALIDATE OK');
