import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createBattle, unitById, moveRange, attackTiles, targetsInRange,
  previewDamage, moveUnit, attack, healAlly, waitTurn, enemyAct, alive,
} from '../game/src/battle-engine.js';
import { stageShot } from '../game/src/shots.js';
import { terrainAt } from '../game/src/roster.js';

test('turn order is initiative-sorted, hero wins ties', () => {
  const s = createBattle(7);
  assert.equal(s.activeId, 'sella'); // speed 9, hero before Wren
  const speeds = s.queue.map(id => unitById(s, id).speed);
  assert.deepEqual(speeds, [...speeds].sort((a, b) => b - a));
  assert.equal(s.queue.length, 9);
});

test('move range respects terrain cost and blocked rock', () => {
  const s = createBattle(7);
  const sella = unitById(s, 'sella'); // at 0,2 move 3
  const range = moveRange(s, sella);
  assert.ok(range.has('0,2'));
  assert.ok(range.has('3,2')); // 3 meadow steps
  assert.ok(!range.has('4,2')); // river cost 2 pushes it past 3
  const bram = unitById(s, 'bram');
  assert.ok(!moveRange(s, bram).has('1,5')); // Mina stands there
  assert.equal(terrainAt(8, 1).name, 'Rock');
});

test('attack tiles and targets use Manhattan range', () => {
  const s = createBattle(7);
  const sella = unitById(s, 'sella'); // range 3
  assert.ok(attackTiles(s, sella).some(t => t.x === 3 && t.y === 2));
  assert.ok(!attackTiles(s, sella).some(t => t.x === 4 && t.y === 2));
  assert.equal(targetsInRange(s, sella).length, 0); // raiders still far
});

test('damage preview: cover, flank, counter, KO flag', () => {
  const { state, preview } = stageShot('attack');
  const ivo = unitById(state, 'ivo');
  const p = previewDamage(state, ivo, preview); // Ghor, Bram beside him
  assert.equal(p.flank, 2);
  assert.equal(p.dmg, ivo.dmg + 2 - p.cover);
  assert.equal(p.kills, p.dmg >= preview.hp);
});

test('move then attack ends the turn and advances the queue', () => {
  const { state, preview } = stageShot('attack');
  const before = state.queue.length;
  assert.equal(attack(state, unitById(state, 'ivo'), preview), true);
  assert.equal(state.queue.length, before - 1);
  assert.notEqual(state.activeId, 'ivo');
});

test('illegal moves and out-of-range attacks are refused', () => {
  const s = createBattle(7);
  const sella = unitById(s, 'sella');
  assert.equal(moveUnit(s, sella, 9, 6), false);
  assert.equal(attack(s, sella, unitById(s, 'vex')), false);
  assert.equal(s.activeId, 'sella'); // turn not consumed
});

test('Mina heals an ally in range, capped at max HP', () => {
  const s = createBattle(7);
  s.queue = ['mina', 'bram']; s.activeId = 'mina'; s.phase = 'hero';
  const bram = unitById(s, 'bram'); bram.hp = 20;
  assert.equal(healAlly(s, unitById(s, 'mina'), bram), true);
  assert.equal(bram.hp, 24);
  assert.equal(s.heals, 1);
});

test('every enemy telegraphs an intent with a label', () => {
  const s = createBattle(7);
  for (const e of alive(s, 'enemy')) {
    assert.ok(e.intent, e.id);
    assert.ok(e.intent.label.length > 2);
  }
  const { state } = stageShot('intent');
  const vex = unitById(state, 'vex');
  assert.equal(vex.intent.targetId, 'mina'); // Bram has banner cover, Mina does not
  assert.ok(vex.intent.dmg >= 8);
});

test('enemy activation follows its intent and can damage a hero', () => {
  const { state } = stageShot('intent');
  // Hand the turn to Vex.
  state.queue = ['vex', 'bram']; state.activeId = 'vex'; state.phase = 'enemy';
  const minaHp = unitById(state, 'mina').hp;
  assert.equal(enemyAct(state), true);
  assert.ok(unitById(state, 'mina').hp < minaHp);
});

test('full auto-battle terminates in a win or a loss', () => {
  const s = createBattle(11);
  let guard = 0;
  while (s.phase !== 'won' && s.phase !== 'lost' && guard++ < 600) {
    const active = unitById(s, s.activeId);
    if (active.side === 'enemy') { enemyAct(s); continue; }
    const targets = targetsInRange(s, active);
    if (targets.length) { attack(s, active, targets[0]); continue; }
    // Advance toward nearest enemy, else wait.
    const foes = alive(s, 'enemy');
    let best = null, bestD = Infinity;
    for (const k of moveRange(s, active).keys()) {
      const [x, y] = k.split(',').map(Number);
      const d = Math.min(...foes.map(f => Math.abs(f.x - x) + Math.abs(f.y - y)));
      if (d < bestD) { bestD = d; best = { x, y }; }
    }
    if (best && (best.x !== active.x || best.y !== active.y)) {
      moveUnit(s, active, best.x, best.y);
      const t2 = targetsInRange(s, active);
      if (t2.length) { attack(s, active, t2[0]); continue; }
    }
    waitTurn(s);
  }
  assert.ok(s.phase === 'won' || s.phase === 'lost', `phase=${s.phase} guard=${guard}`);
  assert.ok(s.round >= 2);
});

test('staged shots are valid battle states', () => {
  for (const name of ['move', 'attack', 'intent', 'victory']) {
    const shot = stageShot(name);
    assert.ok(shot && shot.state.units.length === 9, name);
  }
  assert.equal(stageShot('victory').state.phase, 'won');
  assert.equal(stageShot('nope'), null);
});
