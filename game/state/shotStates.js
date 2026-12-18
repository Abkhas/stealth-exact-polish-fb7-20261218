// Deterministic frozen game states for the four screenshots (?shot=1..4).
import { buildLevel } from '../systems/level.js';
import { weatherAt } from '../systems/weather.js';
import { computeStatus } from '../systems/status.js';
import { updatePlank } from '../world/gangplank.js';
import { emptyCampaign, recordResult } from './campaign.js';

function placePlayer(S, x, y, angle) {
  const p = S.player;
  p.x = x; p.y = y;
  p.cx = Math.floor(x / 16); p.cy = Math.floor(y / 16);
  p.angle = angle;
  p.aimX = x + Math.cos(angle) * 60;
  p.aimY = y + Math.sin(angle) * 60;
  p.moving = false;
  p.sneak = false;
  return p;
}

// Put a warden on a route cell centre, facing the next route cell along its patrol direction.
function snapWarden(w, cx, cy) {
  w.cx = cx; w.cy = cy;
  w.x = cx * 16 + 8; w.y = cy * 16 + 8;
  let bi = 0, bd = 1e9;
  w.route.forEach((c, i) => {
    const d = Math.hypot(c.x - cx, c.y - cy);
    if (d < bd) { bd = d; bi = i; }
  });
  w.routeIdx = bi;
  const n = w.route.length;
  const nx = w.route[(bi + w.routeDir + n) % n];
  w.angle = Math.atan2(nx.y - cy, nx.x - cx);
  return w;
}

function freeze(S) {
  S.prompt = null;
  S.toasts = [];
  for (const w of S.wardens) { w.speech = null; w.speechT = 0; }
  S.statusOverride = null;
  S.status = computeStatus(S);
  return S;
}

// Shot 1 — Round 6 cover: BANK $180 vs CARRY $360, cloud shade, BRAM cooling, tide gate open.
function shotOne() {
  const S = buildLevel(6, 0);
  S.variant.shadeLane = 2;
  S.variant.shadePhase = 21.4;
  S.time = 12.0;
  S.weather = weatherAt(S, S.time);
  S.alarm = 22;
  S.banked = 180;
  S.bankedCount = 1;
  S.desks[0].hasLedger = true;
  S.desks[1].hasLedger = false;
  S.desks[1].locked = false;
  S.desks[2].hasLedger = false;
  const p = placePlayer(S, 344, 234, -Math.PI / 2);
  p.carrying = 1;
  p.carriedFrom = [2];
  p.inShade = true;
  p.inLee = false;
  p.lit = false;
  p.hidden = true;
  Object.assign(S.flags, {
    everCarry: true, everBank: true, everLamp: true, everClatter: true,
    lampSnuffs: 1, deskBells: 1, footfalls: 14, corkTosses: 1, throws: 1,
  });
  S.lastHeardRoom = 7;

  const [bram, quinn, rusk, sorrel, torvin] = S.wardens;
  Object.assign(bram, {
    x: 376, y: 232, cx: 23, cy: 14,
    state: 'WARY', susp: 76, maxSusp: 76, scanT: 3.6, scanDir: -1, investigate: null,
    angle: Math.atan2(2, -32),
  });
  Object.assign(quinn, { state: 'ON_ROUNDS', susp: 14, maxSusp: 0 });
  snapWarden(quinn, 7, 4);
  Object.assign(rusk, { state: 'ON_ROUNDS', susp: 9, maxSusp: 0 });
  snapWarden(rusk, 26, 4);
  Object.assign(sorrel, { state: 'ON_ROUNDS', susp: 6, maxSusp: 0 });
  snapWarden(sorrel, 44, 6);
  Object.assign(torvin, { state: 'ON_ROUNDS', susp: 11, maxSusp: 0 });
  snapWarden(torvin, 44, 24);

  S.badges.nearMiss = 2.4;
  S.badges.hush = 2.2;
  S.tools = { cork: 2, lint: 1, pick: 1, active: 'cork' };
  S.gateOpen = true;
  S.showRouteArrow = true;
  return freeze(S);
}

