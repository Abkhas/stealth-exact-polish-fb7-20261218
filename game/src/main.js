// THE EMBERWHARF LEDGER entry point: ?shot=1..4 renders frozen screenshots; otherwise runs title -> rounds -> play.
import { bankVersusCarryPrice, coolsToPercent, forecastNextFacing, footfallMaskedByRain, lureBeliefPercent, alarmConsequence, priceLine } from '../systems/decisionBrief.js';
import { W, H } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { buildLevel } from '../systems/level.js';
import { step } from '../systems/step.js';
import { buildShotState, demoCampaign } from '../state/shotStates.js';
import { loadCampaign, recordResult, nextChart, isRoundUnlocked } from '../state/campaign.js';
import { ROUNDS_META } from '../data/rounds.js';
import { pointInRect } from './math.js';
import { renderGame } from '../render/scene.js';
import { renderTitle, TITLE_START, titleRowAt } from '../render/title.js';
import { renderRounds, roundCardAt } from '../render/roundsList.js';
import { drawPause, drawComplete, PAUSE_BUTTONS, COMPLETE_BUTTONS, buttonAt } from '../render/pause.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotParam = Number(params.get('shot'));

if (shotParam >= 1 && shotParam <= 4) {
  if (shotParam === 4) {
    renderTitle(ctx, demoCampaign(), { shot: true, selected: 6 });
  } else {
    const S = buildShotState(shotParam);
    renderGame(ctx, S, { cover: shotParam === 1, labels: true });
  }
} else {
  runApp();
}

