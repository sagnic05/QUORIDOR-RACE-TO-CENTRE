import * as E from './engine.js';
const CL = ['#4aa3ff', '#ff5c7a', '#ffc857', '#7cf29a'];
export function miniBoard(g, marks = []) {
  let s = '<svg viewBox="0 0 270 270" class="mini">';
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) s += `<rect x="${c * 30 + 1}" y="${r * 30 + 1}" width="28" height="28" rx="4" fill="${r === 4 && c === 4 ? '#2a5f8f' : '#1a2347'}"${r === 4 && c === 4 ? ' class="cglow"' : ''}/>`;
  const wall = (o, r, c, col, cls = 'w') => o === 'h' ? `<rect class="${cls}" x="${c * 30 + 1}" y="${(r + 1) * 30 - 2}" width="58" height="4" rx="2" fill="${col}"/>` : `<rect class="${cls}" x="${(c + 1) * 30 - 2}" y="${r * 30 + 1}" width="4" height="58" rx="2" fill="${col}"/>`;
  for (const k of g.h) s += wall('h', ...k.split(',').map(Number), '#e8c26a');
  for (const k of g.v) s += wall('v', ...k.split(',').map(Number), '#e8c26a');
  for (const m of marks) s += m[0] === 'c' ? `<circle class="pulse" cx="${m[2] * 30 + 15}" cy="${m[1] * 30 + 15}" r="6" fill="${m[3] || '#3de0ff'}"/>` : wall(m[1], m[2], m[3], m[4] || '#ff5060', 'x');
  g.players.forEach((p, i) => s += `<circle class="pw" style="animation-delay:${i * .4}s" cx="${p.c * 30 + 15}" cy="${p.r * 30 + 15}" r="10" fill="${CL[i]}"/>`);
  return s + '</svg>';
}
const mk = (np, f) => { const g = E.newGame(np); f(g); return g; };
export const STEPS = [
  ['1. Objective', 'Be the first pawn to step onto the glowing centre cell. The game ends instantly.', mk(4, () => {}), [['c', 4, 4, '#e8c26a']]],
  ['2. Movement', 'Move one cell up, down, left or right. No diagonals, and never through walls.', mk(2, g => { g.players[0].r = 4; g.players[0].c = 2; }), [['c', 3, 2], ['c', 5, 2], ['c', 4, 1], ['c', 4, 3]]],
  ['3. Jumping', 'Jump over an adjacent pawn. If a wall or the edge blocks the straight jump, step diagonally instead.', mk(2, g => { g.players[0].r = 2; g.players[0].c = 2; g.players[1].r = 3; g.players[1].c = 2; g.h.add('3,2'); }), [['c', 3, 1], ['c', 3, 3]]],
  ['4. Walls', 'Spend a wall to block two cell edges. Pick horizontal or vertical (R), then click a slot between cells.', mk(2, g => { g.h.add('3,3'); g.v.add('5,5'); }), [['w', 'h', 2, 3, '#3ddc84']]],
  ['5. Strategic blocking', 'Wall the leader to force a long detour, but walls are limited.', mk(2, g => { g.players[1].r = 5; g.players[1].c = 4; g.h.add('4,3'); g.h.add('4,4'); }), []],
  ['6. Path protection', 'You may never completely seal anyone off. Illegal walls (red) are rejected and cost nothing.', mk(2, g => { g.players[0].r = 0; g.players[0].c = 0; g.h.add('0,0'); }), [['w', 'v', 0, 0, '#ff5060']]],
  ['7. Win!', 'Reach the centre first. Every step counts.', mk(2, g => { g.players[0].r = 3; g.players[0].c = 4; }), [['c', 4, 4, '#e8c26a']]],
];
export function initTutorial(el, onPlay) {
  let i = 0;
  const draw = () => {
    const [t, d, g, m] = STEPS[i];
    el.innerHTML = `<div class="tut">${miniBoard(g, m)}<div><h3>${t}</h3><p>${d}</p><button class="btn sm ghost" id="tp">Back</button><button class="btn sm" id="tn">${i === STEPS.length - 1 ? 'Play' : 'Next'}</button></div></div>`;
    el.querySelector('#tp').onclick = () => { i = Math.max(0, i - 1); draw(); };
    el.querySelector('#tn').onclick = () => { if (i === STEPS.length - 1) { i = 0; draw(); onPlay(); } else { i++; draw(); } };
  };
  draw();
}
