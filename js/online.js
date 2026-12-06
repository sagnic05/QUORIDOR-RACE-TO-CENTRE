// Firebase Realtime Database + Anonymous Auth (free Spark plan). SDK loads from Google's CDN only when online play is used.
import { applyRemote, newGame, ser } from './engine.js';
const BASE = 'https://www.gstatic.com/firebasejs/10.12.2/';
let fb = null;
export const myUid = () => fb?.uid;
export async function init() {
  if (fb) return fb;
  let cfg; try { cfg = (await import('../firebase-config.js')).default; } catch { throw new Error('SETUP'); }
  if (!cfg?.apiKey || !cfg?.databaseURL) throw new Error('SETUP');
  const [app, auth, D] = await Promise.all([import(BASE + 'firebase-app.js'), import(BASE + 'firebase-auth.js'), import(BASE + 'firebase-database.js')]);
  const a = app.initializeApp(cfg), au = auth.getAuth(a);
  await auth.signInAnonymously(au);
  fb = { db: D.getDatabase(a), D, uid: au.currentUser.uid };
  return fb;
}
const R = (f, p) => f.D.ref(f.db, p);
const code = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join('');
export async function create(name, count) {
  const f = await init();
  for (let t = 0; t < 6; t++) {
    const c = code();
    if ((await f.D.get(R(f, 'rooms/' + c))).exists()) continue;
    await f.D.set(R(f, 'rooms/' + c), { host: f.uid, count, status: 'lobby', players: { [f.uid]: { name, seat: 0, ready: true, online: true } } });
    return c;
  }
  throw new Error('Could not create a room, try again');
}
export async function join(c, name) {
  const f = await init(); const snap = await f.D.get(R(f, 'rooms/' + c));
  if (!snap.exists()) throw new Error('Room not found');
  const room = snap.val(), ps = room.players || {};
  if (ps[f.uid]) return c; // reconnection keeps the seat
  if (room.status !== 'lobby') throw new Error('Game already started');
  if (Object.keys(ps).length >= room.count) throw new Error('Room is full');
  const used = new Set(Object.values(ps).map(p => p.seat)); let seat = 0; while (used.has(seat)) seat++;
  await f.D.set(R(f, `rooms/${c}/players/${f.uid}`), { name, seat, ready: false, online: true });
  return c;
}
export async function watch(c, cb) {
  const f = await init(), off = [];
  off.push(f.D.onValue(R(f, 'rooms/' + c), s => cb(s.val(), f.uid)));
  const me = R(f, `rooms/${c}/players/${f.uid}/online`);
  off.push(f.D.onValue(R(f, '.info/connected'), s => { if (s.val()) { f.D.onDisconnect(me).set(false); f.D.set(me, true).catch(() => {}); } }));
  return () => off.forEach(o => o());
}
export async function setReady(c, v) { const f = await init(); await f.D.set(R(f, `rooms/${c}/players/${f.uid}/ready`), v); }
export async function start(c) {
  const f = await init(); const room = (await f.D.get(R(f, 'rooms/' + c))).val();
  const ps = Object.values(room.players), n = ps.length;
  if (n < 2) throw new Error('Need at least 2 players');
  if (!ps.every(p => p.ready)) throw new Error('Everyone must be ready');
  if (new Set(ps.map(p => p.seat)).size !== n || Math.max(...ps.map(p => p.seat)) !== n - 1) throw new Error('Seat clash, ask players to rejoin');
  await f.D.update(R(f, 'rooms/' + c), { status: 'playing', state: { v: 0, s: JSON.stringify(ser(newGame(n))) } });
}
// Version-checked transaction: concurrent writers retry on the latest state; illegal / out-of-turn actions abort.
export async function send(c, seat, a) {
  const f = await init(), r = R(f, `rooms/${c}/state`); await f.D.get(r);
  return (await f.D.runTransaction(r, cur => applyRemote(cur, seat, a))).committed;
}
