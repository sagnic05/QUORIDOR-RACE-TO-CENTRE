// Unified screen->board geometry. `rects` = 81 cell rects (row-major). Wall anchor (r,c), r,c in 0..7, is the corner shared by cells (r,c),(r,c+1),(r+1,c),(r+1,c+1).
export function anchorCenter(rects, r, c) {
  const a = rects[r * 9 + c], b = rects[(r + 1) * 9 + c + 1];
  return { x: (a.right + b.left) / 2, y: (a.bottom + b.top) / 2 };
}
export function nearestAnchor(rects, x, y) {
  let best = null, bd = Infinity;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = anchorCenter(rects, r, c), d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bd) { bd = d; best = { r, c }; }
  }
  const pitch = rects[1].left - rects[0].left;
  return bd <= (pitch * 0.75) ** 2 ? best : null;
}
