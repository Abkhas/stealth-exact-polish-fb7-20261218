// Campaign progress: 384 levels (12 rounds x 32 tide charts), 3 medals each.
import { ROUNDS_META, VARIANTS_PER_ROUND } from '../data/rounds.js';
import { loadRaw, saveRaw } from './save.js';

export const MEDAL_KEYS = ['hush', 'swift', 'clean'];

export function emptyCampaign() {
  return { levels: {}, lastRound: 1, sound: true };
}

export function levelKey(roundId, variantIdx) {
  return `${roundId}:${variantIdx}`;
}

export function loadCampaign() {
  const raw = loadRaw();
  const base = emptyCampaign();
  if (!raw || typeof raw !== 'object' || !raw.levels) return base;
  const camp = { levels: {}, lastRound: 1, sound: raw.sound !== false };
  for (const [k, v] of Object.entries(raw.levels)) {
    if (!v || typeof v !== 'object') continue;
    const m = v.medals || {};
    camp.levels[k] = {
      score: Number(v.score) || 0,
      time: Number.isFinite(v.time) ? v.time : 9999,
      medals: { hush: !!m.hush, swift: !!m.swift, clean: !!m.clean },
    };
  }
  const lr = Number(raw.lastRound);
  camp.lastRound = lr >= 1 && lr <= ROUNDS_META.length ? Math.floor(lr) : 1;
  return camp;
}

export function saveCampaign(camp) {
  saveRaw(camp);
}

// Merge a finished run into the campaign: best score, best time, medals are a union.
export function recordResult(camp, roundId, variantIdx, res) {
  const key = levelKey(roundId, variantIdx);
  const prev = camp.levels[key];
  const medals = res.medals || {};
  if (!prev) {
    camp.levels[key] = {
      score: res.score || 0,
      time: res.time || 0,
      medals: { hush: !!medals.hush, swift: !!medals.swift, clean: !!medals.clean },
    };
  } else {
    prev.score = Math.max(prev.score, res.score || 0);
    prev.time = Math.min(prev.time, res.time || 0);
    for (const k of MEDAL_KEYS) prev.medals[k] = prev.medals[k] || !!medals[k];
  }
  camp.lastRound = roundId;
  saveCampaign(camp);
  return camp.levels[key];
}

export function levelMedals(camp, roundId, variantIdx) {
  const e = camp.levels[levelKey(roundId, variantIdx)];
  return e ? e.medals : { hush: false, swift: false, clean: false };
}

export function levelCleared(camp, roundId, variantIdx) {
  return !!camp.levels[levelKey(roundId, variantIdx)];
}

export function roundMedalCount(camp, roundId) {
  let n = 0;
  for (let v = 0; v < VARIANTS_PER_ROUND; v++) {
    const e = camp.levels[levelKey(roundId, v)];
    if (!e) continue;
    for (const k of MEDAL_KEYS) if (e.medals[k]) n++;
  }
  return n;
}

export function roundClearedCount(camp, roundId) {
  let n = 0;
  for (let v = 0; v < VARIANTS_PER_ROUND; v++) if (camp.levels[levelKey(roundId, v)]) n++;
  return n;
}

export function totalMedals(camp) {
  let n = 0;
  for (const r of ROUNDS_META) n += roundMedalCount(camp, r.id);
  return n;
}

export function clearedLevels(camp) {
  return Object.keys(camp.levels).length;
}

export function isRoundUnlocked(camp, roundId) {
  if (roundId <= 1) return true;
  return roundClearedCount(camp, roundId - 1) > 0;
}

// First chart of a round that has not been cleared yet (wraps to 0).
export function nextChart(camp, roundId) {
  for (let v = 0; v < VARIANTS_PER_ROUND; v++) {
    if (!levelCleared(camp, roundId, v)) return v;
  }
  return 0;
}
