import { deck, type Lane } from './deck'; import { Site, shade, skin, type Mark, type Skin } from './kit';
export interface Boxes {   piers: [number, number]; ends: [number, number];   decks: [number, number][]; lanes?: Lane[];   box: number; thin: number; deep: number;   slab: number; pier: { long: number; wide: number }; skin: Skin }
export function boxes(m: Mark, o: Boxes): Site {
  const s = new Site(m), S = s.stone, { Y, P } = s, [p0, p1] = o.piers, mid = (p0 + p1) / 2, half = (p1 - p0) / 2, depth = (u: number) => { const d = u < p0 ? (p0 - u) / (half) : u > p1 ? (u - p1) / half : 1 - Math.abs(u - mid) / half, k = Math.min(1, d); return o.thin + (o.deep - o.thin) * (1 - k) ** 2; }, us = s.steps(o.ends[0], o.ends[1], 4, [p0, p1]);
  for (const [a, b] of o.decks) {
    const c = (a + b) / 2, w = o.box / 2; for (let i = 0; i < us.length - 1; i++) { const u = us[i], q = us[i + 1], t = (x: number) => Y(x) - o.slab, l = (x: number) => t(x) - .35, f = (x: number) => t(x) - depth(x), uv = (x: number, v: number) => [x, v] as [number, number];
      for (const [e, g] of [[a, -1], [b, 1]] as const) { S.use(o.skin, .5); const wr = c + g * w; S.face(P(u, e, t(u)), P(q, e, t(q)), P(q, wr, l(q) - .5), P(u, wr, l(u) - .5), [0, -1, 0], [uv(u, 0), uv(q, 0), uv(q, Math.abs(e - wr)), uv(u, Math.abs(e - wr))]); S.use(o.skin, .85); const lo = c + g * (w - .7); S.face(P(u, wr, l(u) - .5), P(q, wr, l(q) - .5), P(q, lo, f(q)), P(u, lo, f(u)), [g, -.1, 0], [uv(u, l(u)), uv(q, l(q)), uv(q, f(q)), uv(u, f(u))]); }
      S.use(o.skin, .42); S.face(P(u, c - w + .7, f(u)), P(q, c - w + .7, f(q)), P(q, c + w - .7, f(q)), P(u, c + w - .7, f(u)), [0, -1, 0]);
      if (i % 2 === 0) { S.use(shade(o.skin, .7), .7); for (const g of [-1, 1]) S.beam(P(u, c + g * (w + .012), l(u) - .5), P(u, c + g * (w - .69), f(u)), .02, .03, [0, 0, 1]); } }
    for (const p of [p0, p1]) { const L = o.pier.long / 2, W = o.pier.wide / 2, y = Y(p) - o.slab - depth(p), O = (g: number): [number, number][] => [[p - L - g, c - W - g + .5], [p - L - g + .5, c - W - g], [p + L + g - .5, c - W - g], [p + L + g, c - W - g + .5], [p + L + g, c + W + g - .5], [p + L + g - .5, c + W + g], [p - L - g + .5, c + W + g], [p - L - g, c + W + g - .5]]; S.use(shade(o.skin, .92), .9); s.prism(S, O(0), 3.4, y - .5, O(0), false); S.use(shade(o.skin, .5), .5); s.prism(S, O(-.35), y - .5, y, O(-.35), false); S.use(shade(o.skin, .85), .9); s.prism(S, O(1.3), -3, 3.1, O(1.3)); s.prism(S, O(1.3), 3.1, 3.4, O(.9)); s.posts.push([p, c, W]); }
  }
  const [A, B] = o.ends; if (o.lanes) deck(s, o.lanes, A, B); for (const [a, b] of o.decks) for (const [v, w] of [[a, a + .35], [b - .35, b]]) { S.use(o.skin, .95); s.block(S, A, B, v, w, u => Y(u) - o.slab, u => Y(u) + 1, 'd'); }
  s.stone.use(skin([90, 90, 90])); return s;
}