function runApp() {
  const inputApi = createInput(canvas);
  const audio = createAudio();
  const camp = loadCampaign();
  let screen = 'title';
  let titleSel = camp.lastRound || 1;
  let roundsSel = camp.lastRound || 1;
  let S = null;
  let paused = false;
  let recorded = false;
  let suppressInput = false;
  let prevToast = null;
  let prevBadges = { seen: 0, nearMiss: 0, clatter: 0, hush: 0 };
  let prevCaught = 0;

  function maxUnlocked() {
    let m = 1;
    for (const r of ROUNDS_META) if (isRoundUnlocked(camp, r.id)) m = r.id;
    return m;
  }

  function startRound(roundId, variantIdx) {
    S = buildLevel(roundId, variantIdx);
    paused = false;
    recorded = false;
    screen = 'play';
    prevToast = null;
    prevBadges = { seen: 0, nearMiss: 0, clatter: 0, hush: 0 };
    prevCaught = 0;
    suppressInput = true;
    audio.unlock();
  }

  function restartRound() {
    if (S) startRound(S.roundId, S.variantIdx);
  }

  function nextRound() {
    if (!S) return;
    if (S.meta.id < ROUNDS_META.length) startRound(S.meta.id + 1, nextChart(camp, S.meta.id + 1));
    else { screen = 'rounds'; roundsSel = S.meta.id; }
  }

  function handleMenu(menu) {
    if (screen === 'title') {
      if (menu.up) { titleSel = Math.max(1, titleSel - 1); audio.play('click'); }
      if (menu.down) { titleSel = Math.min(maxUnlocked(), titleSel + 1); audio.play('click'); }
      if (menu.rounds) { roundsSel = titleSel; screen = 'rounds'; audio.play('click'); return; }
      if (menu.click) {
        const inStart = pointInRect(menu.mx, menu.my, TITLE_START.x, TITLE_START.y, TITLE_START.w, TITLE_START.h);
        if (inStart) {
          if (isRoundUnlocked(camp, titleSel)) { audio.play('click'); startRound(titleSel, nextChart(camp, titleSel)); }
          return;
        }
        const row = titleRowAt(menu.mx, menu.my);
        if (row >= 0) {
          const id = row + 1;
          if (!isRoundUnlocked(camp, id)) return;
          if (titleSel === id) { audio.play('click'); startRound(id, nextChart(camp, id)); }
          else { titleSel = id; audio.play('click'); }
        }
        return;
      }
      if (menu.enter && isRoundUnlocked(camp, titleSel)) {
        audio.play('click');
        startRound(titleSel, nextChart(camp, titleSel));
      }
      return;
    }

    if (screen === 'rounds') {
      if (menu.up) { roundsSel = Math.max(1, roundsSel - 2); audio.play('click'); }
      if (menu.down) { roundsSel = Math.min(ROUNDS_META.length, roundsSel + 2); audio.play('click'); }
      if (menu.left) { roundsSel = Math.max(1, roundsSel - 1); audio.play('click'); }
      if (menu.right) { roundsSel = Math.min(ROUNDS_META.length, roundsSel + 1); audio.play('click'); }
      if (menu.rounds || menu.pause) { titleSel = roundsSel; screen = 'title'; audio.play('click'); return; }
      if (menu.click) {
        const id = roundCardAt(menu.mx, menu.my);
        if (id) {
          roundsSel = id;
          if (isRoundUnlocked(camp, id)) { audio.play('click'); startRound(id, nextChart(camp, id)); }
          else audio.play('click');
        }
        return;
      }
      if (menu.enter && isRoundUnlocked(camp, roundsSel)) {
        audio.play('click');
        startRound(roundsSel, nextChart(camp, roundsSel));
      }
      return;
    }

    // ---- play ----
    if (!S) return;
    if (S.finished) {
      let act = null;
      if (menu.enter) act = 'next';
      else if (menu.retry) act = 'retry';
      else if (menu.rounds) act = 'rounds';
      else if (menu.click) act = buttonAt(COMPLETE_BUTTONS, menu.mx, menu.my);
      if (!act) return;
      audio.play('click');
      if (act === 'next') nextRound();
      else if (act === 'retry') restartRound();
      else if (act === 'rounds') { screen = 'rounds'; roundsSel = S.meta.id; }
      return;
    }
    if (paused) {
      let act = null;
      if (menu.pause || menu.enter) act = 'resume';
      else if (menu.retry) act = 'retry';
      else if (menu.rounds) act = 'rounds';
      else if (menu.click) act = buttonAt(PAUSE_BUTTONS, menu.mx, menu.my);
      if (!act) return;
      audio.play('click');
      suppressInput = true;
      if (act === 'resume') paused = false;
      else if (act === 'retry') restartRound();
      else if (act === 'rounds') { screen = 'rounds'; roundsSel = S.meta.id; }
      return;
    }
    if (menu.pause) { paused = true; audio.play('click'); return; }
    if (menu.retry) { restartRound(); return; }
    if (menu.rounds) { screen = 'rounds'; roundsSel = S.meta.id; audio.play('click'); }
  }

  function update(dt, inp) {
    if (screen !== 'play' || !S || paused) return;
    if (S.finished) {
      if (!recorded) {
        recorded = true;
        recordResult(camp, S.roundId, S.variantIdx, S.finished);
        audio.play('win');
      }
      return;
    }
    step(S, inp, dt);
    if (S.toasts.length) {
      const last = S.toasts[S.toasts.length - 1];
      if (last !== prevToast) {
        prevToast = last;
        const t = last.text;
        if (t.startsWith('CAUGHT')) audio.play('caught');
        else if (t.includes('HARBOR BELL')) audio.play('bell');
        else audio.play('toast');
      }
    }
    for (const k of ['seen', 'nearMiss', 'clatter', 'hush']) {
      const v = S.badges[k] || 0;
      if (v > (prevBadges[k] || 0) + 0.5) audio.play('badge');
      prevBadges[k] = v;
    }
    if ((S.caughtCount || 0) > prevCaught) {
      prevCaught = S.caughtCount;
      audio.play('caught');
    }
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (screen === 'title') {
      renderTitle(ctx, camp, { selected: titleSel });
    } else if (screen === 'rounds') {
      renderRounds(ctx, camp, { selected: roundsSel });
    } else if (S) {
      renderGame(ctx, S);
      if (paused) drawPause(ctx, S);
      if (S.finished) drawComplete(ctx, S);
    }
  }

  // Debug entry: ?round=6&chart=0 jumps straight into a level.
  const roundParam = Number(params.get('round'));
  if (roundParam >= 1 && roundParam <= ROUNDS_META.length) {
    const chart = Math.max(0, Math.min(7, Number(params.get('chart')) || 0));
    startRound(roundParam, chart);
  }

  const STEP_MS = 1000 / 60;
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const ms = Math.min(250, Math.max(0, now - last));
    last = now;
    acc += ms;
    const { input: inp, menu } = inputApi.read();
    if (menu.any) audio.unlock();
    handleMenu(menu);
    let first = true;
    while (acc >= STEP_MS) {
      let stepIn = first ? inp : { ...inp, interactPressed: false, throwPressed: false, selectTool: null };
      if (suppressInput) { stepIn = { ...stepIn, interactPressed: false, throwPressed: false, selectTool: null }; suppressInput = false; }
      first = false;
      update(STEP_MS / 1000, stepIn);
      acc -= STEP_MS;
    }
    if (first) {
      if (suppressInput) suppressInput = false;
      else update(0, inp);
    }
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  void W; void H; void bankVersusCarryPrice; void coolsToPercent; void forecastNextFacing; void footfallMaskedByRain; void lureBeliefPercent; void alarmConsequence; void priceLine;
}
