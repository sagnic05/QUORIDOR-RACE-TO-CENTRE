import * as E from './engine.js';
const W = { aggressive: [2, 1], defensive: [1, 2], balanced: [1.5, 1.5] };
const rnd = a => a[Math.random() * a.length | 0];
const mv = m => ({ type: 'move', r: m[0], c: m[1] });
// Always returns a legal action. Work is bounded (<=128 wall candidates, BFS each).
export function chooseAction(g, i, level = 'medium', pers = 'balanced') {
  const moves = E.legalMoves(g, i), me = g.players[i];
  const win = moves.find(m => m[0] === 4 && m[1] === 4);
  if (win) return mv(win);
  const md = m => E.dist(g, m[0], m[1]);
  const best = moves.reduce((a, b) => md(b) < md(a) ? b : a);
  if (level === 'easy') return mv(Math.random() < 0.25 ? rnd(moves) : best);
  const [a, c] = W[pers] || W.balanced, hard = level === 'hard';
  const opps = g.players.map((p, j) => j).filter(j => j !== i);
  const score = (myD, oppD, walls) => {
    const lead = Math.min(...oppD), avg = oppD.reduce((x, y) => x + y, 0) / oppD.length;
    let s = a * (hard ? lead + 0.3 * avg : avg) - c * myD + (hard ? 0.4 : 0.2) * walls;
    if (hard && lead <= 1 && lead < myD) s -= 40;
    return s + (hard ? 0 : Math.random() * 0.5);
  };
  const od = opps.map(j => E.dist(g, g.players[j].r, g.players[j].c));
  let bestA = mv(best), bestS = score(md(best), od, me.walls);
  const lead = Math.min(...od), myD = E.dist(g, me.r, me.c);
  if (me.walls > 0 && lead <= myD + (hard ? 2 : 1)) {
    for (const o of ['h', 'v']) for (let r = 0; r < 8; r++) for (let cc = 0; cc < 8; cc++) {
      if (!E.canWall(g, o, r, cc)) continue;
      g[o].add(r + ',' + cc);
      const nm = E.dist(g, me.r, me.c), no = opps.map(j => E.dist(g, g.players[j].r, g.players[j].c));
      g[o].delete(r + ',' + cc);
      if (nm > myD + 1) continue;
      const s = score(nm, no, me.walls - 1) - 0.5;
      if (s > bestS) { bestS = s; bestA = { type: 'wall', o, r, c: cc }; }
    }
  }
  return bestA;
}
