import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../js/engine.js';
import { chooseAction } from '../js/ai.js';
import { STEPS, miniBoard } from '../js/tutorial.js';
const init = n => ({ v: 0, s: JSON.stringify(E.ser(E.newGame(n))) });
test('serialise round-trip survives dropped empty arrays/null', () => {
  const g = E.newGame(3); E.placeWall(g, 0, 'h', 2, 2); const back = E.de(JSON.parse(JSON.stringify(E.ser(g))));
  assert.ok(back.h.has('2,2')); assert.equal(back.players[0].walls, 4);
  const w = E.ser(E.newGame(2)); delete w.h; delete w.winner; const b2 = E.de(w); assert.equal(b2.h.size, 0); assert.equal(b2.winner, null);
});
test('online sync simulation 2/3/4 players via transaction function', () => {
  for (const n of [2, 3, 4]) { let cur = init(n), i = 0;
    while (i++ < 400) { const g = E.de(JSON.parse(cur.s)); if (g.winner !== null) break; const nx = E.applyRemote(cur, g.turn, chooseAction(g, g.turn, 'medium')); assert.ok(nx); assert.equal(nx.v, cur.v + 1); cur = nx; }
    assert.notEqual(E.de(JSON.parse(cur.s)).winner, null); }
});
test('conflict prevention', () => {
  const cur = init(2); assert.equal(E.applyRemote(cur, 1, { type: 'move', r: 7, c: 4 }), undefined);
  const n1 = E.applyRemote(cur, 0, { type: 'move', r: 1, c: 4 }); assert.ok(n1); assert.equal(E.applyRemote(n1, 0, { type: 'move', r: 2, c: 4 }), undefined);
  const g = E.de(JSON.parse(n1.s)); g.players[1].r = 5; g.players[1].c = 4; const win = E.applyRemote({ v: 5, s: JSON.stringify(E.ser(g)) }, 1, { type: 'move', r: 4, c: 4 });
  assert.equal(E.de(JSON.parse(win.s)).winner, 1); assert.equal(E.applyRemote(win, 0, { type: 'move', r: 2, c: 4 }), undefined);
});
test('rules file valid and restrictive', () => { const r = JSON.parse(fs.readFileSync(new URL('../database.rules.json', import.meta.url))); const c = r.rules.rooms.$code; assert.match(c['.read'], /auth != null/); assert.match(c.state['.write'], /players.*exists/); });
test('example config has no credentials', () => assert.doesNotMatch(fs.readFileSync(new URL('../firebase-config.example.js', import.meta.url), 'utf8'), /AIza/));
test('tutorial 7 steps', () => { assert.equal(STEPS.length, 7); for (const [, , g, m] of STEPS) assert.match(miniBoard(g, m), /<svg/); });
