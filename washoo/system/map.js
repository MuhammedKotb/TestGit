/* A street network and travel times. This one is a made-up town plan: swap `build()` for OpenStreetMap data later,
   nothing else changes. Node = {x,y} in metres; edge time in minutes. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.WashooMap = make(); })(typeof self !== 'undefined' ? self : this, () => {
  const COLS = 19, ROWS = 12, GAP = 200;
  function build() {
    const nodes = [], edges = [], adj = [];
    const main = (c, r, horizontal) => horizontal ? r % 4 === 2 || r === 0 : c % 6 === 3;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) nodes.push({ x: 100 + c * GAP + (r % 4 === 2 ? 0 : ((c * 7 + r * 13) % 5 - 2) * 9), y: 130 + r * GAP + (c % 6 === 3 ? 0 : ((c * 11 + r * 5) % 5 - 2) * 9) });
    nodes.forEach(() => adj.push([]));
    const join = (a, b, big) => { const A = nodes[a], B = nodes[b], m = Math.hypot(A.x - B.x, A.y - B.y), t = m / (big ? 620 : 330); edges.push({ a, b, big }); adj[a].push([b, t]); adj[b].push([a, t]); };
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const n = r * COLS + c;
      if (c < COLS - 1) { const big = main(c, r, true); if (big || (c * 5 + r * 3) % 7 !== 0) join(n, n + 1, big); }
      if (r < ROWS - 1) { const big = main(c, r, false); if (big || (c * 3 + r * 5) % 8 !== 0) join(n, n + COLS, big); }
    }
    return { nodes, edges, adj, width: 200 + (COLS - 1) * GAP, height: 230 + (ROWS - 1) * GAP };
  }
  function router(g) {
    const cache = new Map();
    function from(src) {                       // Dijkstra, binary heap; roads are two-way so from == to
      if (cache.has(src)) return cache.get(src);
      const d = new Float64Array(g.nodes.length).fill(Infinity), prev = new Int32Array(g.nodes.length).fill(-1), h = [[0, src]]; d[src] = 0;
      while (h.length) {
        const top = h[0], end = h.pop(); if (h.length) { h[0] = end; let i = 0; for (;;) { let l = 2 * i + 1; if (l >= h.length) break; if (l + 1 < h.length && h[l + 1][0] < h[l][0]) l++; if (h[i][0] <= h[l][0]) break; [h[i], h[l]] = [h[l], h[i]]; i = l; } }
        const [t, n] = top; if (t > d[n]) continue;
        for (const [m, w] of g.adj[n]) if (t + w < d[m]) { d[m] = t + w; prev[m] = n; h.push([d[m], m]); let i = h.length - 1; while (i) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[i], h[p]] = [h[p], h[i]]; i = p; } }
      }
      const r = { d, prev }; cache.set(src, r); return r;
    }
    const minutes = (a, b) => from(b).d[a];
    function path(a, b) { const { prev } = from(b), out = [a]; while (a !== b) { a = prev[a]; if (a < 0) return null; out.push(a); } return out; }
    const nearest = (x, y) => { let best = 0, m = Infinity; g.nodes.forEach((n, i) => { const q = (n.x - x) ** 2 + (n.y - y) ** 2; if (q < m) { m = q; best = i; } }); return best; };
    return { minutes, path, nearest };
  }
  return { build, router };
});
