// Priced tools: chalk lure $25, snuffer $150, lockpick $75. Press the tool key to select,
// press it again with none left to buy from banked money.
import { TUNE } from '../data/tuning.js';
import { fmtMoney } from '../src/math.js';
import { addToast } from './fx.js';
import { PAL } from '../data/palette.js';

export const TOOL_ORDER = ['cork', 'lint', 'pick'];
export const TOOL_NAMES = { cork: 'CHALK', lint: 'SNUFFER', pick: 'LOCKPICK' };
export const TOOL_FULL = { cork: 'Chalk lure', lint: 'Lamp snuffer', pick: 'Lockpick' };

export function tryBuyTool(S, tool) {
  const price = TUNE.prices[tool];
  if (S.banked < price) {
    addToast(S, `Need ${fmtMoney(price)} banked for ${TOOL_FULL[tool]}`, PAL.coral, 1.8);
    return false;
  }
  S.banked -= price;
  S.tools[tool]++;
  S.flags.bought = (S.flags.bought || 0) + 1;
  addToast(S, `Bought ${TOOL_FULL[tool]} for ${fmtMoney(price)}`, PAL.gold, 1.8);
  return true;
}

export function selectTool(S, tool) {
  if (!TOOL_ORDER.includes(tool)) return false;
  const t = S.tools;
  if (t.active === tool) {
    if (t[tool] <= 0) return tryBuyTool(S, tool);
    return true;
  }
  if (t[tool] <= 0 && !tryBuyTool(S, tool)) return false;
  t.active = tool;
  return true;
}
