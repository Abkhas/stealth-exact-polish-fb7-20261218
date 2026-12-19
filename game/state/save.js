// Guarded localStorage wrapper for campaign progress. Never throws in Node or private mode.
const KEY = 'ewl-save-v1';

export function loadRaw() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const s = localStorage.getItem(KEY);
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}

export function saveRaw(obj) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(KEY, JSON.stringify(obj));
  } catch {
    // Storage is optional; progress still lives for the session.
  }
}
