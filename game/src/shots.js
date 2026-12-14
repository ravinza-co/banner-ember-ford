// Deterministic staged states for screenshots (?shot=move|attack|intent|victory).
// Every shot is a real battle state rendered by the game's own code.
import { createBattle, unitById, refreshIntents } from './battle-engine.js';

function place(state, id, x, y, hp) {
  const u = unitById(state, id); u.x = x; u.y = y;
  if (hp != null) u.hp = hp;
  return u;
}
function setQueue(state, ids) {
  state.queue = ids; state.activeId = ids[0];
  state.phase = unitById(state, ids[0]).side;
  state.moved = false; state.acted = false;
  refreshIntents(state);
}

export function stageShot(name) {
  const state = createBattle(7);
  if (name === 'move') {
    // Opening: Sella (speed 9) acts first — blue MOVE 3 range labelled.
    state.log = ['Sella moves first — blue tiles are her range.'];
    return { state, preview: null };
  }
  if (name === 'attack') {
    // Mid-battle: Ivo in range of Ghor (flanked by Bram) and Pike.
    place(state, 'bram', 7, 2, 19); place(state, 'sella', 3, 1, 15);
    place(state, 'ivo', 5, 3, 13); place(state, 'mina', 3, 5, 14);
    place(state, 'vex', 8, 3, 26); place(state, 'ghor', 6, 2, 12);
    place(state, 'nyx', 9, 1, 13); place(state, 'pike1', 6, 4, 9);
    place(state, 'bow1', 9, 5, 13);
    state.round = 2; state.kills = 0;
    setQueue(state, ['ivo', 'nyx', 'bram', 'pike1', 'ghor', 'sella', 'vex', 'mina', 'bow1']);
    state.moved = true;
    state.log = ['Bram flanks Ghor: +2 damage.', 'Ivo lines up the ember bolt…'];
    return { state, preview: unitById(state, 'ghor') };
  }
  if (name === 'intent') {
    // Round 3 at the banner ford: every raider telegraphs its next hit.
    place(state, 'bram', 5, 3, 14); place(state, 'sella', 2, 2, 11);
    place(state, 'ivo', 3, 4, 9); place(state, 'mina', 4, 5, 16);
    place(state, 'vex', 6, 3, 18); place(state, 'ghor', 6, 2, 7);
    place(state, 'nyx', 8, 2, 13); place(state, 'pike1', 6, 4, 16);
    place(state, 'bow1', 8, 5, 8);
    state.round = 3;
    setQueue(state, ['bram', 'sella', 'vex', 'mina', 'ivo', 'nyx', 'pike1', 'bow1', 'ghor']);
    state.floaters = [{ x: 6, y: 2, text: '-8', kind: 'dmg' }];
    state.log = ['Vex will hit Mina for 9 — Bram has banner cover.', 'Move Mina, or drop Vex first!'];
    return { state, preview: null };
  }
  if (name === 'victory') {
    place(state, 'bram', 6, 3, 11); place(state, 'sella', 4, 2, 15);
    place(state, 'ivo', 5, 4, 6); place(state, 'mina', 5, 5, 16);
    for (const id of ['vex', 'ghor', 'nyx', 'pike1', 'bow1']) {
      const e = unitById(state, id); e.hp = 0; e.alive = false;
    }
    state.round = 5; state.kills = 5; state.heals = 2; state.phase = 'won';
    state.queue = ['bram', 'sella', 'mina', 'ivo']; state.activeId = 'bram';
    state.floaters = [{ x: 7, y: 3, text: 'DOWN!', kind: 'down' }];
    state.log = ['Capt. Vex is down!', 'The banner still flies over Ember Ford.'];
    return { state, preview: null, hideRanges: true };
  }
  return null;
}
