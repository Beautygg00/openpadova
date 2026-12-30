import { Shape, PAINT, type P3, type Part, type Colour } from '../bridges/shape'; import { spans, sections, surface, at, levelOf, type Way, type Sect } from './strip';
const CELL = 700, rnd = (a: number, b = 0) => { let h = Math.imul(a ^ b * 7919, 2654435761); h = Math.imul(h ^ h >>> 15, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
export interface Extra { ids: ArrayLike<number>; e_n: ArrayLike<number>; gl: ArrayLike<number>; gr: ArrayLike<number>; c_e: ArrayLike<number>; c_s: ArrayLike<number>; c_o: ArrayLike<number>; c_g: ArrayLike<number>; c_r: ArrayLike<number>; c_n: ArrayLike<number> }
 
export interface Built { parts: Part[]; rails: Float32Array; posts: Float32Array;   under: number[] }
export function viaducts(ways: Way[], x: Extra | null): Built {
  const cells = new Map<string, { road: Shape; con: Shape; steel: Shape }>(), cell = (px: number, pz: number) => { const i = Math.floor(px / CELL), j = Math.floor(pz / CELL), k = `${i}_${j}`; let c = cells.get(k); if (!c) { const p: P3 = [(i + .5) * CELL, 0, (j + .5) * CELL]; cells.set(k, c = { road: new Shape(p, 4), con: new Shape(p), steel: new Shape(p) }); } return c; };
  const rails: number[] = [], posts: number[] = [], under: number[] = [], D = ways.map(w => ({ w, S: sections(w, s => w.ys ? levelOf(w, s) : 0, 5) })), index = new Map(D.map((d, k) => [d.w.id, k]));
  const ground = new Map<number, { gl: number[]; gr: number[] }>(); if (x) { let o = 0; for (let k = 0; k < x.ids.length; k++) { const n = x.e_n[k]; if (index.has(x.ids[k])) ground.set(x.ids[k], { gl: Array.from({ length: n }, (_, q) => x.gl[o + q] / 100), gr: Array.from({ length: n }, (_, q) => x.gr[o + q] / 100) }); o += n; } }
  const sample = (a: number[], f: number) => { const t = Math.min(Math.max(f, 0), 1) * (a.length - 1), k = Math.min(t | 0, a.length - 2); return a[k] + (a[k + 1] - a[k]) * (t - k); };
   
  const grid = new Map<string, [number, number][]>(); D.forEach((d, k) => { if (!d.w.ys) return; for (let q = 0; q + 1 < d.S.length; q++) { const a = d.S[q], b = d.S[q + 1], r = Math.max(d.w.wl, d.w.wr) + 1; for (let i = Math.floor((Math.min(a.x, b.x) - r) / 16); i <= Math.floor((Math.max(a.x, b.x) + r) / 16); i++) for (let j = Math.floor((Math.min(a.z, b.z) - r) / 16); j <= Math.floor((Math.max(a.z, b.z) + r) / 16); j++) { const c = `${i}_${j}`, l = grid.get(c); l ? l.push([k, q]) : grid.set(c, [[k, q]]); } } });
  const covered = (p: P3, me: number) => (grid.get(`${Math.floor(p[0] / 16)}_${Math.floor(p[2] / 16)}`) ?? []).some(([k, q]) => { if (k === me) return false; const d = D[k], a = d.S[q], b = d.S[q + 1], ux = b.x - a.x, uz = b.z - a.z, L = ux * ux + uz * uz || 1, t = ((p[0] - a.x) * ux + (p[2] - a.z) * uz) / L; if (t < -.002 || t > 1.002) return false; const v = ((p[2] - a.z) * ux - (p[0] - a.x) * uz) / Math.sqrt(L); return v < d.w.wr + .35 && -v < d.w.wl + .35 && Math.abs(a.y + (b.y - a.y) * t - p[1]) < 1.2; });
  const q4 = (sh: Shape, w: Way, a: Sect, b: Sect, v0: number, y0: number, v1: number, y1: number) => sh.quad(at(w, a, v0, y0), at(w, a, v1, y1), at(w, b, v1, y1), at(w, b, v0, y0));
  const depth = (w: Way) => w.link ? 1.25 : 1.9;
  D.forEach((d, k) => {
    const { w, S } = d; if (!w.deck || !w.ys) return; const g = ground.get(w.id), gl = (s: number) => g ? sample(g.gl, s / w.len) : -50, gr = (s: number) => g ? sample(g.gr, s / w.len) : -50;
    const base: Colour = rnd(w.id) < .35 ? PAINT.old : rnd(w.id) > .8 ? PAINT.pale : PAINT.concrete, h = depth(w), W = w.wl + w.wr, low = S.map(q => Math.min(q.y - gl(q.s), q.y - gr(q.s)) < 2.4), tall = S.map(q => Math.max(q.y - gl(q.s), q.y - gr(q.s)) > 4.6);
    const fill = S.slice(1).map((_, i) => !tall[i] && !tall[i + 1] && low[i] && low[i + 1]);
    for (let i = 0; i + 1 < S.length; i++) {
      const a = S[i], b = S[i + 1]; if (spans(w, (a.x + b.x) / 2, (a.z + b.z) / 2)) continue; const c = cell((a.x + b.x) / 2, (a.z + b.z) / 2), l = w.wl + .45, r = w.wr + .45; c.road.tint([255, 255, 255]); surface(c.road, w, a, b);
      for (const side of [-1, 1]) {       
        const E = side > 0 ? w.wr : w.wl, P = at(w, a, side * (E + .2), .3), Q = at(w, b, side * (E + .2), .3); if (covered(P, k) || covered(Q, k)) continue;
        const run = (p: [number, number][], tone: number[]) => { for (let n = 0; n + 1 < p.length; n++) { const [v0, y0] = p[n], [v1, y1] = p[n + 1]; c.con.tint(base, tone[n]); side > 0 ? q4(c.con, w, a, b, E + v0, y0, E + v1, y1) : q4(c.con, w, a, b, -E - v1, y1, -E - v0, y0); } };
        run([[0, 0], [.04, .12], [.14, .62], [.42, .62], [.47, .52], [.47, -.42], [.43, -.46], [.43, -.58]], [.72, .9, 1, .95, .9, .5, .8]);
        for (const y of [.92, 1.2]) c.steel.tint(PAINT.silver, .95).beam(at(w, a, side * (E + .27), y), at(w, b, side * (E + .27), y), .09, .07);
        const n = Math.max(1, Math.round((b.s - a.s) / 2.4)); for (let j = 0; j < n; j++) { const f = (j + .5) / n, A = at(w, a, side * (E + .27), .6), B = at(w, b, side * (E + .27), .6), m: P3 = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]; c.steel.tint(PAINT.silver2, .85).beam(m, [m[0], m[1] + .62, m[2]], .07, .09, [a.rx, 0, a.rz]); }
        const A = at(w, a, side * (E + .1)), B = at(w, b, side * (E + .1)); rails.push(A[0], A[2], B[0], B[2], A[1], B[1], fill[i] ? Math.max(a.y - gl(a.s), b.y - gl(b.s)) + 1 : 1.4);
      }
      if (fill[i]) {       
        for (const side of [-1, 1]) { const v = side * ((side > 0 ? w.wr : w.wl) + .43), A = at(w, a, v, -.5), B = at(w, b, v, -.5), ga = side > 0 ? gr : gl, A0: P3 = [A[0], Math.min(A[1], ga(a.s)) - .6, A[2]], B0: P3 = [B[0], Math.min(B[1], ga(b.s)) - .6, B[2]]; c.con.tint(base, .82); side > 0 ? c.con.quad(A, A0, B0, B) : c.con.quad(B, B0, A0, A); }
        continue;
      }
      const i1 = Math.min(1.7, W * .18), i2 = i1 + .8; c.con.tint(base, .42); q4(c.con, w, a, b, r, -.58, r - i1, -.72); c.con.tint(base, .55); q4(c.con, w, a, b, r - i1, -.72, r - i2, -.5 - h); c.con.tint(PAINT.old, .34); q4(c.con, w, a, b, r - i2, -.5 - h, -l + i2, -.5 - h); c.con.tint(base, .55); q4(c.con, w, a, b, -l + i2, -.5 - h, -l + i1, -.72); c.con.tint(base, .42); q4(c.con, w, a, b, -l + i1, -.72, -l, -.58);
    }
     
    for (let s = 14 + rnd(w.id, 2) * 8; s < w.len - 8; s += 24) { const i = S.findIndex(q => q.s > s) - 1; if (i < 0 || fill[i] || spans(w, S[i].x, S[i].z)) continue; const a = S[i]; const c = cell(a.x, a.z).con; for (const side of [-1, 1]) { const E = (side > 0 ? w.wr : w.wl) + .48, A = at(w, a, side * E, .55), B = at(w, a, side * E, -.57); c.tint(PAINT.black, .35).beam(A, B, .05, .03, [a.rx, 0, a.rz]); } }
     
    const cap = (q: Sect, f: number) => { const c = cell(q.x, q.z).con, A = at(w, q, -w.wl - .4, -.3), B = at(w, q, w.wr + .4, -.3), n: P3[] = [[A[0], Math.min(gl(q.s), A[1]) - .6, A[2]], [B[0], Math.min(gr(q.s), B[1]) - .6, B[2]], B, A]; c.tint(PAINT.old, .55); c.fan(f > 0 ? n.reverse() : n); };
    for (let i = 1; i + 1 < S.length; i++) if (fill[i - 1] !== fill[i]) cap(S[i], fill[i - 1] ? 1 : -1);
  });
  if (x) piers(x, D, index, cell, posts, under, depth);
  const parts: Part[] = []; for (const c of cells.values()) for (const [s, n] of [[c.road, 'road'], [c.con, 'concrete'], [c.steel, 'steel']] as const) { const p = s.done(n); if (p) parts.push(p); }
  return { parts, rails: new Float32Array(rails), posts: new Float32Array(posts), under };
}
 
function ring(p: P3, r: [number, number], a: number, b: number, n = 7) {
  const o: [number, number][] = [], h = Math.max(0, a - b); for (const [end, from] of [[1, -.5], [-1, .5]]) for (let k = 0; k <= n; k++) { const t = (from + k / n) * Math.PI, u = end * h + Math.cos(t) * b, v = Math.sin(t) * b; o.push([p[0] + r[0] * u + r[1] * v, p[2] + r[1] * u - r[0] * v]); }
  return o;
}
function piers(x: Extra, D: { w: Way; S: Sect[] }[], index: Map<number, number>, cell: (x: number, z: number) => { con: Shape }, posts: number[], under: number[], depth: (w: Way) => number) {
  for (let i = 0; i < x.c_e.length;) {
    const n = Math.max(1, x.c_n[i]), k = index.get(x.ids[x.c_e[i]]); if (k === undefined) { i += n; continue; }
    const { w, S } = D[k], s = x.c_s[i] / 10, j = Math.max(0, S.findIndex(q => q.s >= s) - 1); if (spans(w, S[j].x, S[j].z)) { i += n; continue; } const a = S[j], b = S[Math.min(j + 1, S.length - 1)], f = (s - a.s) / (b.s - a.s || 1), L = Math.hypot(a.rx, a.rz), r: [number, number] = [a.rx / L, a.rz / L];
    const q = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f }, under0 = q.y - .5 - depth(w), W = (w.wl + w.wr) / 2, mid = (w.wr - w.wl) / 2, c = cell(q.x, q.z).con, tone: Colour = rnd(w.id, 3) < .4 ? PAINT.old : PAINT.concrete;
    const place = (v: number, y: number): P3 => [q.x + r[0] * v, y, q.z + r[1] * v]; const os = Array.from({ length: n }, (_, m) => x.c_o[i + m] / 10), th = n > 1 ? 1.25 : 0;
    if (n > 1) {       
      const lo = Math.min(...os, mid - W * .5) - .5, hi = Math.max(...os, mid + W * .5) + .5, along: P3 = [r[1] * .8, 0, -r[0] * .8], end = (v: number, y: number, d: number): P3 => { const p = place(v, y); return [p[0] + along[0] * d, p[1], p[2] + along[2] * d]; }, top = under0 + .02, bot = under0 - th, out: [number, number][] = [[lo, top], [lo, top - th * .55], [lo + 1.1, bot], [hi - 1.1, bot], [hi, top - th * .55], [hi, top]];
      for (const d of [1, -1]) { c.tint(tone, .62); const face = out.map(([v, y]) => end(v, y, d)); c.fan(d > 0 ? face : face.reverse()); }
      for (let m = 0; m + 1 < out.length; m++) { c.tint(tone, m === 2 ? .4 : .55); c.quad(end(...out[m], 1), end(...out[m], -1), end(...out[m + 1], -1), end(...out[m + 1], 1)); }
    }
    os.forEach((v, m) => {
      const g = x.c_g[i + m] / 100, R = x.c_r[i + m] / 100, top = under0 - th, p = place(v, 0), single = n === 1, wide = single ? Math.min(W * .42, R * 2.1) : R * 1.05, thick = single ? R * .75 : R * .92, head = single ? Math.min(1.7, (top - g) * .4) : 0, neck = top - head;
      const o = ring(p, r, wide, thick), foot = Math.min(g + 1.3, neck); c.tint(tone, .72).column(o, g - .8, foot, o, 'none', .55); c.tint(tone, .9).column(o, foot, neck, o, 'none', .85);
      if (single) { const o2 = ring(p, r, W * .86, thick * 1.05), hmid = neck + head * .62, o1 = ring(p, r, W * .8, thick * 1.02); c.tint(tone, .62).column(o, neck, hmid, o1, 'none', .8); c.tint(tone, .5).column(o1, hmid, top + .05, o2, 'none', .6); }
      posts.push(p[0], p[2], thick + .1, g, top); if (!single) return; const o3 = ring(p, r, wide, thick); void o3;
      if (top - g > 3.4 && rnd(w.id + i, 9) < .45) under.push(p[0] + r[1] * (thick + .08), g + 3.1, p[2] - r[0] * (thick + .08));       
    }); i += n;
  }
}
