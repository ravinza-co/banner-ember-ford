// Enemy intent: every raider telegraphs its plan before it acts.
// The banner over each enemy (target + damage) is the real AI decision,
// recomputed whenever the board changes — no hidden moves.
import { terrainAt, tileKey } from './roster.js';

// Local helpers (kept cycle-free from battle-engine).
const aliveUnits = (s, side) => s.units.filter(u => u.alive && u.side === side);
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function reachable(state, unit) {
  const best = new Map([[tileKey(unit.x, unit.y), 0]]);
  const open = [{ x: unit.x, y: unit.y, c: 0 }];
  while (open.length) {
    open.sort((a, b) => a.c - b.c);
    const cur = open.shift();
    if (cur.c > best.get(tileKey(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy, t = terrainAt(x, y);
      if (!t || !isFinite(t.cost)) continue;
      const occ = state.units.find(u => u.alive && u.x === x && u.y === y);
      if (occ && occ.side !== unit.side) continue;
      const c = cur.c + t.cost;
      if (c > unit.move) continue;
      if (c < (best.get(tileKey(x, y)) ?? Infinity)) {
        best.set(tileKey(x, y), c); open.push({ x, y, c });
      }
    }
  }
  for (const [k] of best) {
    const [x, y] = k.split(',').map(Number);
    const occ = state.units.find(u => u.alive && u.x === x && u.y === y);
    if (occ && occ.id !== unit.id) best.delete(k);
  }
  return [...best.keys()].map(k => {
    const [x, y] = k.split(',').map(Number); return { x, y };
  });
}

function damageFrom(state, enemy, from, target) {
  const cover = terrainAt(target.x, target.y)?.cover || 0;
  const flank = aliveUnits(state, 'enemy')
    .some(a => a.id !== enemy.id && dist(a, target) === 1) ? 2 : 0;
  return Math.max(1, enemy.dmg - cover + flank);
}

// Pick the (move, target) pair with best damage; prefer finishing blows,
// then weakest hero; otherwise advance toward the nearest hero.
export function planEnemyIntent(state, enemy) {
  const heroes = aliveUnits(state, 'hero');
  if (!heroes.length) return { targetId: null, dmg: 0, moveTo: null, label: '—' };
  let best = null;
  for (const from of reachable(state, enemy)) {
    for (const hero of heroes) {
      const d = dist(from, hero);
      if (d < 1 || d > enemy.range) continue;
      const dmg = damageFrom(state, enemy, from, hero);
      const score = dmg * 10 + (dmg >= hero.hp ? 100 : 0) - hero.hp * 0.1
        - dist(enemy, from) * 0.01;
      if (!best || score > best.score) {
        best = { score, targetId: hero.id, targetName: hero.name, dmg,
          moveTo: (from.x === enemy.x && from.y === enemy.y) ? null : from };
      }
    }
  }
  if (best) {
    best.label = `→ ${best.targetName} ${best.dmg}`;
    return best;
  }
  // No shot this turn: advance to the reachable tile nearest a hero.
  let moveTo = null, bestD = Infinity;
  for (const from of reachable(state, enemy)) {
    const d = Math.min(...heroes.map(h => dist(from, h)));
    if (d < bestD) { bestD = d; moveTo = from; }
  }
  const nearest = heroes.reduce((a, b) => dist(enemy, a) <= dist(enemy, b) ? a : b);
  return { targetId: null, targetName: nearest.name, dmg: 0,
    moveTo: (moveTo && (moveTo.x !== enemy.x || moveTo.y !== enemy.y)) ? moveTo : null,
    label: `advancing → ${nearest.name}` };
}
