// Dresses every room with themed tall cover, low props, purple rugs and hall clutter.
// Tall cover is solid and blocks sight; every placement is checked for wide-passage connectivity.
import { T, idx, inGrid } from './grid.js';
import { COVER_BY_ID } from '../data/coverKinds.js';
import { shuffle, pick, rint } from '../src/rng.js';
import { wideReach } from './connectivity.js';

const THEMES = {
  customs: {
    tall: ['crate', 'crateStack', 'barrel', 'bollard', 'cargoNet', 'customsLocker', 'handcart', 'capstan', 'anchorBlock', 'mooringPost'],
    low: ['ropeCoil', 'bench', 'tideChartTable', 'floorChart'],
  },
  rope: {
    tall: ['cargoNet', 'sailBale', 'crate', 'barrel', 'capstan', 'mooringPost', 'dinghy', 'cableDrum'],
    low: ['ropeCoil', 'bench', 'floorChart', 'ropeCoil'],
  },
  chart: {
    tall: ['ledgerShelf', 'customsLocker', 'crate', 'handcart', 'cableDrum', 'bollard'],
    low: ['tideChartTable', 'floorChart', 'bench', 'ropeCoil'],
  },
  ledger: {
    tall: ['ledgerShelf', 'ledgerShelf', 'crateStack', 'customsLocker', 'crate', 'handcart'],
    low: ['bench', 'tideChartTable', 'floorChart'],
  },
  lamp: {
    tall: ['barrel', 'crate', 'customsLocker', 'cableDrum', 'crateStack', 'bollard'],
    low: ['ropeCoil', 'bench', 'floorChart'],
  },
  vault: {
    tall: ['crate', 'crateStack', 'barrel', 'customsLocker', 'anchorBlock', 'fishCrate', 'cableDrum', 'handcart'],
    low: ['ropeCoil', 'floorChart', 'bench'],
  },
  hall: {
    tall: ['crate', 'barrel', 'bollard', 'customsLocker', 'handcart', 'capstan', 'mooringPost', 'crateStack', 'fishCrate'],
    low: ['bench', 'ropeCoil', 'floorChart', 'tideChartTable'],
  },
};

function canPlace(level, roomId, x, y, w, h) {
  const g = level.grid;
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      if (!inGrid(g, xx, yy)) return false;
      const i = idx(g, xx, yy);
      const t = g.tiles[i];
      if (t !== T.ROOM && t !== T.HALL) return false;
      if (g.roomOf[i] !== roomId) return false;
      if (level.resv[i] || level.occ[i] || g.rug[i] || g.extra[i] >= 0) return false;
    }
  }
  return true;
}

function cellsOf(x, y, w, h) {
  const cells = [];
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) cells.push({ x: xx, y: yy });
  return cells;
}

function placeTall(level, roomId, x, y, kinds, rng, history) {
  let kind = pick(rng, kinds);
  for (let tries = 0; tries < 3 && history.length >= 2 && history[history.length - 1] === kind && history[history.length - 2] === kind; tries++) {
    kind = pick(rng, kinds);
  }
  const k = COVER_BY_ID[kind];
  if (!k || !k.tall) return false;
  if (!canPlace(level, roomId, x, y, k.w, k.h)) return false;
  const cells = cellsOf(x, y, k.w, k.h);
  const id = level.cover.length;
  for (const c of cells) {
    const i = idx(level.grid, c.x, c.y);
    level.grid.extra[i] = id;
    level.occ[i] = 1;
  }
  level.cover.push({ id, kind: k.id, name: k.name, tall: true, x, y, w: k.w, h: k.h, cells, roomId });
  const res = wideReach(level.grid, level.start.cx, level.start.cy, level.important);
  if (!res.ok) {
    for (const c of cells) {
      const i = idx(level.grid, c.x, c.y);
      level.grid.extra[i] = -1;
      level.occ[i] = 0;
    }
    level.cover.pop();
    return false;
  }
  history.push(kind);
  return true;
}

function placeLow(level, roomId, x, y, kinds, rng) {
  const k = COVER_BY_ID[pick(rng, kinds)];
  if (!k || k.tall || k.id === 'rug') return false;
  if (!canPlace(level, roomId, x, y, k.w, k.h)) return false;
  const cells = cellsOf(x, y, k.w, k.h);
  const id = level.cover.length;
  for (const c of cells) level.occ[idx(level.grid, c.x, c.y)] = 1;
  level.cover.push({ id, kind: k.id, name: k.name, tall: false, x, y, w: k.w, h: k.h, cells, roomId });
  return true;
}

