// Builds one complete, deterministic level state from a round id and a night-chart variant index.
import { ROUND_BY_ID } from '../data/rounds.js';
import { TUNE } from '../data/tuning.js';
import { buildFloorplan } from '../world/floorplan.js';
import { nameRooms } from '../world/rooms.js';
import { resolveToken } from '../world/tokens.js';
import { cellCenter, roomIndexAt, inGrid, idx } from '../world/grid.js';
import { routeForRoom } from '../world/patrol.js';
import { dressLevel } from '../world/dress.js';
import { makeGangway } from '../world/gangway.js';
import { chartParams } from '../levels/variants.js';
import { ROUND_CONFIGS } from '../levels/index.js';
import { makePlayer } from '../actors/player.js';
import { makeWarden } from '../actors/warden.js';
import { makeWatchLens } from '../actors/watchLens.js';
import { weatherAt } from './weather.js';
import { mulberry32 } from '../src/rng.js';

export function buildLevel(roundId, variantIdx = 0) {
  const meta = ROUND_BY_ID[roundId];
  const cfg = ROUND_CONFIGS[roundId];
  if (!meta || !cfg) throw new Error(`unknown round ${roundId}`);
  const variant = chartParams(roundId, variantIdx);
  const fp = buildFloorplan(cfg.layout, { center: !!cfg.center, side: cfg.side || null });
  const grid = fp.grid, rooms = fp.rooms, m = fp.meta;
  nameRooms(rooms, cfg.names);
  const n = grid.cols * grid.rows;
  const S = {
    roundId, variantIdx, meta, variant, cfg, layoutKey: cfg.layout, grid, rooms, meta2: m,
    cover: [], rugs: [], resv: new Uint8Array(n), occ: new Uint8Array(n),
    important: [], start: null, gate: null, desks: [], lamps: [], eye: null, plank: null,
    wardens: [], player: null,
    tools: { cork: TUNE.startTools.cork, lint: TUNE.startTools.lint, pick: TUNE.startTools.pick, active: 'cork' },
    projectiles: [], rings: [], toasts: [],
    badges: { nearMiss: 0, hush: 0, clatter: 0, seen: 0 },
    flags: {
      everSeen: false, everCaught: false, everClatter: false, everNearMiss: false, everHush: false,
      everBank: false, everCarry: false, everLamp: false, everEye: false,
      bellRings: 0, deskBells: 0, lampRelights: 0, footfalls: 0, lampSnuffs: 0, corkTosses: 0,
      locksPicked: 0, bought: 0, throws: 0,
    },
    time: 0, alarm: 0, banked: 0, bankedCount: 0, speechSeq: 0, seenCount: 0, caughtCount: 0,
    status: null, statusOverride: null, bellFlash: 0, gateFlash: 0, flash: null, eyeFlash: 0,
    gateOpen: false, finished: null, weather: null, prevBellActive: false, prompt: null, pickHold: 0,
    lastHeardRoom: -1,
  };

  S.start = resolveToken(S, cfg.start || 'A4,14');
  const gc = cellCenter(44, 31);
  S.gate = {
    x: gc.x, y: gc.y, cx: 44, cy: 31,
    cells: [{ x: 44, y: 31 }, { x: 45, y: 31 }], px: 704, py: 496, radius: TUNE.gateRadius,
    tower: { x: 700, y: 396, w: 72, h: 132 },
  };

  (cfg.desks || []).forEach((d, i) => {
    const t = resolveToken(S, d.token);
    S.desks.push({
      id: i, x: t.x, y: t.y, cx: t.cx, cy: t.cy, roomId: roomIndexAt(grid, t.cx, t.cy),
      locked: !!d.locked, prize: !!d.prize, hasLedger: true, name: d.name || 'Charter desk',
    });
  });
  (cfg.lamps || []).forEach((l, i) => {
    const t = resolveToken(S, l.token);
    S.lamps.push({
      id: i, x: t.x, y: t.y, cx: t.cx, cy: t.cy, roomId: roomIndexAt(grid, t.cx, t.cy),
      lit: true, snuffT: 0, flick: 0, name: l.name || 'Signal lamp',
    });
  });
  if (cfg.eye) {
    const t = resolveToken(S, cfg.eye.token);
    S.eye = makeWatchLens({ x: t.x, y: t.y, cx: t.cx, cy: t.cy, base: cfg.eye.base || 0, roomId: roomIndexAt(grid, t.cx, t.cy) }, variant.eyePhase);
  }
  if (cfg.plank) {
    const t = resolveToken(S, cfg.plank.token);
    S.plank = makeGangway(S, t, cfg.plank.dx, cfg.plank.dy, variant.plankPhase);
  }

  const routes = (cfg.wardens || []).map((wd) => ({ def: wd, cells: routeForRoom(S, wd.route) }));

  // ---- reserved cells: nothing is dressed here ----
  const mark3 = (cx, cy) => {
    for (let y = cy - 1; y <= cy + 1; y++) {
      for (let x = cx - 1; x <= cx + 1; x++) if (inGrid(grid, x, y)) S.resv[idx(grid, x, y)] = 1;
    }
  };
  mark3(S.start.cx, S.start.cy);
  mark3(S.gate.cx, S.gate.cy);
  for (const c of S.gate.cells) mark3(c.x, c.y);
  // Reserve the whole 72x132 night-gate tower footprint so no cover or patrol walks under it.
  for (let y = 24; y <= 31; y++) {
    for (let x = 43; x <= 46; x++) S.resv[idx(grid, x, y)] = 1;
  }
  for (const d of S.desks) mark3(d.cx, d.cy);
  for (const l of S.lamps) mark3(l.cx, l.cy);
  if (S.eye) mark3(S.eye.cx, S.eye.cy);
  for (const c of grid.doorCells) mark3(c.x, c.y);
  for (let y = 2; y <= 30; y++) {
    for (const x of [m.c1a, m.c1b, m.c2a, m.c2b]) S.resv[idx(grid, x, y)] = 1;
  }
  for (const r of routes) for (const c of r.cells) S.resv[idx(grid, c.x, c.y)] = 1;
  if (S.plank) {
    mark3(S.plank.baseCells[0].x, S.plank.baseCells[0].y);
    for (let s = 0; s <= S.plank.steps; s++) {
      for (const c of S.plank.baseCells) {
        const x = c.x + Math.sign(S.plank.dx) * s, y = c.y + Math.sign(S.plank.dy) * s;
        if (inGrid(grid, x, y)) S.resv[idx(grid, x, y)] = 1;
      }
    }
  }

  // ---- important cells: everything the player and wardens must be able to reach ----
  S.important.push({ x: S.start.cx, y: S.start.cy }, { x: S.gate.cx, y: S.gate.cy });
  for (const c of S.gate.cells) S.important.push({ x: c.x, y: c.y });
  for (const d of S.desks) S.important.push({ x: d.cx, y: d.cy });
  for (const l of S.lamps) S.important.push({ x: l.cx, y: l.cy });
  if (S.eye) S.important.push({ x: S.eye.cx, y: S.eye.cy });
  for (const c of grid.doorCells) S.important.push({ x: c.x, y: c.y });
  for (const r of routes) for (const c of r.cells) S.important.push({ x: c.x, y: c.y });
  if (S.plank) {
    for (let s = 1; s <= S.plank.steps; s++) {
      for (const c of S.plank.baseCells) {
        const x = c.x + Math.sign(S.plank.dx) * s, y = c.y + Math.sign(S.plank.dy) * s;
        // Cells under the parked gangway are solid at t=0; skip them as reach targets.
        if (inGrid(grid, x, y) && grid.extra[idx(grid, x, y)] < 0) S.important.push({ x, y });
      }
    }
  }

  dressLevel(S, mulberry32(variant.dressSeed));

  S.wardens = routes.map((r, i) => makeWarden(S, r.def, i));
  S.player = makePlayer(S);
  S.weather = weatherAt(S, 0);
  return S;
}
