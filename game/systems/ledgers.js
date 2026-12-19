// Charters, the BANK-or-CARRY decision, the desk bell and the night-gate lock rule.
import { TUNE } from '../data/tuning.js';
import { clamp, dist, fmtMoney } from '../src/math.js';
import { addRing } from './rings.js';
import { addToast } from './fx.js';
import { pickSpeech } from './speech.js';
import { enterWary } from './mind.js';
import { PAL } from '../data/palette.js';

export function prizeDeskOf(S) {
  return S.desks.find((d) => d.prize) || null;
}

// HEIST: the gate opens when the prize charter leaves its desk.
// Stealth: the gate opens once any charter has been banked or is being carried.
export function gateShouldOpen(S) {
  if (S.meta.mode === 'HEIST') {
    const p = prizeDeskOf(S);
    return !!p && !p.hasLedger;
  }
  return (S.bankedCount || 0) > 0 || S.player.carrying > 0;
}

export function refreshGate(S) {
  const open = gateShouldOpen(S);
  if (open && !S.gateOpen) {
    S.gateOpen = true;
    S.gateFlash = 1.8;
    addToast(S, 'NIGHT GATE OPEN — run for the exit!', PAL.cyan, 2.4);
    addRing(S, S.gate.x, S.gate.y, 70, 'cyan', 0.7);
  } else if (!open && S.gateOpen) {
    S.gateOpen = false;
  }
}

export function takeLedger(S, desk) {
  const p = S.player;
  if (!desk.hasLedger || p.carrying >= TUNE.carryCap) return false;
  desk.hasLedger = false;
  p.carrying++;
  p.carriedFrom.push(desk.id);
  S.flags.everCarry = true;
  S.lastHeardRoom = desk.roomId;
  addToast(S, `Charter lifted — CARRY ${fmtMoney(TUNE.carryValue)} to the night gate`, PAL.cyan, 2.2);
  addRing(S, desk.x, desk.y, 30, 'cyan', 0.45);
  refreshGate(S);
  return true;
}

// BANK: +$180 safe, but the desk bell rings: every WARY/searching warden +15% (cap 95),
// every ON_ROUNDS warden within 190 px +15% and turns WARY, alarm +6.
export function ringDeskBell(S, desk) {
  S.alarm = clamp(S.alarm + TUNE.deskBellAlarm, 0, 100);
  S.flags.deskBells = (S.flags.deskBells || 0) + 1;
  S.bellFlash = Math.max(S.bellFlash, 1.0);
  S.lastHeardRoom = desk.roomId;
  addRing(S, desk.x, desk.y, TUNE.deskBellNoise, 'amber', 0.65);
  for (const w of S.wardens) {
    if (w.state === 'SEEN') continue;
    const d = dist(w.x, w.y, desk.x, desk.y);
    if (w.state === 'WARY' || w.state === 'SEARCHING') {
      w.susp = Math.min(95, w.susp + TUNE.bellRaise);
      w.maxSusp = Math.max(w.maxSusp, w.susp);
      w.investigate = { x: desk.x, y: desk.y };
      w.pathKey = null; w.path = null; w.pathI = 1;
      w.scanT = Math.max(w.scanT, 2.8);
      if (w.speechT <= 0) { w.speech = pickSpeech('BELL', S.speechSeq++); w.speechT = 2.4; }
    } else if (w.state === 'ON_ROUNDS' && d <= TUNE.deskBellNoise) {
      w.susp = Math.min(100, w.susp + TUNE.bellRaise);
      w.maxSusp = Math.max(w.maxSusp, w.susp);
      if (w.susp >= 30) {
        enterWary(S, w, desk.x, desk.y, 2.8, desk.roomId);
        w.speech = pickSpeech('BELL', S.speechSeq++);
        w.speechT = 2.4;
      }
    }
  }
}

export function bankLedger(S, desk) {
  const p = S.player;
  if (p.carrying <= 0) return false;
  p.carrying--;
  p.carriedFrom.pop();
  S.banked += TUNE.bankValue;
  S.bankedCount = (S.bankedCount || 0) + 1;
  S.flags.everBank = true;
  addToast(S, `BANKED ${fmtMoney(TUNE.bankValue)} — desk bell rings, searching wardens +${TUNE.bellRaise}%`, PAL.gold, 2.4);
  ringDeskBell(S, desk);
  refreshGate(S);
  return true;
}

// A catch sends every carried charter back to the desk it came from. Banked money is kept.
export function returnCarried(S) {
  const p = S.player;
  for (const id of p.carriedFrom) {
    const d = S.desks[id];
    if (d) d.hasLedger = true;
  }
  p.carriedFrom = [];
  p.carrying = 0;
}
