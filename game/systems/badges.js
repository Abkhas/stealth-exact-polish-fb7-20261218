// In-round badges: NEAR MISS, IN THE HUSH, CLATTER, SEEN. Each is a timed flag.
export function setBadge(S, name, t) {
  S.badges[name] = Math.max(S.badges[name] || 0, t);
}

export function updateBadges(S, dt) {
  for (const k of Object.keys(S.badges)) {
    if (S.badges[k] > 0) S.badges[k] = Math.max(0, S.badges[k] - dt);
  }
}

// IN THE HUSH: hidden by shade or the gangplank lee while a warden is close and nobody has SEEN you.
export function updateHush(S) {
  const p = S.player;
  if (!p.hidden) return;
  if (S.wardens.some((w) => w.state === 'SEEN')) return;
  if (!S.wardens.some((w) => Math.hypot(w.x - p.x, w.y - p.y) < 170)) return;
  setBadge(S, 'hush', 2.2);
  S.flags.everHush = true;
}