// Shot 2 — Round 8: DORAN SEEN and chasing, YARROW WARY near miss, ZEPH searching, HESK on rounds.
function shotTwo() {
  const S = buildLevel(8, 0);
  S.time = 50.5;
  S.weather = weatherAt(S, S.time);
  S.alarm = 34;
  S.banked = 180;
  S.bankedCount = 1;
  S.desks[0].hasLedger = false;
  S.desks[1].hasLedger = true;
  S.desks[1].locked = true;
  S.desks[2].hasLedger = false;
  const p = placePlayer(S, 408, 136, Math.PI / 2);
  p.carrying = 1;
  p.carriedFrom = [0];
  p.inShade = false;
  p.inLee = false;
  p.lit = false;
  p.hidden = false;
  Object.assign(S.flags, {
    everSeen: true, seenCount: 1, everCarry: true, everBank: true,
    footfalls: 31, deskBells: 1,
  });
  S.lastHeardRoom = 1;

  const [doran, hesk, yarrow, zeph, alder] = S.wardens;
  Object.assign(doran, {
    x: 536, y: 72, cx: 33, cy: 4,
    state: 'SEEN', susp: 100, maxSusp: 100, chaseT: 3.2, lostT: 0, alertSeen: true,
    lastSeen: { x: 408, y: 136 }, lastSeenRoom: 1, investigate: null,
    angle: Math.atan2(64, -128),
  });
  Object.assign(hesk, { state: 'ON_ROUNDS', susp: 12, maxSusp: 12 });
  snapWarden(hesk, 7, 4);
  hesk.angle = 0;
  Object.assign(yarrow, {
    x: 440, y: 216, cx: 27, cy: 13,
    state: 'WARY', susp: 64, maxSusp: 64, scanT: 9.0, scanDir: 1, angle: 0.6, investigate: null,
  });
  Object.assign(zeph, {
    x: 696, y: 392, cx: 43, cy: 24,
    state: 'SEARCHING', susp: 40, maxSusp: 60, scanT: 3.0, scanDir: -1, angle: 0.5,
    investigate: null, lastSeen: { x: 696, y: 392 },
  });
  Object.assign(alder, { state: 'ON_ROUNDS', susp: 0, maxSusp: 0 });
  snapWarden(alder, 40, 29);
  alder.angle = 3.14;

  S.nearMiss = { name: 'YARROW', peak: 64, t: S.time - 0.6 };
  S.badges.seen = 2.0;
  S.badges.nearMiss = 1.2;
  S.tools = { cork: 1, lint: 0, pick: 0, active: 'cork' };
  S.gateOpen = false;
  return freeze(S);
}

// Shot 3 — Round 7: gangplank lee, cork clatter ring, JORY cooling, no rain/shade/bell.
function shotThree() {
  const S = buildLevel(7, 0);
  S.variant.rainPhase = 13.6;
  S.variant.shadePhase = 13.6;
  S.variant.bellPhase = 27.6;
  S.time = 58.4;
  S.weather = weatherAt(S, S.time);
  S.plank.phase = 5.6;
  updatePlank(S);
  S.alarm = 8;
  S.banked = 0;
  S.bankedCount = 0;
  S.desks[0].hasLedger = true;
  S.desks[1].hasLedger = true;
  S.desks[2].hasLedger = true;
  S.desks[2].locked = true;
  const p = placePlayer(S, 96, 484, 0);
  p.carrying = 0;
  p.carriedFrom = [];
  p.inShade = false;
  p.inLee = true;
  p.lit = false;
  p.hidden = true;
  Object.assign(S.flags, { everHush: true, everClatter: true, corkTosses: 1, throws: 1, footfalls: 22 });
  S.lastHeardRoom = 4;

  const [jory, ulla, verity, wren] = S.wardens;
  Object.assign(jory, {
    x: 184, y: 456, cx: 11, cy: 28,
    state: 'WARY', susp: 58, maxSusp: 58, scanT: 2.4, scanDir: -1, investigate: null,
    angle: Math.atan2(28, -88),
  });
  Object.assign(ulla, { state: 'ON_ROUNDS', susp: 0, maxSusp: 0 });
  snapWarden(ulla, 24, 4);
  Object.assign(verity, { state: 'ON_ROUNDS', susp: 0, maxSusp: 0 });
  snapWarden(verity, 25, 14);
  Object.assign(wren, { state: 'ON_ROUNDS', susp: 0, maxSusp: 0 });
  snapWarden(wren, 44, 20);

  S.rings.push({ x: 200, y: 440, r0: 5, r1: 150, t: 0.2, dur: 0.72, color: 'amber' });
  S.corkMarks = [{ x: 200, y: 440, t: 1.4 }];
  S.badges.hush = 2.2;
  S.badges.clatter = 2.4;
  S.tools = { cork: 1, lint: 0, pick: 1, active: 'cork' };
  S.gateOpen = false;
  return freeze(S);
}

export function buildShotState(n) {
  if (n === 1) return shotOne();
  if (n === 2) return shotTwo();
  if (n === 3) return shotThree();
  return null;
}

// A believable mid-campaign save for the title screenshot.
export function demoCampaign() {
  const camp = emptyCampaign();
  const rows = [
    [1, 0, { hush: true, swift: true, clean: true }, 540, 58.2],
    [1, 1, { hush: true, swift: true, clean: true }, 540, 61.7],
    [1, 2, { hush: true, swift: false, clean: true }, 540, 74.1],
    [2, 0, { hush: true, swift: true, clean: true }, 540, 71.3],
    [2, 1, { hush: false, swift: true, clean: true }, 540, 80.9],
    [3, 0, { hush: true, swift: true, clean: true }, 720, 96.4],
    [3, 1, { hush: true, swift: false, clean: true }, 720, 118.2],
    [4, 0, { hush: true, swift: true, clean: true }, 540, 84.6],
    [4, 1, { hush: true, swift: true, clean: false }, 540, 90.0],
    [5, 0, { hush: true, swift: true, clean: true }, 540, 92.8],
    [5, 1, { hush: false, swift: true, clean: true }, 540, 97.5],
    [6, 0, { hush: true, swift: true, clean: true }, 720, 104.3],
  ];
  for (const [r, v, medals, score, time] of rows) {
    recordResult(camp, r, v, { medals, score, time });
  }
  camp.lastRound = 6;
  return camp;
}
