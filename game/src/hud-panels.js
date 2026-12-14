// HUD: turn-order strip, enemy-intent panel, objective pills, end screens.
import { unitById, alive, previewDamage, targetsInRange } from './battle-engine.js';
import { chip } from './board-paint.js';

export const BUTTONS = [
  { id: 'wait', label: 'WAIT  (Space)', x: 852, y: 614, w: 178, h: 46 },
  { id: 'restart', label: 'RESTART  (R)', x: 1046, y: 614, w: 178, h: 46 },
];
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(ctx, s, x, y, size = 17, color = '#fff', align = 'left', bold = true) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px "Trebuchet MS", sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export function paintTurnStrip(ctx, state, t) {
  rr(ctx, 28, 14, 1224, 88, 16); ctx.fillStyle = 'rgba(24,28,48,.88)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,215,94,.5)'; ctx.stroke();
  text(ctx, 'TURN ORDER', 48, 48, 17, '#ffd75e');
  text(ctx, `Round ${state.round}`, 48, 78, 24, '#fff');
  const order = [...state.queue];
  order.forEach((id, i) => {
    const u = unitById(state, id); if (!u) return;
    const cx = 238 + i * 104, cy = 58, active = i === 0;
    if (active) { rr(ctx, cx - 48, 22, 96, 72, 14); ctx.fillStyle = 'rgba(255,215,94,.22)'; ctx.fill(); }
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(cx - 24, cy - 6, 19, 0, 7); ctx.fill();
    ctx.lineWidth = active ? 4 : 2; ctx.strokeStyle = active ? '#ffd75e' : 'rgba(255,255,255,.5)'; ctx.stroke();
    ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(cx - 24, cy - 12, 10, 0, 7); ctx.fill();
    ctx.fillStyle = u.trim; ctx.beginPath(); ctx.arc(cx - 24, cy - 14, 10, Math.PI, 0); ctx.fill();
    text(ctx, u.name.replace('Capt. ', ''), cx + 2, cy - 2, 16, active ? '#ffd75e' : '#fff');
    text(ctx, `HP ${u.hp}`, cx + 2, cy + 18, 14, u.side === 'hero' ? '#9fd0ff' : '#ff9d8a');
    if (i < order.length - 1) text(ctx, '›', cx + 50, cy + 4, 26, 'rgba(255,255,255,.55)', 'center');
    if (active) chip(ctx, cx, 24, u.side === 'hero' ? 'YOUR MOVE' : 'ENEMY', u.side === 'hero' ? '#1d5fb8' : '#c92a1e', '#fff', 13);
  });
}

