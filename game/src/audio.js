// Tiny optional WebAudio blips. Guarded so Node and headless captures never fail.
export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!enabled) return null;
    try {
      if (!ctx) {
        const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type = 'sine', gain = 0.05, slide = 0) {
    const c = ensure();
    if (!c) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slide) o.frequency.linearRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
      g.gain.setValueAtTime(gain, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + dur + 0.02);
    } catch {
      // Ignore audio errors.
    }
  }

  const PRESETS = {
    click: () => tone(520, 0.06, 'triangle', 0.04),
    toast: () => tone(660, 0.08, 'triangle', 0.035),
    badge: () => { tone(880, 0.09, 'triangle', 0.04); tone(1180, 0.1, 'triangle', 0.03); },
    bell: () => { tone(392, 0.5, 'sine', 0.06, -30); tone(588, 0.4, 'sine', 0.03); },
    caught: () => tone(220, 0.35, 'sawtooth', 0.05, -120),
    win: () => { tone(523, 0.12, 'triangle', 0.05); setTimeout(() => tone(659, 0.12, 'triangle', 0.05), 110); setTimeout(() => tone(784, 0.2, 'triangle', 0.05), 220); },
  };

  return {
    play(kind) {
      const fn = PRESETS[kind];
      if (fn) fn();
    },
    unlock() { ensure(); },
    setEnabled(v) { enabled = !!v; },
    isEnabled() { return enabled; },
  };
}
