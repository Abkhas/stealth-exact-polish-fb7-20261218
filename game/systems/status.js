// The one-line status shown in the rail and the cover.
export function computeStatus(S) {
  if (S.statusOverride && S.statusOverride.t > 0) {
    return { text: S.statusOverride.text, sub: S.statusOverride.sub, kind: S.statusOverride.kind };
  }
  const p = S.player;
  if (S.wardens.some((w) => w.state === 'SEEN')) {
    return { text: 'SEEN', sub: 'Break the line. Find dark or shade.', kind: 'seen' };
  }
  if (p.hidden) {
    return { text: 'IN THE HUSH', sub: p.inLee ? 'The gangplank lee hides you.' : 'Cloud shade hides you.', kind: 'hush' };
  }
  if (S.wardens.some((w) => w.state === 'WARY' || w.state === 'SEARCHING')) {
    return { text: 'WARY', sub: 'A warden is looking. Stay dark.', kind: 'wary' };
  }
  if (p.carrying > 0) {
    return { text: 'CARRYING', sub: `${p.carrying} ledger${p.carrying > 1 ? 's' : ''} — $${p.carrying * 360} at the gate.`, kind: 'carry' };
  }
  if (p.lit) return { text: 'IN LAMP LIGHT', sub: 'Lamps make you easier to see.', kind: 'lamp' };
  return { text: 'IN SHADOW', sub: 'Unseen. Keep to the dark.', kind: 'shadow' };
}
