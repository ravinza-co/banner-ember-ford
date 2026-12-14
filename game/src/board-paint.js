// Painted dusk board: ember ford, chunky units, labelled ranges.
import { COLS, ROWS, MAP } from './roster.js';
import { moveRange, attackTiles, targetsInRange, previewDamage, unitById } from './battle-engine.js';

export const TILE = 78, BX = 36, BY = 118;
export const tilePx = (x, y) => ({ px: BX + x * TILE, py: BY + y * TILE });
const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) % 100 / 100;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function chip(ctx, cx, cy, text, bg, fg = '#fff', size = 17) {
  ctx.font = `bold ${size}px "Trebuchet MS", sans-serif`;
  const w = ctx.measureText(text).width + 18;
  rr(ctx, cx - w / 2, cy - size * 0.85, w, size * 1.7, size * 0.8);
  ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.stroke();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 1);
  return w;
}
export { chip };

function paintTile(ctx, x, y, t) {
  const { px, py } = tilePx(x, y), k = MAP[y][x], h = hash(x, y);
  const grass = ['#5d8f4e', '#639653', '#57884a', '#6a9c57'][(x + y) % 4];
  ctx.fillStyle = k === '~' || k === 'B' ? '#2e7f96' : grass;
  ctx.fillRect(px, py, TILE, TILE);
  if (k === '~' || k === 'B') {
    ctx.strokeStyle = 'rgba(190,240,255,.55)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 24 + Math.sin(t * 2 + x + i) * 2;
      ctx.beginPath(); ctx.moveTo(px + 8, wy);
      ctx.quadraticCurveTo(px + TILE / 2, wy - 7, px + TILE - 8, wy); ctx.stroke();
    }
    if (k === 'B') { // stepping stones of the ford
      ctx.fillStyle = '#9aa3a8';
      for (const [ox, oy, r] of [[22, 26, 13], [52, 44, 15], [30, 60, 11]]) {
        ctx.beginPath(); ctx.ellipse(px + ox, py + oy, r, r * 0.62, 0, 0, 7); ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,220,.16)';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 8 + h * 60, py + 10 + i * 18, 9, 3);
  }
  if (k === 'f') { // pine trees = cover
    for (const [ox, oy, s] of [[24, 52, 1], [54, 46, 0.8]]) {
      ctx.fillStyle = '#5a3d22'; ctx.fillRect(px + ox - 3, py + oy, 6, 12);
      ctx.fillStyle = '#245c38';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(px + ox - (20 - i * 5) * s, py + oy + 4 - i * 13 * s);
        ctx.lineTo(px + ox + (20 - i * 5) * s, py + oy + 4 - i * 13 * s);
        ctx.lineTo(px + ox, py + oy - 22 * s - i * 13 * s);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  if (k === 'h') {
    ctx.fillStyle = '#8fae5f';
    ctx.beginPath(); ctx.ellipse(px + 39, py + 52, 34, 20, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(60,90,40,.6)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(px + 39, py + 52, 22, 12, 0, Math.PI, 0); ctx.stroke();
  }
  if (k === '#') {
    ctx.fillStyle = '#7d838c';
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 66); ctx.lineTo(px + 24, py + 26); ctx.lineTo(px + 46, py + 14);
    ctx.lineTo(px + 66, py + 34); ctx.lineTo(px + 68, py + 66); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.moveTo(px + 24, py + 26); ctx.lineTo(px + 46, py + 14);
    ctx.lineTo(px + 52, py + 40); ctx.lineTo(px + 34, py + 44); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20,40,25,.35)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function paintBanner(ctx, x, y, color, t) {
  const { px, py } = tilePx(x, y);
  const cx = px + TILE - 14, top = py + 4;
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, top + 52); ctx.stroke();
  const wave = Math.sin(t * 3 + x) * 3;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(cx, top + 2); ctx.lineTo(cx - 26, top + 9 + wave);
  ctx.lineTo(cx, top + 18); ctx.closePath(); ctx.fill();
}

function paintWeapon(ctx, u, cx, cy) {
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  const hx = cx + 20, hy = cy + 4;
  if (u.weapon === 'sword') {
    ctx.strokeStyle = '#dfe6ee'; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 16, hy - 22); ctx.stroke();
    ctx.strokeStyle = '#8a6a2a'; ctx.beginPath(); ctx.moveTo(hx - 5, hy + 3); ctx.lineTo(hx + 6, hy - 6); ctx.stroke();
  } else if (u.weapon === 'axe') {
    ctx.strokeStyle = '#6b4423'; ctx.beginPath(); ctx.moveTo(hx, hy + 8); ctx.lineTo(hx + 10, hy - 18); ctx.stroke();
    ctx.fillStyle = '#c8d2dc'; ctx.beginPath();
    ctx.moveTo(hx + 10, hy - 20); ctx.arc(hx + 10, hy - 12, 11, -1.4, 1.2); ctx.closePath(); ctx.fill();
  } else if (u.weapon === 'bow') {
    ctx.strokeStyle = '#7a4b22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(hx + 2, hy - 6, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#f5ecd2'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hx + 8, hy - 22); ctx.lineTo(hx + 8, hy + 10); ctx.stroke();
  } else if (u.weapon === 'staff') {
    ctx.strokeStyle = '#5a3d22'; ctx.beginPath(); ctx.moveTo(hx, hy + 14); ctx.lineTo(hx + 6, hy - 24); ctx.stroke();
    ctx.fillStyle = u.side === 'hero' ? '#ffb35e' : '#7ee0c3';
    ctx.beginPath(); ctx.arc(hx + 7, hy - 27, 7, 0, 7); ctx.fill();
  } else if (u.weapon === 'spear') {
    ctx.strokeStyle = '#6b4423'; ctx.beginPath(); ctx.moveTo(hx - 4, hy + 16); ctx.lineTo(hx + 12, hy - 24); ctx.stroke();
    ctx.fillStyle = '#dfe6ee'; ctx.beginPath();
    ctx.moveTo(hx + 12, hy - 30); ctx.lineTo(hx + 18, hy - 18); ctx.lineTo(hx + 7, hy - 19); ctx.closePath(); ctx.fill();
  } else { // club / mace
    ctx.strokeStyle = '#6b4423'; ctx.beginPath(); ctx.moveTo(hx, hy + 8); ctx.lineTo(hx + 10, hy - 14); ctx.stroke();
    ctx.fillStyle = '#9aa3a8'; ctx.beginPath(); ctx.arc(hx + 12, hy - 17, 8, 0, 7); ctx.fill();
  }
}

