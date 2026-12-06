import * as E from './engine.js';
import { chooseAction } from './ai.js';
import { nearestAnchor } from './geometry.js';
import * as O from './online.js';
import { initTutorial, miniBoard } from './tutorial.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Errors are shown on screen (never swallowed silently).
const showErr = m => { const e = $('#err'); e.textContent = 'Error: ' + m; e.style.display = 'block'; console.error(m); };
addEventListener('error', e => showErr(e.message));
addEventListener('unhandledrejection', e => showErr(e.reason?.message || e.reason));
const PAL = ['#4aa3ff', '#ff5c7a', '#ffc857', '#7cf29a'];
let COL = PAL.slice();
const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn('storage unavailable', e); } } };
let set = { sound: true, music: false, vol: .7, anim: 'full', intro: true, theme: 'night', motion: false, ...LS.get('qr.settings', {}) };
let g, cfg = [], mode = 'move', orient = 'h', paused = false, t0 = 0, log = [], gen = 0, geo = null, armed = null;
let online = false, mySeat = 0, room = null, roomCode = null, shown = false, done = false, unsub = null, introTimers = [];
const S = { mode: 'single', count: 2, diff: 'medium', pers: 'balanced', color: 0 };
// ---- sound (Web Audio) ----
let ac, mus;
function beep(f = 440, d = .08, type = 'sine') {
  if (!set.sound) return;
  try { ac ??= new AudioContext(); const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = f; v.gain.value = .06 * set.vol;
    o.connect(v).connect(ac.destination); o.start(); v.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d); o.stop(ac.currentTime + d); } catch (e) { console.warn('audio', e); }
}
function music() {
  try {
    if (set.music && !mus) { ac ??= new AudioContext(); const g2 = ac.createGain(); g2.connect(ac.destination);
      mus = { g2, os: [55, 82.4, 110.3].map(f => { const o = ac.createOscillator(); o.frequency.value = f; o.connect(g2); o.start(); return o; }) }; }
    if (mus) mus.g2.gain.value = .03 * set.vol;
    if (!set.music && mus) { mus.os.forEach(o => o.stop()); mus = null; }
  } catch (e) { console.warn('music', e); }
}
function applySet() {
  document.body.dataset.theme = set.theme; document.body.classList.toggle('calm', set.anim === 'low' || set.motion);
  $$('#settings [data-k]').forEach(el => { const k = el.dataset.k; if (el.type === 'checkbox') el.checked = !!set[k]; else el.value = el.type === 'range' ? set[k] * 100 : set[k]; });
  $('#snd').textContent = 'Sound: ' + (set.sound ? 'on' : 'off'); music();
}
const saveSet = () => { LS.set('qr.settings', set); applySet(); };
// ---- navigation ----
function go(id) {
  if (id === 'home' || id === 'setup') leaveOnline();
  $$('.screen:not(#modal):not(#intro)').forEach(s => s.classList.toggle('on', s.id === id));
  if (id === 'stats') renderStats();
  if (id !== 'game') gen++;
}
$$('[data-go]').forEach(b => b.onclick = () => { beep(500); go(b.dataset.go); });
$('#snd').onclick = () => { set.sound = !set.sound; saveSet(); beep(600); };
function endIntro() { introTimers.forEach(clearTimeout); introTimers = []; $('#intro').classList.remove('on', 'run'); go('home'); }
$('#skip').onclick = endIntro;
$$('#settings [data-k]').forEach(el => el.oninput = el.onchange = () => { const k = el.dataset.k; set[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? el.value / 100 : el.value; saveSet(); beep(600); });
$('#bFs').onclick = $('#fs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
// ---- setup (card UI) ----
const dots = n => '<i class="pv">' + PAL.slice(0, n).map(c => `<u style="background:${c}"></u>`).join('') + '</i>';
function cards(id, key, items) {
  const el = $(id);
  el.innerHTML = items.map(([v, t, d, pv]) => `<button class="opt ${S[key] === v ? 'sel' : ''}" data-v="${v}"><b>${t}</b><span>${d}</span>${pv || ''}</button>`).join('');
  el.querySelectorAll('.opt').forEach(b => b.onclick = () => { S[key] = isNaN(b.dataset.v) ? b.dataset.v : +b.dataset.v; beep(500); renderSetup(); });
}
function renderSetup() {
  const single = S.mode === 'single';
  cards('#cMode', 'mode', [['single', 'Single Player', 'You against the AI'], ['local', 'Local Multiplayer', 'Pass-and-play on one screen'], ['online', 'Online Multiplayer', 'Rooms and codes via Firebase']]);
  cards('#cCount', 'count', [2, 3, 4].map(n => [n, n + ' Players', single ? `1 Human + ${n - 1} AI` : `${n} Humans`, dots(n)]));
  cards('#cDiff', 'diff', [['easy', 'Easy', 'Beeline to centre, makes mistakes'], ['medium', 'Medium', 'Understands walls and routes'], ['hard', 'Hard', 'Targets the leader, plans ahead']]);
  cards('#cPers', 'pers', [['aggressive', 'Aggressive', 'Walls rivals early'], ['defensive', 'Defensive', 'Protects its own route'], ['balanced', 'Balanced', 'Mixes both']]);
  cards('#cColor', 'color', PAL.map((c, i) => [i, '●', '', `<i class="pv"><u style="background:${c}"></u></i>`]));
  $('#aiOpts').style.display = single ? '' : 'none'; $('#cCount').style.display = S.mode === 'online' ? 'none' : '';
}
$('#start').onclick = () => {
  if (S.mode === 'online') return go('online');
  const nm = $('#pname').value.trim() || 'Player 1';
  cfg = Array.from({ length: S.count }, (_, i) => S.mode === 'local' || i === 0
    ? { name: i ? 'Player ' + (i + 1) : nm, type: 'human', pers: 'balanced' }
    : { name: 'AI ' + i, type: S.diff, pers: S.pers });
  newMatch();
};
// ---- game ----
const isAI = i => cfg[i].type !== 'human';
const mine = () => online ? g.turn === mySeat : !isAI(g.turn);
function newMatch() {
  online = false; done = false; COL = [PAL[S.color], ...PAL.filter((_, i) => i !== S.color)];
  gen++; g = E.newGame(cfg.length); mode = 'move'; paused = false; log = []; t0 = Date.now();
  $('#modal').classList.remove('on'); go('game'); render(); maybeAI();
}
function render() {
  $('#cards').innerHTML = g.players.map((p, i) => `<div class="pc ${g.turn === i && g.winner === null ? 'cur' : ''}" style="border-left:4px solid ${COL[i]}"><b>${esc(cfg[i].name)}</b>${isAI(i) ? ' 🤖' : ''}<br>Walls ${p.walls} · Dist ${E.dist(g, p.r, p.c)}</div>`).join('');
  $('#bMove').classList.toggle('act', mode === 'move'); $('#bWall').classList.toggle('act', mode === 'wall');
  $('#status').textContent = g.winner !== null ? '' : isAI(g.turn) ? cfg[g.turn].name + ' is thinking…' : cfg[g.turn].name + "'s turn (" + mode + ')';
  $('#log').innerHTML = log.slice(-6).join('<br>');
  const b = $('#board'); b.innerHTML = '';
  const human = g.winner === null && mine() && !paused;
  const hints = human && mode === 'move' ? E.legalMoves(g, g.turn) : [];
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    const d = document.createElement('div'); d.className = 'cell' + (r === 4 && c === 4 ? ' centre' : ''); d.dataset.r = r; d.dataset.c = c;
    d.style.gridArea = `${2 * r + 1}/${2 * c + 1}`;
    const pi = g.players.findIndex(p => p.r === r && p.c === c);
    if (pi >= 0) d.innerHTML = `<div class="pawn" style="background:${COL[pi]};color:${COL[pi]}"></div>`;
    if (hints.some(m => m[0] === r && m[1] === c)) { d.classList.add('hint'); d.onclick = () => act({ type: 'move', r, c }); }
    b.append(d);
  }
  for (const o of ['h', 'v']) for (const key of g[o]) { const [r, c] = key.split(',').map(Number); b.append(wallEl(o, r, c, 'wall')); }
  geo = null;
}
function wallEl(o, r, c, cls) {
  const w = document.createElement('div'); w.className = cls; w.style.pointerEvents = 'none';
  w.style.gridArea = o === 'h' ? `${2 * r + 2}/${2 * c + 1}/${2 * r + 3}/${2 * c + 4}` : `${2 * r + 1}/${2 * c + 2}/${2 * r + 4}/${2 * c + 3}`;
  return w;
}
// ---- wall placement: pointer -> nearest anchor (geometry.js) -> engine ----
const board = $('#board');
const canAct = () => g && g.winner === null && mine() && !paused && mode === 'wall';
function anchor(e) { geo ??= [...board.querySelectorAll('.cell')].map(el => el.getBoundingClientRect()); return nearestAnchor(geo, e.clientX, e.clientY); }
const wallProblem = a => g.players[g.turn].walls < 1 ? 'No walls left' : E.wallError(g, orient, a.r, a.c);
function setPrev(a) {
  board.querySelector('.prev')?.remove(); if (!a) return;
  const err = wallProblem(a);
  board.append(wallEl(orient, a.r, a.c, 'prev ' + (err ? 'bad' : 'ok')));
  $('#status').textContent = err ? '✖ ' + err : 'Click to place wall';
}
board.addEventListener('pointermove', e => { if (canAct() && e.pointerType !== 'touch') setPrev(anchor(e)); });
board.addEventListener('click', e => {
  if (!canAct()) return; const a = anchor(e); if (!a) return;
  if (e.pointerType === 'touch' && !(armed && armed.r === a.r && armed.c === a.c && armed.o === orient)) { armed = { ...a, o: orient }; setPrev(a); return; }
  armed = null;
  if (wallProblem(a)) { beep(150, .15, 'square'); setPrev(a); return; }
  act({ type: 'wall', o: orient, r: a.r, c: a.c });
});
board.addEventListener('contextmenu', e => { if (mode === 'wall') { e.preventDefault(); cancelWall(); } });
function cancelWall() { mode = 'move'; armed = null; if (g) render(); }
addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'wall') cancelWall(); if (e.key.toLowerCase() === 'r' && g) rot(); });
const rot = () => { orient = orient === 'h' ? 'v' : 'h'; armed = null; $('#bRot').textContent = `Rotate (R): ${orient === 'h' ? '—' : '|'}`; $('#status').textContent = 'Wall orientation: ' + (orient === 'h' ? 'horizontal' : 'vertical'); };
$('#bCancel').onclick = cancelWall; $('#bRot').onclick = rot;
$('#bMove').onclick = () => { mode = 'move'; render(); };
$('#bWall').onclick = () => { mode = 'wall'; render(); $('#status').textContent = 'Wall mode: hover the board, R rotates, click to place'; };
function act(a) {
  if (!g || g.winner !== null || paused) return;
  const i = g.turn;
  if (online) {
    if (i !== mySeat) return;
    if (!E.apply(E.clone(g), i, a)) { beep(150, .15, 'square'); return; }
    O.send(roomCode, mySeat, a).then(ok => { if (!ok) { beep(150, .15, 'square'); $('#status').textContent = 'Move conflict, try again'; } }).catch(e => showErr(e.message));
    return;
  }
  const ok = E.apply(g, i, a);
  if (!ok) { beep(150, .15, 'square'); $('#status').textContent = 'Illegal action: nothing was spent.'; return; }
  log.push(`${esc(cfg[i].name)}: ${a.type === 'move' ? `move (${a.r},${a.c})` : `wall ${a.o}(${a.r},${a.c})`}`);
  beep(a.type === 'move' ? 520 : 300, .08);
  render();
  if (g.winner !== null) return victory();
  maybeAI();
}
function maybeAI() {
  if (g.winner !== null || online || !isAI(g.turn)) return;
  const my = gen, i = g.turn;
  setTimeout(() => { if (my !== gen || paused) return; act(chooseAction(g, i, cfg[i].type, cfg[i].pers)); }, 450);
}
function victory() {
  if (done) return; done = true;
  const w = g.winner, secs = Math.round((Date.now() - t0) / 1000);
  const s = LS.get('qr.stats', { m: 0, w: 0, l: 0, ai: 0, mp: 0, streak: 0, best: 0, recent: [] });
  const humans = cfg.filter(c => c.type === 'human').length;
  s.mp ??= 0; s.m++;
  if (humans > 1 && (online ? w === mySeat : !isAI(w))) s.mp++;
  if (isAI(w)) { s.ai++; if (humans === 1) { s.l++; s.streak = 0; } } else if (humans === 1) { s.w++; s.streak++; s.best = Math.max(s.best, s.streak); }
  s.recent = [{ winner: cfg[w].name, moves: g.moves, secs }, ...s.recent].slice(0, 8); LS.set('qr.stats', s);
  beep(660, .2); setTimeout(() => beep(880, .3), 200);
  modal(`${cfg[w].name} claims the centre!`, `${secs}s · ${g.moves} moves · ${g.players[w].walls} walls left`,
    [...(online ? [] : [['Play Again', newMatch]]), ['Home', () => { $('#modal').classList.remove('on'); go('home'); }]]);
}
function modal(t, p, btns) { $('#mt').textContent = t; $('#mp').textContent = p; $('#mb').innerHTML = ''; btns.forEach(([l, f]) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = l; b.onclick = f; $('#mb').append(b); }); $('#modal').classList.add('on'); }
$('#bRe').onclick = () => { if (online) { $('#status').textContent = 'Restart is disabled online.'; return; } newMatch(); };
$('#bPause').onclick = () => {
  if (g.winner !== null) return; if (!online) paused = true; render();
  modal(online ? 'Menu (game continues for others)' : 'Paused', '', [['Resume', () => { paused = false; $('#modal').classList.remove('on'); render(); maybeAI(); }], ...(online ? [] : [['Restart', newMatch]]), ['Settings', () => { $('#modal').classList.remove('on'); go('settings'); }], ['Home', () => { paused = false; $('#modal').classList.remove('on'); go('home'); }]]);
};
function renderStats() {
  const s = LS.get('qr.stats', { m: 0, w: 0, l: 0, ai: 0, mp: 0, streak: 0, best: 0, recent: [] });
  $('#st').innerHTML = `<p>Matches: ${s.m} · Wins: ${s.w} · Losses: ${s.l} · Win rate: ${s.w + s.l ? Math.round(100 * s.w / (s.w + s.l)) : 0}%</p><p>AI victories: ${s.ai} · Multiplayer wins: ${s.mp || 0} · Best streak: ${s.best}</p><p>Recent: ${s.recent.map(r => `${esc(r.winner)} (${r.moves} moves, ${r.secs}s)`).join('; ') || 'none yet'}</p><p style="font-size:12px">Win/loss counts apply to games with exactly one human. Stored in this browser only.</p>`;
}
// ---- online lobby ----
function leaveOnline() { if (unsub) { unsub(); unsub = null; } online = false; shown = false; room = null; $('#oLobby').style.display = 'none'; }
const oName = () => $('#oName').value.trim() || 'Player';
async function oRun(fn) { try { await fn(); $('#oMsg').textContent = ''; } catch (e) { $('#oMsg').textContent = e.message === 'SETUP' ? 'Online play needs a free Firebase project: copy firebase-config.example.js to firebase-config.js and fill in your values (see README).' : e.message; } }
async function enter(c) { leaveOnline(); roomCode = c; $('#oLobby').style.display = ''; $('#oRoomCode').textContent = c; unsub = await O.watch(c, onRoom); }
$('#oCreate').onclick = () => oRun(async () => enter(await O.create(oName(), +$('#oCount').value)));
$('#oJoin').onclick = () => oRun(async () => enter(await O.join($('#oCode').value.trim().toUpperCase(), oName())));
$('#oReady').onclick = () => oRun(() => O.setReady(roomCode, !room.players[O.myUid()].ready));
$('#oStart').onclick = () => oRun(() => O.start(roomCode));
$('#oCopy').onclick = () => navigator.clipboard?.writeText(roomCode);
function onRoom(r, uid) {
  room = r; if (!r) { $('#oMsg').textContent = 'Room no longer exists.'; return; }
  const ps = Object.entries(r.players || {}).sort((a, b) => a[1].seat - b[1].seat), me = r.players?.[uid]; if (!me) return;
  mySeat = me.seat;
  $('#oList').innerHTML = ps.map(([id, p]) => `<div class="row"><span class="dot" style="background:${PAL[p.seat]}"></span>${esc(p.name)}${id === r.host ? ' ★host' : ''} · ${p.online === false ? '⚠ disconnected' : p.ready ? '✔ ready' : 'not ready'}</div>`).join('') + `<p>${ps.length}/${r.count} players</p>`;
  $('#oStart').style.display = r.host === uid ? '' : 'none';
  if (r.status === 'playing' && r.state) {
    const ng = E.de(JSON.parse(r.state.s));
    if (!shown) { shown = true; online = true; done = false; COL = PAL.slice(); cfg = ps.map(([, p]) => ({ name: p.name, type: 'human', pers: 'balanced' })); log = []; t0 = Date.now(); paused = false; mode = 'move'; g = ng; $('#modal').classList.remove('on'); go('game'); }
    else if (g && ng.moves > g.moves) { log.push('Move ' + ng.moves); beep(520, .08); }
    g = ng; render(); if (g.winner !== null) victory();
  }
}
// ---- particles + cinematic intro ----
function fx() {
  const cv = $('#fx'), x = cv.getContext('2d'), P = Array.from({ length: 45 }, () => ({ x: Math.random(), y: Math.random(), s: .0003 + Math.random() * .0006, r: 1 + Math.random() * 1.5 }));
  const size = () => { cv.width = innerWidth; cv.height = innerHeight; }; size(); addEventListener('resize', size);
  (function f() { if (!document.hidden && !document.body.classList.contains('calm')) { x.clearRect(0, 0, cv.width, cv.height); x.fillStyle = '#8fa8ff66'; for (const p of P) { p.y -= p.s; if (p.y < 0) p.y = 1; x.beginPath(); x.arc(p.x * cv.width, p.y * cv.height, p.r, 0, 7); x.fill(); } } requestAnimationFrame(f); })();
}
function intro() {
  const L = [], st = [[0, 4], [8, 4], [4, 8], [4, 0]];
  for (let i = 0; i <= 9; i++) L.push(`<line x1="0" y1="${i * 30}" x2="270" y2="${i * 30}" style="--d:${.8 + i * .12}s"/><line x1="${i * 30}" y1="0" x2="${i * 30}" y2="270" style="--d:${.8 + i * .12}s"/>`);
  const P = st.map(([r, c], i) => `<circle class="ip" cx="${c * 30 + 15}" cy="${r * 30 + 15}" r="10" fill="${PAL[i]}" style="--dx:${(4 - c) * 30}px;--dy:${(4 - r) * 30}px;--d:${3 + i * .25}s"/>`).join('');
  const W = [['h', 2, 2], ['h', 5, 5], ['v', 2, 5], ['v', 5, 2]].map(([o, r, c], i) => o === 'h' ? `<rect class="iw" x="${c * 30}" y="${(r + 1) * 30 - 2}" width="60" height="4" style="--d:${4.3 + i * .2}s"/>` : `<rect class="iw" x="${(c + 1) * 30 - 2}" y="${r * 30}" width="4" height="60" style="--d:${4.3 + i * .2}s"/>`).join('');
  $('#istage').innerHTML = `<svg viewBox="-10 -10 290 290" class="il"><rect class="ic" x="120" y="120" width="30" height="30"/>${L.join('')}${P}${W}</svg>`;
  $('#intro').classList.add('on', 'run');
  [[300, 110], [2600, 330], [3100, 440], [4300, 260], [5300, 523], [5900, 659], [6500, 784]].forEach(([t, f]) => introTimers.push(setTimeout(() => beep(f, .5, 'triangle'), t)));
  introTimers.push(setTimeout(endIntro, 8000));
}
// ---- boot: the homepage is made visible FIRST, the intro (if enabled) is layered on top ----
const heroG = E.newGame(4); heroG.h.add('2,1'); heroG.h.add('6,5'); heroG.v.add('3,6'); heroG.v.add('5,1');
$('#heroBoard').innerHTML = miniBoard(heroG, []);
initTutorial($('#tut'), () => go('setup'));
addEventListener('pointerdown', music, { once: true });
applySet(); renderSetup(); fx(); go('home');
if (set.intro && !set.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches) intro();
window.__quoridor = { state: () => g };