export function paintSidePanel(ctx, state, view) {
  const X = 836, W = 408;
  rr(ctx, X, 118, W, 546, 16); ctx.fillStyle = 'rgba(24,28,48,.88)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.stroke();
  text(ctx, '⚑ BANNER AT EMBER FORD', X + 20, 152, 23, '#ffd75e');
  const enemiesLeft = alive(state, 'enemy').length;
  chip(ctx, X + 112, 182, `🎯 Defeat all raiders: ${state.kills}/5`, '#2e6b46', '#fff', 16);
  chip(ctx, X + 318, 182, `Enemies left ${enemiesLeft}`, '#8c1912', '#fff', 16);

  const active = unitById(state, state.activeId);
  if (active) {
    rr(ctx, X + 16, 206, W - 32, 86, 12);
    ctx.fillStyle = active.side === 'hero' ? 'rgba(63,127,217,.30)' : 'rgba(201,59,59,.30)'; ctx.fill();
    text(ctx, `${active.name} — ${active.role}`, X + 32, 238, 22);
    text(ctx, `HP ${active.hp}/${active.maxHp}   MOVE ${active.move}   RANGE ${active.range}   DMG ${active.dmg}${active.heal ? `   HEAL ${active.heal}` : ''}`,
      X + 32, 266, 17, '#ffe9a8');
    text(ctx, active.side === 'hero'
      ? (state.moved ? 'Click a red target to attack, or WAIT.' : 'Click a blue tile to move.')
      : `${active.name} is acting…`, X + 32, 288, 15, '#cfe3ff', 'left', false);
  }

  // Damage preview for hovered / staged target
  const preview = view.preview;
  if (preview && active) {
    const p = previewDamage(state, active, preview);
    rr(ctx, X + 16, 302, W - 32, 64, 12); ctx.fillStyle = 'rgba(255,180,60,.20)'; ctx.fill();
    text(ctx, `⚔ ${active.name} → ${preview.name}: ${p.dmg} dmg${p.kills ? '  KO!' : ''}`, X + 32, 330, 19, '#ffd75e');
    const bits = [];
    if (p.cover) bits.push(`cover −${p.cover}`);
    if (p.flank) bits.push(`flank +${p.flank}`);
    if (p.high) bits.push(`high ground +${p.high}`);
    if (p.counter) bits.push(`counter ${p.counter}`);
    text(ctx, bits.length ? bits.join(' · ') : 'clean hit, no counter', X + 32, 354, 15, '#fff', 'left', false);
  }

  text(ctx, '⚠ ENEMY INTENT — next moves', X + 20, 396, 18, '#ff9d8a');
  let y = 424;
  for (const e of alive(state, 'enemy')) {
    ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(X + 34, y - 6, 11, 0, 7); ctx.fill();
    text(ctx, `${e.name}  ${e.intent ? e.intent.label : ''}`, X + 54, y, 17,
      e.id === state.activeId ? '#ffd75e' : '#fff');
    y += 30;
  }

  text(ctx, 'Battle log', X + 20, y + 4, 15, '#9fb4d8');
  state.log.slice(preview ? -1 : -2).forEach((line, i) =>
    text(ctx, line.slice(0, 46), X + 20, y + 26 + i * 20, 14, 'rgba(255,255,255,.85)', 'left', false));

  for (const b of BUTTONS) {
    rr(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fillStyle = b.id === 'wait' ? '#1d5fb8' : '#4a4f63'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + 30, 17, '#fff', 'center');
  }
  text(ctx, 'Click: move / attack · Mina: click ally to heal', X + W / 2, 690, 14, 'rgba(255,255,255,.75)', 'center', false);
}

export function paintEndScreen(ctx, state, t) {
  if (state.phase !== 'won' && state.phase !== 'lost') return;
  ctx.fillStyle = 'rgba(16,18,34,.72)'; ctx.fillRect(0, 0, 1280, 720);
  const won = state.phase === 'won';
  rr(ctx, 290, 180, 700, 340, 24); ctx.fillStyle = won ? '#274d33' : '#4d2733'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffd75e'; ctx.stroke();
  text(ctx, won ? '🏆 THE FORD HOLDS!' : 'The banner falls…', 640, 268, 46, '#ffd75e', 'center');
  text(ctx, won ? 'Capt. Vex and her raiders are defeated.' : 'Your heroes are down. The ford is lost.',
    640, 312, 22, '#fff', 'center', false);
  const heroesUp = alive(state, 'hero').length;
  chip(ctx, 470, 368, `Rounds ${state.round}`, '#1d5fb8', '#fff', 19);
  chip(ctx, 640, 368, `Heroes standing ${heroesUp}/4`, '#2e6b46', '#fff', 19);
  chip(ctx, 822, 368, `Heals ${state.heals}`, '#9b59d0', '#fff', 19);
  text(ctx, 'Press R or click RESTART to play again', 640, 448, 20, '#ffe9a8', 'center');
}

export function previewTarget(state, hover) {
  const active = unitById(state, state.activeId);
  if (!active || active.side !== 'hero' || !hover) return null;
  return targetsInRange(state, active)
    .find(u => u.x === hover.x && u.y === hover.y) || null;
}
