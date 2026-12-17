// Three medals per level: HUSH (never SEEN), SWIFT (time <= par), CLEAN (never caught).
export function medalsFor(S) {
  return {
    hush: !S.flags.everSeen,
    swift: S.time <= S.meta.par + 1e-6,
    clean: !S.flags.everCaught,
  };
}

export function medalCount(m) {
  return (m.hush ? 1 : 0) + (m.swift ? 1 : 0) + (m.clean ? 1 : 0);
}
