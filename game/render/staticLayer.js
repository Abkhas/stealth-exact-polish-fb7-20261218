// Cached static board layer: floor, rugs, props and walls. Keyed by round + chart variant.
import { BOARD } from '../src/config.js';
import { GANGWAY_EXTRA } from '../world/gangway.js';
import { drawBoardBg, drawWalls } from './walls.js';
import { drawFloor } from './floor.js';
import { drawCover } from './props.js';

const cache = new Map();
const MAX_CACHE = 4;

function build(S) {
  const cv = document.createElement('canvas');
  cv.width = BOARD.w;
  cv.height = BOARD.h;
  const c = cv.getContext('2d');
  drawBoardBg(c);
  drawFloor(c, S);
  const covers = S.cover.filter((k) => k.kind !== 'rug' && k.id < GANGWAY_EXTRA);
  for (const k of covers) if (!k.tall) drawCover(c, k);
  for (const k of covers) if (k.tall) drawCover(c, k);
  drawWalls(c, S);
  return cv;
}

export function getStaticLayer(S) {
  const key = `${S.roundId}:${S.variantIdx}`;
  let cv = cache.get(key);
  if (!cv) {
    cv = build(S);
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
    cache.set(key, cv);
  }
  return cv;
}
