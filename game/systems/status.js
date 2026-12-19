// The one-line status shown in the rail and on the board.
export function computeStatus(S) {
  if (S.statusOverride && S.statusOverride.t > 0) {
    return { text: S.statusOverride.text, sub: S.statusOverride.sub, kind: S.statusOverride.kind };
  }
  const p = S.player;
  if (S.wardens.some((w) => w.state === 'SEEN')) {
    return { text: 'SEEN', sub: 'Break the line. Find dark or fog.', kind: 'seen' };
  }
  if (p.hidden) {
    return { text: 'IN COVER', sub: p.inLee ? 'The gangway lee hides you.' : 'The fog bank hides you.', kind: 'hush' };
  }
  if (S.wardens.some((w) => w.state === 'WARY' || w.state === 'SEARCHING')) {
    return { text: 'WARY', sub: 'A warden is looking. Stay dark.', kind: 'wary' };
  }
  if (p.carrying > 0) {
    return { text: 'CARRYING', sub: `${p.carrying} charter${p.carrying > 1 ? 's' : ''} — $${p.carrying * 360} at the gate.`, kind: 'carry' };
  }
  if (p.lit) return { text: 'IN LAMP LIGHT', sub: 'Signal lamps make you easier to see.', kind: 'lamp' };
  return { text: 'IN SHADOW', sub: 'Unseen. Keep to the dark.', kind: 'shadow' };
}
