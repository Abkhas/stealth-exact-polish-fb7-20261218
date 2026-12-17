// Deterministic frozen game states for the four screenshots (?shot=1..4).
import { buildLevel } from '../systems/level.js';
import { weatherAt } from '../systems/weather.js';
import { handleInteractions } from '../systems/interactions.js';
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

function freeze(S, statusOverride) {
  S.statusOverride = { ...statusOverride, t: 999 };
  handleInteractions(S, {}, 0);
  S.status = computeStatus(S);
  return S;
}

// Shot 1 — Round 6 cover: BANK $180 vs CARRY $360 at the Stacks Desk, cloud shade, tide gate open.
function shotOne() {
  const S = buildLevel(6, 0);
  S.time = 12.0;
  S.weather = weatherAt(S, S.time);
  S.weather.shadeEllipse = { x: 392, y: 220, lane: 2, rx: 120, ry: 83 };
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
  const bram = S.wardens[0];
  Object.assign(bram, {
    state: 'WARY', susp: 45, maxSusp: 45, scanT: 2.8, scanDir: 1, investigate: null,
    angle: Math.PI * 0.82, speech: "Who's at the ledger desk?", speechT: 2.4,
  });
  S.badges.nearMiss = 2.4;
  S.badges.hush = 2.2;
  S.tools = { cork: 2, lint: 1, pick: 1, active: 'cork' };
  S.gateOpen = true;
  S.showRouteArrow = true;
  return freeze(S, {
    text: 'IN THE HUSH',
    sub: 'Cloud shade hides you. Bank $180 or carry $360.',
    kind: 'hush',
  });
}

// Shot 2 — Round 8: SEEN red cone, DORAN chasing, recovery WARY percentage, HESK wary.
function shotTwo() {
  const S = buildLevel(8, 0);
  S.time = 61.4;
  S.weather = weatherAt(S, S.time);
  S.weather.shadeEllipse = { x: 150, y: 392, lane: 4, rx: 92, ry: 68 };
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
  const doran = S.wardens[0];
  Object.assign(doran, {
    state: 'SEEN', susp: 100, maxSusp: 100, chaseT: 3.2, lostT: 0, alertSeen: true,
    angle: Math.atan2(32, 32), lastSeen: { x: 408, y: 136 }, lastSeenRoom: 1,
    speech: 'There you are!', speechT: 2.4, investigate: null,
  });
  const hesk = S.wardens[1];
  Object.assign(hesk, {
    state: 'WARY', susp: 34, maxSusp: 34, scanT: 2.8, scanDir: 1, angle: 0.25,
    investigate: null, speech: null, speechT: 0,
  });
  // Keep ALDER away from the gate landing so its chip does not sit on the gate label.
  const alder = S.wardens[4];
  Object.assign(alder, { x: 600, y: 440, cx: 37, cy: 27, angle: -Math.PI / 2 });
  S.badges.seen = 2.0;
  S.badges.nearMiss = 1.2;
  S.tools = { cork: 1, lint: 0, pick: 0, active: 'cork' };
  S.gateOpen = false;
  return freeze(S, {
    text: 'SEEN',
    sub: 'Break the line. Find dark or shade.',
    kind: 'seen',
  });
}

// Shot 3 — Round 7: gangplank lee cover, cork clatter ring and lured JORY, forecast countdowns.
function shotThree() {
  const S = buildLevel(7, 0);
  S.variant.rainPhase = 13.6;
  S.variant.shadePhase = 13.6;
  S.variant.bellPhase = 27.6;
  S.time = 58.4;
  S.weather = weatherAt(S, S.time);
  S.plank.phase = 0;
  updatePlank(S);
  S.alarm = 8;
  S.banked = 0;
  S.bankedCount = 0;
  S.desks[0].hasLedger = true;
  S.desks[1].hasLedger = true;
  S.desks[2].hasLedger = true;
  S.desks[2].locked = true;
  const p = placePlayer(S, 120, 468, Math.PI / 2);
  p.carrying = 0;
  p.carriedFrom = [];
  p.inShade = false;
  p.inLee = true;
  p.lit = false;
  p.hidden = true;
  Object.assign(S.flags, { everHush: true, everClatter: true, corkTosses: 1, throws: 1, footfalls: 22 });
  S.lastHeardRoom = 4;
  const jory = S.wardens[0];
  Object.assign(jory, {
    state: 'WARY', susp: 23, maxSusp: 23, scanT: 2.8, scanDir: -1,
    angle: Math.atan2(32, 16), investigate: { x: 200, y: 440 },
    speech: 'What was that?', speechT: 2.4,
  });
  S.rings.push({ x: 200, y: 440, r0: 5, r1: 150, t: 0.2, dur: 0.72, color: 'amber' });
  S.corkMarks = [{ x: 200, y: 440, t: 1.4 }];
  S.badges.hush = 2.2;
  S.badges.clatter = 2.4;
  S.tools = { cork: 1, lint: 0, pick: 1, active: 'cork' };
  S.gateOpen = false;
  return freeze(S, {
    text: 'IN THE HUSH',
    sub: "The gangplank's lee keeps you out of sight.",
    kind: 'hush',
  });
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
