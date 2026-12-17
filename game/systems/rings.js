// Expanding noise rings drawn on the board.
export function addRing(S, x, y, r1, color = 'amber', dur = 0.55) {
  S.rings.push({ x, y, r0: 5, r1, t: 0, dur, color });
}

export function updateRings(S, dt) {
  for (const r of S.rings) r.t += dt;
  if (S.rings.length) S.rings = S.rings.filter((r) => r.t < r.dur);
}
