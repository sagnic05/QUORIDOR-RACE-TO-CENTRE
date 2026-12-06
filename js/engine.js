export const N = 9, CENTRE = [4, 4];
export const STARTS = [[0, 4], [8, 4], [4, 8], [4, 0]];
export const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const k = (r, c) => r + ',' + c;
const inb = (r, c) => r >= 0 && c >= 0 && r < N && c < N;
export function newGame(np = 2) {
  const w = np === 2 ? 10 : 5;
  return { np, players: STARTS.slice(0, np).map(([r, c]) => ({ r, c, walls: w })), h: new Set(), v: new Set(), turn: 0, winner: null, moves: 0 };
}
export const clone = g => ({ ...g, players: g.players.map(p => ({ ...p })), h: new Set(g.h), v: new Set(g.v) });
// h(r,c): between rows r,r+1 spanning cols c,c+1. v(r,c): between cols c,c+1 spanning rows r,r+1.
export function blocked(g, r, c, dr, dc) {
  if (dr === 1) return g.h.has(k(r, c)) || g.h.has(k(r, c - 1));
  if (dr === -1) return g.h.has(k(r - 1, c)) || g.h.has(k(r - 1, c - 1));
  if (dc === 1) return g.v.has(k(r, c)) || g.v.has(k(r - 1, c));
  return g.v.has(k(r, c - 1)) || g.v.has(k(r - 1, c - 1));
}
export function legalMoves(g, i) {
  const p = g.players[i], out = [];
  const occ = (r, c) => g.players.some((q, j) => j !== i && q.r === r && q.c === c);
  for (const [dr, dc] of DIRS) {
    const nr = p.r + dr, nc = p.c + dc;
    if (!inb(nr, nc) || blocked(g, p.r, p.c, dr, dc)) continue;
    if (!occ(nr, nc)) { out.push([nr, nc]); continue; }
    const br = nr + dr, bc = nc + dc;
    if (inb(br, bc) && !blocked(g, nr, nc, dr, dc) && !occ(br, bc)) { out.push([br, bc]); continue; }
    for (const [pr, pc] of dr ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]) {
      const tr = nr + pr, tc = nc + pc;
      if (inb(tr, tc) && !blocked(g, nr, nc, pr, pc) && !occ(tr, tc)) out.push([tr, tc]);
    }
  }
  return out;
}
export function dist(g, r0, c0) {
  const seen = new Set([k(r0, c0)]); let q = [[r0, c0]], d = 0;
  while (q.length) {
    const nx = [];
    for (const [r, c] of q) {
      if (r === 4 && c === 4) return d;
      for (const [dr, dc] of DIRS) {
        const nr = r + dr, nc = c + dc;
        if (inb(nr, nc) && !blocked(g, r, c, dr, dc) && !seen.has(k(nr, nc))) { seen.add(k(nr, nc)); nx.push([nr, nc]); }
      }
    }
    q = nx; d++;
  }
  return Infinity;
}
export function wallError(g, t, r, c) {
  if (r < 0 || c < 0 || r > 7 || c > 7 || (t !== 'h' && t !== 'v')) return 'Outside the board';
  const S = g[t], O = g[t === 'h' ? 'v' : 'h'];
  if (S.has(k(r, c))) return 'A wall is already there';
  if (O.has(k(r, c))) return 'Walls cannot cross each other';
  if (t === 'h' ? (S.has(k(r, c - 1)) || S.has(k(r, c + 1))) : (S.has(k(r - 1, c)) || S.has(k(r + 1, c)))) return 'Overlaps another wall';
  S.add(k(r, c));
  const ok = g.players.every(p => dist(g, p.r, p.c) < Infinity);
  S.delete(k(r, c));
  return ok ? null : "Would block a player's path to the centre";
}
export const canWall = (g, t, r, c) => wallError(g, t, r, c) === null;
const advance = g => { g.turn = (g.turn + 1) % g.np; };
export function move(g, i, r, c) {
  if (g.winner !== null || g.turn !== i || !legalMoves(g, i).some(m => m[0] === r && m[1] === c)) return false;
  g.players[i].r = r; g.players[i].c = c; g.moves++;
  if (r === 4 && c === 4) g.winner = i; else advance(g);
  return true;
}
export function placeWall(g, i, t, r, c) {
  if (g.winner !== null || g.turn !== i || g.players[i].walls < 1 || !canWall(g, t, r, c)) return false;
  g[t].add(k(r, c)); g.players[i].walls--; g.moves++; advance(g);
  return true;
}
export const ser = g => ({ np: g.np, players: g.players, h: [...g.h], v: [...g.v], turn: g.turn, winner: g.winner, moves: g.moves });
export const de = o => ({ ...o, players: o.players.map(p => ({ ...p })), h: new Set(o.h || []), v: new Set(o.v || []), winner: o.winner ?? null });
export const apply = (g, i, a) => a.type === 'move' ? move(g, i, a.r, a.c) : placeWall(g, i, a.o, a.r, a.c);
export function applyRemote(cur, seat, a) {
  if (!cur) return undefined;
  const g = de(JSON.parse(cur.s));
  return apply(g, seat, a) ? { v: cur.v + 1, s: JSON.stringify(ser(g)) } : undefined;
}
