// Banner at Ember Ford — main loop and input.
// Click blue tile to move, red target to attack; Mina clicks an ally to
// heal. Space = wait, R = restart. Enemy turns play out their intent.
import {
  createBattle, unitById, unitAt, moveUnit, attack, healAlly, waitTurn,
  enemyAct, targetsInRange,
} from './battle-engine.js';
import { paintBoard, TILE, BX, BY } from './board-paint.js';
import { paintTurnStrip, paintSidePanel, paintEndScreen, previewTarget, BUTTONS } from './hud-panels.js';
import { stageShot } from './shots.js';
import { sound } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const staged = params.has('shot') ? stageShot(params.get('shot')) : null;

let state = staged ? staged.state : createBattle((Date.now() % 2147483647) || 7);
let hover = null;
let enemyTimer = 0;
let lastPhase = state.phase;

function restart() {
  state = createBattle((Date.now() % 2147483647) || 7);
  hover = null; enemyTimer = 0;
}

function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * 1280 / r.width, y: (ev.clientY - r.top) * 720 / r.height };
}
function tileFromPos(p) {
  const x = Math.floor((p.x - BX) / TILE), y = Math.floor((p.y - BY) / TILE);
  return (x >= 0 && x < 10 && y >= 0 && y < 7) ? { x, y } : null;
}

canvas.addEventListener('mousemove', ev => { hover = tileFromPos(canvasPos(ev)); });
canvas.addEventListener('click', ev => {
  const p = canvasPos(ev);
  for (const b of BUTTONS) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (b.id === 'restart') { restart(); sound.select(); }
      if (b.id === 'wait' && state.phase === 'hero') { waitTurn(state); sound.select(); }
      return;
    }
  }
  if (state.phase !== 'hero') return;
  const tile = tileFromPos(p); if (!tile) return;
  const active = unitById(state, state.activeId);
  const clicked = unitAt(state, tile.x, tile.y);
  if (clicked && clicked.side === 'enemy' && targetsInRange(state, active).includes(clicked)) {
    if (active.weapon === 'bow') sound.bow(); else sound.hit();
    attack(state, active, clicked);
    if (state.phase === 'won') sound.win();
    return;
  }
  if (clicked && clicked.side === 'hero' && active.heal && clicked.id !== active.id
      && clicked.hp < clicked.maxHp) {
    if (healAlly(state, active, clicked)) sound.heal();
    return;
  }
  if (moveUnit(state, active, tile.x, tile.y)) sound.move();
});

window.addEventListener('keydown', ev => {
  if (ev.code === 'Space') {
    ev.preventDefault();
    if (state.phase === 'hero') { waitTurn(state); sound.select(); }
  }
  if (ev.key === 'r' || ev.key === 'R') restart();
});

let start = performance.now();
function frame(now) {
  const t = (now - start) / 1000;
  // Enemy activations resolve one by one so intent reads clearly.
  if (!staged && state.phase === 'enemy') {
    enemyTimer += 1;
    if (enemyTimer > 55) {
      enemyTimer = 0;
      const before = state.kills;
      enemyAct(state);
      sound.hit();
      if (state.kills > before) sound.down();
    }
  } else enemyTimer = 0;
  if (state.phase !== lastPhase) {
    if (state.phase === 'won') sound.win();
    if (state.phase === 'lost') sound.lose();
    lastPhase = state.phase;
  }
  const preview = staged?.preview || previewTarget(state, hover);
  paintBoard(ctx, state, { hover: staged ? null : hover, hideRanges: staged?.hideRanges }, t);
  paintTurnStrip(ctx, state, t);
  paintSidePanel(ctx, state, { preview });
  paintEndScreen(ctx, state, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