export function paintUnit(ctx, u, t, opts = {}) {
  const { px, py } = tilePx(u.x, u.y);
  const cx = px + TILE / 2, bob = opts.active ? Math.sin(t * 5) * 2.5 : Math.sin(t * 2 + u.x) * 1.2;
  const cy = py + 44 + bob;
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath(); ctx.ellipse(cx, py + 68, 24, 7, 0, 0, 7); ctx.fill();
  if (opts.active) {
    ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx, py + 68, 30 + Math.sin(t * 5) * 2, 10, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffd75e';
    const ay = py + 2 + Math.sin(t * 5) * 3;
    ctx.beginPath(); ctx.moveTo(cx - 10, ay); ctx.lineTo(cx + 10, ay); ctx.lineTo(cx, ay + 13);
    ctx.closePath(); ctx.fill();
  }
  // chunky body + head
  ctx.globalAlpha = opts.dim ? 0.55 : 1;
  rr(ctx, cx - 19, cy - 12, 38, 34, 12); ctx.fillStyle = u.color; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.stroke();
  rr(ctx, cx - 19, cy + 8, 38, 9, 4); ctx.fillStyle = u.trim; ctx.fill();
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(cx, cy - 22, 14, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.stroke();
  // helm / hood arc in trim colour
  ctx.fillStyle = u.trim; ctx.beginPath(); ctx.arc(cx, cy - 24, 14, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillStyle = '#26221e';
  ctx.beginPath(); ctx.arc(cx - 5, cy - 21, 2.2, 0, 7); ctx.arc(cx + 5, cy - 21, 2.2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#26221e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy - 16, 5, 0.25, Math.PI - 0.25); ctx.stroke();
  paintWeapon(ctx, u, cx, cy);
  ctx.globalAlpha = 1;
  // HP bar + number
  const bw = 52, bx = cx - bw / 2, by = py + TILE - 13;
  rr(ctx, bx, by, bw, 10, 5); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fill();
  const frac = Math.max(0, u.hp / u.maxHp);
  rr(ctx, bx + 1, by + 1, (bw - 2) * frac, 8, 4);
  ctx.fillStyle = frac > 0.5 ? '#57d977' : frac > 0.25 ? '#ffc93e' : '#ff5a4e'; ctx.fill();
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 3;
  const hpText = `${u.name} ${u.hp}`;
  ctx.strokeText(hpText, cx, by - 4); ctx.fillText(hpText, cx, by - 4);
}

export function paintBoard(ctx, state, view, t) {
  // dusk backdrop + board frame
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#3a3f63'); grad.addColorStop(0.35, '#7a5a52'); grad.addColorStop(1, '#2e4a3a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 720);
  rr(ctx, BX - 8, BY - 8, COLS * TILE + 16, ROWS * TILE + 16, 14);
  ctx.fillStyle = '#4a3220'; ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) paintTile(ctx, x, y, t);
  paintBanner(ctx, 4, 3, '#3f7fd9', t);
  paintBanner(ctx, 5, 3, '#c93b3b', t);

  const active = unitById(state, state.activeId);
  const showRanges = active && active.side === 'hero' && state.phase === 'hero' && !view.hideRanges;
  if (showRanges && !state.moved) {
    for (const [k, cost] of moveRange(state, active)) {
      const [x, y] = k.split(',').map(Number), { px, py } = tilePx(x, y);
      ctx.fillStyle = 'rgba(45,125,255,.55)'; ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = 'rgba(190,225,255,.9)'; ctx.lineWidth = 2;
      ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
      ctx.font = 'bold 15px "Trebuchet MS", sans-serif'; ctx.textAlign = 'left';
      ctx.fillStyle = '#eaf5ff'; ctx.fillText(String(cost), px + 8, py + 20);
    }
  }
  if (showRanges && !state.acted) {
    for (const { x, y } of attackTiles(state, active)) {
      const { px, py } = tilePx(x, y);
      ctx.fillStyle = 'rgba(255,70,50,.20)'; ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
    for (const target of targetsInRange(state, active)) {
      const { px, py } = tilePx(target.x, target.y);
      ctx.strokeStyle = '#ff4632'; ctx.lineWidth = 4;
      ctx.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
    }
  }
  if (view.hover) {
    const { px, py } = tilePx(view.hover.x, view.hover.y);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
  // intent target markers: dashed line enemy -> intended hero
  for (const e of state.units.filter(u => u.alive && u.side === 'enemy' && u.intent?.targetId)) {
    const hero = unitById(state, e.intent.targetId);
    if (!hero?.alive) continue;
    const a = tilePx(e.x, e.y), b = tilePx(hero.x, hero.y);
    ctx.strokeStyle = 'rgba(255,70,50,.55)'; ctx.lineWidth = 3; ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.moveTo(a.px + 39, a.py + 30); ctx.lineTo(b.px + 39, b.py + 30); ctx.stroke();
    ctx.setLineDash([]);
  }
  const sorted = [...state.units].filter(u => u.alive).sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    paintUnit(ctx, u, t, { active: u.id === state.activeId,
      dim: state.queue.indexOf(u.id) === -1 && state.phase !== 'won' });
  }
  // enemy intent banners above heads (clamped inside the board)
  const clampX = cx => Math.max(BX + 78, Math.min(BX + COLS * TILE - 78, cx));
  for (const e of sorted.filter(u => u.side === 'enemy' && u.intent)) {
    const { px, py } = tilePx(e.x, e.y);
    chip(ctx, clampX(px + TILE / 2), py - 8, `⚔ ${e.intent.label}`, 'rgba(140,25,18,.94)', '#ffe9d6', 15);
  }
  // damage chips on attackable targets, drawn last so nothing hides them
  if (showRanges && !state.acted) {
    for (const target of targetsInRange(state, active)) {
      const { px, py } = tilePx(target.x, target.y);
      const p = previewDamage(state, active, target);
      chip(ctx, clampX(px + 24), py + 16, `-${p.dmg}${p.kills ? ' KO!' : ''}`, '#ff8a00', '#fff', 18);
    }
  }
  // range labels pinned to the active hero
  if (showRanges) {
    const { px, py } = tilePx(active.x, active.y);
    if (!state.moved) chip(ctx, clampX(px + TILE / 2), py - 14, `MOVE ${active.move}`, '#1d5fb8', '#fff', 17);
    else if (!state.acted) chip(ctx, clampX(px + TILE / 2), py - 14, `RANGE ${active.range}`, '#c92a1e', '#fff', 17);
  }
  // damage floaters
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const { px, py } = tilePx(f.x, f.y);
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.65)';
    ctx.fillStyle = f.kind === 'heal' ? '#6dffa0' : f.kind === 'down' ? '#ffd75e' : '#ff7a5e';
    ctx.strokeText(f.text, px + 39, py + 22); ctx.fillText(f.text, px + 39, py + 22);
  }
  // ember motes drifting over the ford
  ctx.fillStyle = 'rgba(255,180,90,.8)';
  for (let i = 0; i < 26; i++) {
    const ex = (hash(i, 7) * 1280 + t * 18 * (0.4 + hash(i, 3))) % 1280;
    const ey = 640 - ((hash(i, 11) * 560 + t * 26) % 560);
    ctx.beginPath(); ctx.arc(ex, ey, 2.2, 0, 7); ctx.fill();
  }
}
