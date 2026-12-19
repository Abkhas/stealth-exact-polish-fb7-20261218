// Footfall noise: radius and suspicion scale with pace, carried charters, rugs, squalls and the harbor bell.
import { TUNE } from '../data/tuning.js';
import { idx } from '../world/grid.js';
import { emitNoise } from './noise.js';

// Squalls and the harbor bell mask steps; a carried charter makes them louder.
export function footfallMaskedByRain(S) {
  const W = S.weather;
  const mask = (W.rain.active ? TUNE.footRain : 1) * (W.bell.active ? TUNE.bellMask : 1);
  return { masked: W.rain.active || W.bell.active, multiplier: mask, radius: TUNE.footWalk * mask };
}

export function footfallParams(S) {
  const p = S.player;
  const W = S.weather;
  let radius = p.sneak ? TUNE.footSneak : TUNE.footWalk;
  if (p.carrying > 0) radius *= TUNE.footCarry;
  const onRug = S.grid.rug[idx(S.grid, p.cx, p.cy)] === 1;
  if (onRug) radius *= TUNE.footRug;
  if (W.rain.active) radius *= TUNE.footRain;
  if (W.bell.active) radius *= TUNE.bellMask;
  const sus = TUNE.stepSus * (p.sneak ? 0.5 : 1) * (p.carrying > 0 ? 1.15 : 1);
  return { radius, sus, onRug };
}

export function emitFootfall(S) {
  const p = S.player;
  const { radius, sus } = footfallParams(S);
  emitNoise(S, { x: p.x, y: p.y, radius, sus, kind: 'footfall' });
  S.flags.footfalls = (S.flags.footfalls || 0) + 1;
}
