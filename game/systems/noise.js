// Noise events: footfalls, cork clatters and the desk bell.
// Footfalls nudge suspicion and pull WARY wardens; corks and the bell pull wardens to the sound.
import { CELL } from '../world/grid.js';
import { roomIndexAt } from '../world/grid.js';
import { dist } from '../src/math.js';
import { addSuspicion } from './mind.js';
import { pickSpeech } from './speech.js';

export function emitNoise(S, noise) {
  const roomId = noise.roomId !== undefined
    ? noise.roomId
    : roomIndexAt(S.grid, Math.floor(noise.x / CELL), Math.floor(noise.y / CELL));
  for (const w of S.wardens) {
    if (w.state === 'SEEN') continue;
    if (dist(w.x, w.y, noise.x, noise.y) > noise.radius) continue;
    if (noise.kind === 'footfall') {
      if (w.state === 'SEARCHING') continue;
      addSuspicion(S, w, noise.sus, noise.x, noise.y, 2.4, roomId);
    } else if (noise.kind === 'cork') {
      addSuspicion(S, w, noise.sus, noise.x, noise.y, noise.scanT || 2.6, roomId);
      if (w.speechT <= 0) { w.speech = pickSpeech('CORK', S.speechSeq++); w.speechT = 2.2; }
    } else if (noise.kind === 'deskBell') {
      if (w.state !== 'ON_ROUNDS') continue;
      addSuspicion(S, w, noise.sus, noise.x, noise.y, 2.8, roomId);
      if (w.speechT <= 0) { w.speech = pickSpeech('BELL', S.speechSeq++); w.speechT = 2.4; }
    }
  }
}
