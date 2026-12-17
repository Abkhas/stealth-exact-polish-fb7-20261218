// Room naming helpers: a room name picks a dressing theme.
export function themeFor(name) {
  const n = String(name || '').toLowerCase();
  if (/rope|net|sail|twine|harbour|harbor/.test(n)) return 'rope';
  if (/chart|compass|signal|flag|semaphore|sounding|draft|pilot|watch/.test(n)) return 'chart';
  if (/ledger|manifest|index|stack|bind|paper|registry|seal|clerk|tally|ink|copy|reading|bond|duty/.test(n)) return 'ledger';
  if (/lamp|wick|oil|glass|tinder|clock|gear|pendulum|escapement/.test(n)) return 'lamp';
  if (/vault|strongroom|store|cask|sluice|cellar|stair|hidden|false|sack|parcel|cargo|spare/.test(n)) return 'vault';
  return 'customs';
}

export function nameRooms(rooms, names) {
  for (const r of rooms) {
    r.name = names[r.key] || r.key;
    r.theme = r.key === 'H' ? 'hall' : themeFor(r.name);
  }
}
