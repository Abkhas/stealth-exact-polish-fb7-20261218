// Forecast clock: squalls, drifting fog banks and the harbor bell.
// Every round's eight night charts shift the three phases, the fog lane and the patrol start.
import { TUNE } from '../data/tuning.js';

function cycle(t, first, period, dur, phase) {
  const u = (((t + phase) % period) + period) % period;
  if (u >= first && u < first + dur) return { active: true, left: first + dur - u, in: 0, phase: u };
  const next = u < first ? first - u : period - u + first;
  return { active: false, left: 0, in: next, phase: u };
}

export const SHADE_LANES = 6;
export const SHADE_LANE_Y = (lane) => 56 + 84 * lane;

export function weatherAt(level, t) {
  const v = level.variant;
  const rain = cycle(t, TUNE.rainFirst, TUNE.rainPeriod, TUNE.rainDuration, v.rainPhase);
  const shade = cycle(t, TUNE.shadeFirst, TUNE.shadePeriod, TUNE.shadeDuration, v.shadePhase);
  const bell = cycle(t, TUNE.bellFirst, TUNE.bellPeriod, TUNE.bellRing, v.bellPhase);
  const lane = ((v.shadeLane % SHADE_LANES) + SHADE_LANES) % SHADE_LANES;
  const drift = (((t * TUNE.shadeDrift + lane * 113 + v.shadePhase * 3) % 740) + 740) % 740;
  const ex = 30 + drift;
  const ey = SHADE_LANE_Y(lane) + Math.sin(t * 0.4 + lane) * 12;
  const shadeEllipse = {
    x: ex, y: ey, lane,
    rx: TUNE.shadeRx * (shade.active ? 1.3 : 1),
    ry: TUNE.shadeRy * (shade.active ? 1.22 : 1),
  };
  return { t, rain, shade, bell, shadeEllipse };
}

export function forecastRows(w) {
  const row = (label, c, nowText) => ({
    label,
    active: c.active,
    text: c.active ? `NOW ${nowText(c.left)}` : `in ${nowText(c.in)}`,
    secs: c.active ? c.left : c.in,
  });
  const clock = (s) => {
    s = Math.max(0, Math.ceil(s));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  return [
    row('SQUALL', w.rain, clock),
    row('FOG BANK', w.shade, clock),
    row('HARBOR BELL', w.bell, clock),
  ];
}
