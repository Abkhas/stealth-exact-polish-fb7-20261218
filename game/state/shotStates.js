// Deterministic frozen game states for the four screenshots (?shot=1..4).
import { buildLevel } from '../systems/level.js';
import { weatherAt } from '../systems/weather.js';
import { computeStatus } from '../systems/status.js';
import { updateGangway } from '../world/gangway.js';
import { getForecast } from '../systems/forecast.js';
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
  S.flash = null;
  for (const w of S.wardens) { w.speech = null; w.speechT = 0; }
  S.statusOverride = null;
  S.status = computeStatus(S);
  return S;
}

// Shot 1 — Round 6 cover: BANK $180 vs CARRY $360, fog bank, ROSLIN cooling, night gate open.
function shotOne() {
  const S = buildLevel(6, 0);
  S.variant.shadeLane = 2;
  S.variant.shadePhase = 0;
  S.time = 12.0;
  S.weather = weatherAt(S, S.time);
  S.alarm = 22;
  S.banked = 180;
  S.bankedCount = 1;
  S.desks[0].hasLedger = true;
  S.desks[1].hasLedger = false;
  S.desks[1].locked = false;
  S.desks[2].hasLedger = false;
  const p = placePlayer(S, 352, 224, -Math.PI / 2);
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

  const [roslin, sten, thistle] = S.wardens;
  Object.assign(roslin, {
    x: 376, y: 232, cx: 23, cy: 14,
    state: 'WARY', susp: 76, maxSusp: 76, scanT: 3.6, scanDir: -1, investigate: null,
    angle: Math.atan2(2, -32),
  });
  Object.assign(sten, { state: 'ON_ROUNDS', susp: 14, maxSusp: 0 });
  snapWarden(sten, 7, 4);
  Object.assign(thistle, { state: 'ON_ROUNDS', susp: 9, maxSusp: 0 });
  snapWarden(thistle, 28, 7);

  S.badges.nearMiss = 2.4;
  S.badges.hush = 2.2;
  S.tools = { cork: 2, lint: 1, pick: 1, active: 'cork' };
  S.gateOpen = true;
  S.showRouteArrow = true;
  return freeze(S);
}

// Shot 2 — Round 8: XANTHO SEEN and chasing, YSEULT WARY near miss, ZORAN SEARCHING; forecast plate.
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

  const [xantho, yseult, zoran] = S.wardens;
  Object.assign(xantho, {
    x: 600, y: 72, cx: 37, cy: 4,
    state: 'SEEN', susp: 100, maxSusp: 100, chaseT: 3.2, lostT: 0, alertSeen: true,
    lastSeen: { x: 408, y: 136 }, lastSeenRoom: 1, investigate: null,
    angle: Math.atan2(64, -192),
  });
  Object.assign(yseult, {
    x: 520, y: 104, cx: 32, cy: 6,
    state: 'WARY', susp: 64, maxSusp: 64, scanT: 9.0, scanDir: 1, angle: Math.PI, investigate: null,
    lastSeen: { x: 408, y: 136 }, lastSeenRoom: 1,
  });
  Object.assign(zoran, {
    x: 664, y: 408, cx: 41, cy: 25,
    state: 'SEARCHING', susp: 40, maxSusp: 60, scanT: 3.0, scanDir: -1, angle: 0.5,
    investigate: null, lastSeen: { x: 664, y: 408 },
  });

  S.nearMiss = { name: 'YSEULT', peak: 64, t: S.time - 0.6, tip: 'break line of sight' };
  S.badges.seen = 2.0;
  S.badges.nearMiss = 1.2;
  S.tools = { cork: 1, lint: 0, pick: 0, active: 'cork' };
  S.gateOpen = false;

  // Build the guard-memory forecast plate from the real forecast for YSEULT.
  const f = getForecast(S, yseult);
  S.forecastPlate = {
    line1: `FORECAST · YSEULT · next: turns ${f.turnDir || 'west'} in ${(f.turnSecs ?? 0).toFixed(1)}s`,
    line2: `looks away ${(f.lookAwaySecs ?? 0).toFixed(1)}s · then seen ${f.seenPct ?? Math.round(yseult.susp)}%`,
    line3: `memory ${Math.round(yseult.susp)}% → ${f.endSusp != null ? Math.round(f.endSusp) : Math.round(yseult.susp)}% · break sight`,
  };
  return freeze(S);
}

