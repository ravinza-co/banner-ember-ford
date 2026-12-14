// Banner at Ember Ford — pure battle engine (no DOM).
// Initiative turn order, terrain-cost movement, labelled ranges,
// damage preview with cover + flank, counterattacks, heal, win/lose.
import { COLS, ROWS, HEROES, ENEMIES, terrainAt, tileKey, makeRng } from './roster.js';
import { planEnemyIntent } from './enemy-intent.js';

export function createBattle(seed = 7) {
  const units = [
    ...HEROES.map(u => ({ ...u, side: 'hero', maxHp: u.hp, alive: true })),
    ...ENEMIES.map(u => ({ ...u, side: 'enemy', maxHp: u.hp, alive: true })),
  ];
  const state = {
    units, rng: makeRng(seed), round: 1, phase: 'hero', // hero|enemy|won|lost
    queue: [], activeId: null, moved: false, acted: false,
    log: ['Hold the ford! Defeat Capt. Vex and her raiders.'],
    floaters: [], lastHit: null, kills: 0, heals: 0,
  };
  startRound(state);
  return state;
}

export const unitById = (s, id) => s.units.find(u => u.id === id);
export const alive = (s, side) => s.units.filter(u => u.alive && (!side || u.side === side));
export const unitAt = (s, x, y) => s.units.find(u => u.alive && u.x === x && u.y === y);
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function startRound(state) {
  state.queue = alive(state)
    .sort((a, b) => b.speed - a.speed || (a.side === 'hero' ? -1 : 1))
    .map(u => u.id);
  advance(state);
}

function advance(state) {
  if (checkEnd(state)) return;
  while (state.queue.length && !unitById(state, state.queue[0]).alive) state.queue.shift();
  if (!state.queue.length) {
    state.round += 1;
    state.log.push(`— Round ${state.round} —`);
    startRound(state);
    return;
  }
  state.activeId = state.queue[0];
  state.moved = false; state.acted = false;
  const u = unitById(state, state.activeId);
  state.phase = u.side;
  refreshIntents(state);
}

export function refreshIntents(state) {
  for (const e of alive(state, 'enemy')) e.intent = planEnemyIntent(state, e);
}

function checkEnd(state) {
  if (!alive(state, 'enemy').length) { state.phase = 'won'; return true; }
  if (!alive(state, 'hero').length) { state.phase = 'lost'; return true; }
  return false;
}

// Dijkstra over terrain costs; occupied tiles block, allies passable.
export function moveRange(state, unit) {
  const best = new Map([[tileKey(unit.x, unit.y), 0]]);
  const open = [{ x: unit.x, y: unit.y, c: 0 }];
  while (open.length) {
    open.sort((a, b) => a.c - b.c);
    const cur = open.shift();
    if (cur.c > best.get(tileKey(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy, t = terrainAt(x, y);
      if (!t || !isFinite(t.cost)) continue;
      const occ = unitAt(state, x, y);
      if (occ && occ.side !== unit.side) continue;
      const c = cur.c + t.cost;
      if (c > unit.move) continue;
      if (c < (best.get(tileKey(x, y)) ?? Infinity)) {
        best.set(tileKey(x, y), c); open.push({ x, y, c });
      }
    }
  }
  // Cannot stop on another unit's tile.
  for (const [k] of best) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(state, x, y);
    if (occ && occ.id !== unit.id) best.delete(k);
  }
  return best; // Map "x,y" -> cost
}

export function attackTiles(state, unit, from = unit) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - from.x) + Math.abs(y - from.y);
    if (d >= 1 && d <= unit.range) tiles.push({ x, y });
  }
  return tiles;
}

export function targetsInRange(state, unit, from = unit) {
  return alive(state, unit.side === 'hero' ? 'enemy' : 'hero')
    .filter(t => { const d = dist(from, t); return d >= 1 && d <= unit.range; });
}

// Damage preview: base − cover + flank (ally beside target) ± high ground.
export function previewDamage(state, attacker, target, from = attacker) {
  const cover = terrainAt(target.x, target.y)?.cover || 0;
  const flank = alive(state, attacker.side)
    .some(a => a.id !== attacker.id && dist(a, target) === 1) ? 2 : 0;
  const high = (terrainAt(from.x, from.y)?.name === 'Hill') ? 1 : 0;
  const dmg = Math.max(1, attacker.dmg - cover + flank + high);
  const counter = target.alive && dist(target, from) <= target.range
    ? Math.max(1, Math.floor(target.dmg / 2) - (terrainAt(from.x, from.y)?.cover || 0))
    : 0;
  return { dmg, cover, flank, high, counter, kills: dmg >= target.hp };
}

export function moveUnit(state, unit, x, y) {
  if (state.activeId !== unit.id || state.moved) return false;
  if (!moveRange(state, unit).has(tileKey(x, y))) return false;
  unit.x = x; unit.y = y; state.moved = true;
  refreshIntents(state);
  return true;
}

function applyDamage(state, target, dmg, label) {
  target.hp -= dmg;
  state.floaters.push({ x: target.x, y: target.y, text: `-${dmg}`, kind: 'dmg' });
  state.log.push(`${label} hits ${target.name} for ${dmg}.`);
  if (target.hp <= 0 && target.alive) {
    target.hp = 0; target.alive = false;
    state.floaters.push({ x: target.x, y: target.y, text: 'DOWN!', kind: 'down' });
    state.log.push(`${target.name} is down!`);
    if (target.side === 'enemy') state.kills += 1;
  }
}

export function attack(state, attacker, target) {
  if (state.activeId !== attacker.id || state.acted) return false;
  if (!targetsInRange(state, attacker).includes(target)) return false;
  const p = previewDamage(state, attacker, target);
  state.lastHit = { fromId: attacker.id, toId: target.id, dmg: p.dmg, counter: p.counter };
  applyDamage(state, target, p.dmg, attacker.name);
  if (target.alive && p.counter > 0) applyDamage(state, attacker, p.counter, `${target.name} counters —`);
  state.acted = true;
  endTurn(state);
  return true;
}

export function healAlly(state, cleric, ally) {
  if (!cleric.heal || state.activeId !== cleric.id || state.acted) return false;
  if (ally.side !== 'hero' || !ally.alive || dist(cleric, ally) > cleric.range) return false;
  const amount = Math.min(cleric.heal, ally.maxHp - ally.hp);
  ally.hp += amount; state.heals += 1;
  state.floaters.push({ x: ally.x, y: ally.y, text: `+${amount}`, kind: 'heal' });
  state.log.push(`${cleric.name} heals ${ally.name} +${amount}.`);
  state.acted = true;
  endTurn(state);
  return true;
}

export function waitTurn(state) {
  const u = unitById(state, state.activeId);
  if (u) state.log.push(`${u.name} waits.`);
  endTurn(state);
}

export function endTurn(state) {
  state.queue.shift();
  state.floaters = state.floaters.slice(-6);
  advance(state);
}

// One enemy activation: follow its telegraphed intent.
export function enemyAct(state) {
  const e = unitById(state, state.activeId);
  if (!e || e.side !== 'enemy' || state.phase !== 'enemy') return false;
  const intent = e.intent || planEnemyIntent(state, e);
  if (intent.moveTo) { e.x = intent.moveTo.x; e.y = intent.moveTo.y; state.moved = true; }
  const target = intent.targetId ? unitById(state, intent.targetId) : null;
  if (target && target.alive && targetsInRange(state, e).includes(target)) {
    return attack(state, e, target);
  }
  state.log.push(`${e.name} advances on the ford.`);
  endTurn(state);
  return true;
}
