// Warden sight: a raycast-clipped cone. Light, squall and alarm change its reach;
// fog banks and the gangway lee hide the Quill beyond a close radius. Warden kinds tune range and width.
import { TUNE } from '../data/tuning.js';
import { angleDiff } from '../src/math.js';
import { hasLOS } from '../world/collision.js';

export function sightRange(S, w, p) {
  let range = TUNE.coneRange * (w.kindSpec?.coneRange ?? 1);
  if (p.lit) range *= TUNE.coneRangeLit;
  if (S.weather.rain.active) range *= TUNE.coneRangeRain;
  if (S.alarm >= TUNE.alarmStir) range *= TUNE.coneRangeAlarm;
  if (w.state === 'SEEN') range *= 1.2;
  return range;
}

export function canSee(S, w, p) {
  const dx = p.x - w.x, dy = p.y - w.y;
  const d = Math.hypot(dx, dy);
  const range = sightRange(S, w, p);
  if (p.grace > 0 || d > range) return { sees: false, dist: d, range };
  let half = TUNE.coneHalf * (w.kindSpec?.coneHalf ?? 1);
  if (w.state === 'SEEN') half *= 1.25;
  if (d > 4 && angleDiff(Math.atan2(dy, dx), w.angle) > half) return { sees: false, dist: d, range };
  if (p.inShade && d > (S.weather.shade.active ? 14 : 26)) return { sees: false, dist: d, range, hidden: 'shade' };
  if (p.inLee && d > 22) return { sees: false, dist: d, range, hidden: 'lee' };
  if (!hasLOS(S.grid, w.x, w.y, p.x, p.y)) return { sees: false, dist: d, range, hidden: 'wall' };
  return { sees: true, dist: d, range };
}
