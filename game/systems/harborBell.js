// The harbor bell: every WARY or searching warden, and every warden once the alarm is stirred,
// walks to the last-seen room and sweeps it.
import { TUNE } from '../data/tuning.js';
import { CELL } from '../world/grid.js';
import { addToast } from './fx.js';
import { pickSpeech } from './speech.js';
import { PAL } from '../data/palette.js';

export function onBellRing(S) {
  S.bellFlash = TUNE.bellRing;
  S.flags.bellRings = (S.flags.bellRings || 0) + 1;
  addToast(S, 'HARBOR BELL — wardens check the last-seen room', PAL.amber, 2.4);
  for (const w of S.wardens) {
    if (w.state === 'SEEN') continue;
    const stir = w.state === 'WARY' || w.state === 'SEARCHING' || S.alarm >= TUNE.alarmStir;
    if (!stir) continue;
    let roomId = w.lastSeenRoom >= 0 ? w.lastSeenRoom : S.lastHeardRoom;
    let room = roomId >= 0 ? S.rooms[roomId] : null;
    if (!room || !room.present) { room = S.rooms[6]; roomId = 6; }
    w.state = 'WARY';
    w.investigate = { x: room.cx * CELL + CELL / 2, y: room.cy * CELL + CELL / 2 };
    w.pathKey = null; w.path = null; w.pathI = 1;
    w.scanT = Math.max(w.scanT, 5);
    w.susp = Math.max(w.susp, 45);
    w.maxSusp = Math.max(w.maxSusp, w.susp);
    w.chaseT = 0;
    w.lastSeenRoom = roomId;
    if (w.speechT <= 0) { w.speech = pickSpeech('BELL', S.speechSeq++); w.speechT = 2.4; }
  }
}