function roomCandidates(level, room, perimeterOnly) {
  const g = level.grid;
  const out = [];
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      if (!inGrid(g, x, y)) continue;
      const i = idx(g, x, y);
      if (g.tiles[i] !== T.ROOM || g.roomOf[i] !== room.id) continue;
      if (level.resv[i] || level.occ[i] || g.rug[i] || g.extra[i] >= 0) continue;
      const per = x === room.x || y === room.y || x === room.x + room.w - 1 || y === room.y + room.h - 1;
      if (perimeterOnly === true && !per) continue;
      if (perimeterOnly === false && per) continue;
      out.push({ x, y });
    }
  }
  return out;
}

function dressRoom(level, room, rng) {
  const theme = THEMES[room.theme] || THEMES.customs;
  const area = room.w * room.h;
  const big = area >= 90;
  const targetTall = big ? 7 : area >= 60 ? 5 : 3;
  const targetInterior = big ? rint(rng, 1, 2) : rint(rng, 0, 1);
  const targetLow = big ? rint(rng, 3, 4) : rint(rng, 2, 3);
  const history = [];

  // Perimeter tall cover.
  let placed = 0;
  for (const c of shuffle(rng, roomCandidates(level, room, true))) {
    if (placed >= targetTall) break;
    if (placeTall(level, room.id, c.x, c.y, theme.tall, rng, history)) placed++;
  }
  // Interior tall cover.
  let interior = 0;
  for (const c of shuffle(rng, roomCandidates(level, room, false))) {
    if (interior >= targetInterior) break;
    if (placeTall(level, room.id, c.x, c.y, theme.tall, rng, history)) interior++;
  }
  // Low props.
  let low = 0;
  for (const c of shuffle(rng, roomCandidates(level, room, null))) {
    if (low >= targetLow) break;
    if (placeLow(level, room.id, c.x, c.y, theme.low, rng)) low++;
  }
  // Density floor: small rooms get at least 4 props, mixing low and tall.
  if (placed + interior + low < 4) {
    for (const c of shuffle(rng, roomCandidates(level, room, null))) {
      if (placed + interior + low >= 4) break;
      if (placeLow(level, room.id, c.x, c.y, theme.low, rng)) low++;
    }
  }
  if (placed + interior + low < 4) {
    for (const c of shuffle(rng, roomCandidates(level, room, true))) {
      if (placed + interior + low >= 4) break;
      if (placeTall(level, room.id, c.x, c.y, theme.tall, rng, history)) placed++;
    }
  }
}

function dressHall(level, rng) {
  const g = level.grid;
  const m = level.meta2;
  const theme = THEMES.hall;
  const rows = [m.yH0, m.yH1];
  const edge = [];
  for (const y of rows) {
    for (let x = 2; x <= 46; x++) {
      if (!inGrid(g, x, y)) continue;
      const i = idx(g, x, y);
      if (g.tiles[i] !== T.HALL || g.roomOf[i] !== 3) continue;
      if (level.resv[i] || level.occ[i] || g.rug[i] || g.extra[i] >= 0) continue;
      edge.push({ x, y });
    }
  }
  const history = [];
  let placed = 0;
  for (const c of shuffle(rng, edge)) {
    if (placed >= 8) break;
    if (placeTall(level, 3, c.x, c.y, theme.tall, rng, history)) placed++;
  }
  const all = [];
  for (let y = m.yH0; y <= m.yH1; y++) {
    for (let x = 2; x <= 46; x++) {
      if (!inGrid(g, x, y)) continue;
      const i = idx(g, x, y);
      if (g.tiles[i] !== T.HALL || g.roomOf[i] !== 3) continue;
      if (level.resv[i] || level.occ[i] || g.rug[i] || g.extra[i] >= 0) continue;
      all.push({ x, y });
    }
  }
  let low = 0;
  for (const c of shuffle(rng, all)) {
    if (low >= 4) break;
    if (placeLow(level, 3, c.x, c.y, theme.low, rng)) low++;
  }
}

export function dressLevel(level, rng) {
  const g = level.grid;
  // Purple rugs at the centre of every room except the long hall.
  for (const room of level.rooms) {
    if (!room.present || room.key === 'H') continue;
    const rx = room.cx - 1, ry = room.cy - 1;
    let ok = true;
    for (let y = ry; y <= ry + 1 && ok; y++) {
      for (let x = rx; x <= rx + 2; x++) {
        if (!inGrid(g, x, y)) { ok = false; break; }
        const i = idx(g, x, y);
        if (g.tiles[i] !== T.ROOM || g.roomOf[i] !== room.id) { ok = false; break; }
      }
    }
    if (!ok) continue;
    for (let y = ry; y <= ry + 1; y++) for (let x = rx; x <= rx + 2; x++) g.rug[idx(g, x, y)] = 1;
    level.rugs.push({ x: rx, y: ry, w: 3, h: 2, roomId: room.id });
  }
  for (const room of level.rooms) {
    if (!room.present || room.key === 'H') continue;
    dressRoom(level, room, rng);
  }
  dressHall(level, rng);
}