// Shot 3 — Round 7: alarm stirred, catch recovery lost $360, chalk lure ring, gangway lee, WICKHAM sweeping.
function shotThree() {
  const S = buildLevel(7, 0);
  S.variant.rainPhase = 13.6;
  S.variant.shadePhase = 13.6;
  S.variant.bellPhase = 27.6;
  S.time = 58.4;
  S.weather = weatherAt(S, S.time);
  S.plank.phase = 5.6;
  updateGangway(S);
  S.alarm = 68;
  S.paletteState = 'alarm';
  S.caughtCount = 1;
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
  Object.assign(S.flags, { everHush: true, everClatter: true, everCaught: true, corkTosses: 1, throws: 1, footfalls: 22 });
  S.lastHeardRoom = 4;

  const [ulric, vesper, wickham] = S.wardens;
  Object.assign(ulric, {
    x: 200, y: 440, cx: 12, cy: 27,
    state: 'WARY', susp: 58, maxSusp: 58, scanT: 2.4, scanDir: -1, investigate: null,
    angle: Math.atan2(28, -88),
  });
  Object.assign(vesper, { state: 'ON_ROUNDS', susp: 22, maxSusp: 0 });
  snapWarden(vesper, 25, 14);
  Object.assign(wickham, {
    x: 184, y: 456, cx: 11, cy: 28,
    state: 'SEARCHING', susp: 46, maxSusp: 58, scanT: 2.8, scanDir: 1, investigate: null,
    lastSeen: { x: 200, y: 440 }, angle: Math.atan2(16, -16),
  });

  S.rings.push({ x: 200, y: 440, r0: 5, r1: 150, t: 0.2, dur: 0.72, color: 'amber' });
  S.corkMarks = [{ x: 200, y: 440, t: 1.4 }];
  S.badges.hush = 2.2;
  S.badges.clatter = 2.4;
  S.tools = { cork: 1, lint: 0, pick: 1, active: 'cork' };
  S.gateOpen = false;
  S.catchPlate = {
    line1: 'CAUGHT — lost $360 carried · 1 charter returned',
    line2: 'alarm 68% · WICKHAM heard the chalk and is sweeping',
  };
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
    [1, 3, { hush: true, swift: true, clean: true }, 540, 66.4],
    [1, 4, { hush: true, swift: true, clean: true }, 540, 63.9],
    [2, 0, { hush: true, swift: true, clean: true }, 540, 71.3],
    [2, 1, { hush: false, swift: true, clean: true }, 540, 80.9],
    [2, 2, { hush: true, swift: true, clean: true }, 540, 77.2],
    [2, 3, { hush: true, swift: false, clean: true }, 540, 92.5],
    [3, 0, { hush: true, swift: true, clean: true }, 720, 96.4],
    [3, 1, { hush: true, swift: false, clean: true }, 720, 118.2],
    [3, 2, { hush: true, swift: true, clean: true }, 720, 103.7],
    [4, 0, { hush: true, swift: true, clean: true }, 540, 84.6],
    [4, 1, { hush: true, swift: true, clean: true }, 540, 90.0],
    [5, 0, { hush: true, swift: true, clean: true }, 540, 92.8],
    [6, 0, { hush: true, swift: true, clean: true }, 720, 104.3],
  ];
  for (const [r, v, medals, score, time] of rows) {
    recordResult(camp, r, v, { medals, score, time });
  }
  camp.lastRound = 6;
  return camp;
}
