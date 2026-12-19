// Interaction prompts and edges: tool select, toss, desk (lockpick / take / bank), lamp snuff / relight, gate.
import { TUNE } from '../data/tuning.js';
import { dist, fmtMoney } from '../src/math.js';
import { selectTool } from './tools.js';
import { throwTool } from './throwables.js';
import { takeLedger, bankLedger } from './ledgers.js';
import { snuffLamp, relightLamp } from './lamplight.js';
import { addToast } from './fx.js';
import { addRing } from './rings.js';
import { PAL } from '../data/palette.js';

export function handleInteractions(S, input, dt) {
  const p = S.player;
  if (input.selectTool) selectTool(S, input.selectTool);
  if (input.throwPressed) {
    const tool = S.tools.active;
    if (tool) throwTool(S, tool, input.aimX !== undefined ? input.aimX : p.aimX, input.aimY !== undefined ? input.aimY : p.aimY);
  }

  if (dist(p.x, p.y, S.gate.x, S.gate.y) <= 30) {
    S.pickHold = 0;
    const text = S.gateOpen
      ? 'NIGHT GATE OPEN — step through!'
      : S.meta.mode === 'HEIST'
        ? 'NIGHT GATE LOCKED — lift the vault charter'
        : 'NIGHT GATE LOCKED — bank or carry a charter';
    S.prompt = { text, kind: S.gateOpen ? 'gate' : 'locked' };
    return;
  }

  let desk = null, dd = TUNE.deskRange;
  for (const d of S.desks) {
    const q = dist(p.x, p.y, d.x, d.y);
    if (q <= dd) { dd = q; desk = d; }
  }
  if (desk) {
    if (desk.locked) {
      if (S.tools.active === 'pick' && S.tools.pick > 0) {
        if (input.interact) {
          S.pickHold += dt;
          if (S.pickHold >= TUNE.pickTime) {
            desk.locked = false;
            S.tools.pick--;
            S.pickHold = 0;
            S.flags.locksPicked = (S.flags.locksPicked || 0) + 1;
            addRing(S, desk.x, desk.y, 26, 'gold', 0.4);
            addToast(S, 'Lock picked — charter desk open', PAL.gold, 1.8);
          }
        } else S.pickHold = Math.max(0, S.pickHold - dt * 2);
        S.prompt = { text: `HOLD E — pick lock ${Math.max(0, TUNE.pickTime - S.pickHold).toFixed(1)}s`, kind: 'pick' };
      } else {
        S.pickHold = 0;
        S.prompt = { text: 'LOCKED — select LOCKPICK (3) to crack it', kind: 'locked' };
        if (input.interactPressed) addToast(S, 'Locked. Select the lockpick (3) first.', PAL.coral, 1.6);
      }
    } else if (desk.hasLedger) {
      S.pickHold = 0;
      S.prompt = { text: `E — take charter · CARRY ${fmtMoney(TUNE.carryValue)} at the gate`, kind: 'take' };
      if (input.interactPressed) takeLedger(S, desk);
    } else if (p.carrying > 0) {
      S.pickHold = 0;
      S.prompt = { text: `E — BANK ${fmtMoney(TUNE.bankValue)} (bell +${TUNE.bellRaise}%) · or CARRY ${fmtMoney(TUNE.carryValue)}`, kind: 'bank' };
      if (input.interactPressed) bankLedger(S, desk);
    } else {
      S.pickHold = 0;
      S.prompt = { text: `${desk.name} — empty`, kind: 'empty' };
    }
    return;
  }

  S.pickHold = 0;
  let lamp = null, ld = TUNE.lampPinchRange;
  for (const l of S.lamps) {
    const q = dist(p.x, p.y, l.x, l.y);
    if (q <= ld) { ld = q; lamp = l; }
  }
  if (lamp) {
    if (lamp.lit) {
      S.prompt = { text: `E — snuff lamp · dark ${TUNE.lampSnuffTime}s`, kind: 'lamp' };
      if (input.interactPressed) snuffLamp(S, lamp, TUNE.lampSnuffTime);
    } else {
      S.prompt = { text: 'E — relight lamp', kind: 'lamp' };
      if (input.interactPressed) relightLamp(S, lamp, null);
    }
    return;
  }
  S.prompt = null;
}
