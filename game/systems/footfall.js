// Footfall noise: radius and suspicion scale with pace, carried ledgers, rugs, rain and the tide bell.
import { TUNE } from '../data/tuning.js';
import { idx } from '../world/grid.js';
import { emitNoise } from './noise.js';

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
