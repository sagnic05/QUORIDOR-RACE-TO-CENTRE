import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { chooseAction } from '../js/ai.js';
import { nearestAnchor, anchorCenter } from '../js/geometry.js';
const mk = (np = 2) => E.newGame(np);
const has = (ms, r, c) => ms.some(m => m[0] === r && m[1] === c);
test('board and starts', () => { assert.equal(E.N, 9); assert.deepEqual(E.CENTRE, [4, 4]); assert.deepEqual(mk(4).players.map(p => [p.r, p.c]), [[0, 4], [8, 4], [4, 8], [4, 0]]); });
test('wall counts', () => { assert.equal(mk(2).players[0].walls, 10); assert.equal(mk(3).players[0].walls, 5); assert.equal(mk(4).players[0].walls, 5); });
test('moves and edges', () => { const g = mk(); g.players[0].r = 4; g.players[0].c = 0; g.players[1].r = 8; g.players[1].c = 8; assert.equal(E.legalMoves(g, 0).length, 3); });
test('wall blocks movement', () => { const g = mk(); g.h.add('0,3'); assert.ok(!has(E.legalMoves(g, 0), 1, 4)); });
test('straight jump', () => { const g = mk(); g.players[0].r = 3; g.players[0].c = 4; g.players[1].r = 4; g.players[1].c = 4; const m = E.legalMoves(g, 0); assert.ok(has(m, 5, 4)); assert.ok(!has(m, 4, 4)); });
test('diagonal jump when blocked', () => { const g = mk(); g.players[0].r = 3; g.players[0].c = 4; g.players[1].r = 4; g.players[1].c = 4; g.h.add('4,4'); const m = E.legalMoves(g, 0); assert.ok(has(m, 4, 3) && has(m, 4, 5)); assert.ok(!has(m, 5, 4)); });
test('diagonal jump at board edge', () => { const g = mk(); g.players[0].r = 7; g.players[0].c = 4; g.players[1].r = 8; g.players[1].c = 4; const m = E.legalMoves(g, 0); assert.ok(has(m, 8, 3) && has(m, 8, 5)); });
test('wall overlap, crossing, bounds', () => { const g = mk(); assert.ok(E.placeWall(g, 0, 'h', 3, 3)); g.turn = 0; assert.ok(!E.canWall(g, 'h', 3, 3)); assert.ok(!E.canWall(g, 'h', 3, 4)); assert.ok(!E.canWall(g, 'v', 3, 3)); assert.ok(!E.canWall(g, 'h', 8, 0)); assert.ok(E.canWall(g, 'h', 3, 5)); });
test('invalid wall does not consume', () => { const g = mk(); E.placeWall(g, 0, 'h', 3, 3); g.turn = 0; const w = g.players[0].walls; assert.ok(!E.placeWall(g, 0, 'h', 3, 3)); assert.equal(g.players[0].walls, w); assert.equal(g.turn, 0); });
test('path protection', () => { const g = mk(); g.players[0].r = 0; g.players[0].c = 0; g.h.add('0,0'); assert.ok(!E.canWall(g, 'v', 0, 0)); });
test('win ends game', () => { const g = mk(); g.players[0].r = 3; g.players[0].c = 4; assert.ok(E.move(g, 0, 4, 4)); assert.equal(g.winner, 0); assert.ok(!E.move(g, 1, 7, 4)); assert.ok(!E.placeWall(g, 1, 'h', 0, 0)); });
test('turn order', () => { const g = mk(3); assert.ok(!E.move(g, 1, 7, 4)); assert.ok(E.move(g, 0, 1, 4)); E.move(g, 1, 7, 4); E.move(g, 2, 4, 7); assert.equal(g.turn, 0); });
test('wallError reasons', () => { const g = mk(); E.placeWall(g, 0, 'h', 3, 3); assert.equal(E.wallError(g, 'h', 3, 3), 'A wall is already there'); assert.equal(E.wallError(g, 'v', 3, 3), 'Walls cannot cross each other'); assert.equal(E.wallError(g, 'h', 3, 4), 'Overlaps another wall'); assert.equal(E.wallError(g, 'h', 8, 8), 'Outside the board'); assert.equal(E.wallError(g, 'v', 0, 0), null); });
test('vertical wall blocks both rows', () => { const g = mk(); g.players[0].r = 3; g.players[0].c = 3; g.v.add('3,3'); assert.ok(!has(E.legalMoves(g, 0), 3, 4)); g.players[0].r = 4; assert.ok(!has(E.legalMoves(g, 0), 4, 4)); g.players[0].r = 5; assert.ok(has(E.legalMoves(g, 0), 5, 4)); });
test('placement: count -1, turn advances', () => { const g = mk(); assert.ok(E.placeWall(g, 0, 'v', 2, 2)); assert.equal(g.players[0].walls, 9); assert.equal(g.turn, 1); });
test('zero walls rejected', () => { const g = mk(); g.players[0].walls = 0; assert.ok(!E.placeWall(g, 0, 'h', 1, 1)); assert.equal(g.turn, 0); });
test('geometry maps pointer to anchor', () => {
  const rects = []; for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) { const l = 8 + c * 50, t = 8 + r * 50; rects.push({ left: l, right: l + 40, top: t, bottom: t + 40 }); }
  for (const [r, c] of [[0, 0], [3, 4], [7, 7], [0, 7]]) { const p = anchorCenter(rects, r, c); assert.deepEqual(nearestAnchor(rects, p.x + 3, p.y - 3), { r, c }); }
  assert.equal(nearestAnchor(rects, -500, -500), null);
});
test('AI always legal: all levels/personalities/player counts', () => {
  for (const np of [2, 3, 4]) for (const lv of ['easy', 'medium', 'hard']) for (const ps of ['aggressive', 'defensive', 'balanced']) {
    const g = mk(np); let n = 0;
    while (g.winner === null && n++ < 300) { const a = chooseAction(g, g.turn, lv, ps); assert.ok(E.apply(g, g.turn, a.type === 'move' ? a : a), `illegal ${JSON.stringify(a)}`); }
  }
});
test('hard AI blocks imminent winner', () => { const g = mk(); g.players[1].r = 5; g.players[1].c = 4; assert.equal(chooseAction(g, 0, 'hard', 'aggressive').type, 'wall'); });
