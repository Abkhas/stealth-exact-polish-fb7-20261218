// The eight night charts of every round. Chart 0 is the calm base chart; charts 1..7 shift
// the patrol start, patrol direction, squall/fog/bell phases, fog lane, lens phase and gangway phase.
import { mulberry32, hashStr, rint } from '../src/rng.js';

export function chartParams(roundId, v) {
  if (!v) {
    return {
      v: 0, patrolShift: 0, patrolDir: 1, rainPhase: 0, shadePhase: 0, bellPhase: 0,
      shadeLane: 0, eyePhase: 0, plankPhase: 0, dressSeed: hashStr(`ewl-${roundId}-0`),
    };
  }
  const rng = mulberry32(hashStr(`ewl-chart-${roundId}-${v}`));
  const patrolShift = rint(rng, 0, 5);
  const patrolDir = rng() < 0.5 ? 1 : -1;
  const rainPhase = rng() * 30;
  const shadePhase = rng() * 24;
  const bellPhase = rng() * 52;
  const shadeLane = rint(rng, 0, 5);
  const eyePhase = rng() * 9;
  const plankPhase = rng() * 8;
  return {
    v, patrolShift, patrolDir, rainPhase, shadePhase, bellPhase,
    shadeLane, eyePhase, plankPhase, dressSeed: hashStr(`ewl-${roundId}-${v}`),
  };
}
