import { Mould, Site, arch, shade, skin, type Mark, type P3, type Skin } from './kit'; import { deck, type Lane } from './deck';
export interface Masonry {
    piers: number[]; half: number;   from: number; to: number; ends: [number, number];
  spring: number;   crown: number; kind: 'segment' | 'ellipse';   ring: number;   v: [number, number];
  wall: Skin; hewn: Skin; trim: Skin; ringSkin: Skin;   stone: number;
    nose: 'round' | 'point'; reach: number;   die: 'scroll' | 'plain' | 'drum'; high: number;
  baluster: [number, number][]; gap: number; brackets: number; lanes: Lane[];
    under?: [number, number, number]; glowRail?: boolean;
}
const rnd = (a: number, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.547; return s - Math.floor(s); };
export function masonry(m: Mark, o: Masonry): Site {
  const s = new Site(m), { Y, P } = s, S = s.stone, N = s.stoneNear, [v0, v1] = o.v, W = v1 - v0, bays: [number, number][] = [], edge = [o.from, ...o.piers.flatMap(p => [p - o.half, p + o.half]), o.to]; for (let k = 0; k < edge.length; k += 2) bays.push([edge[k], edge[k + 1]]);
  const corn = (u: number) => Y(u) - .12;
  bays.forEach(([a, b], bay) => {
    const top = Math.min(Y(a + (b - a) * .5), Y(a) + .5, Y(b) + .5) - o.crown, rise = Math.max(1.2, top - o.spring), A = arch(a, b, o.spring, rise, 28, o.kind), out = A.map(q => ({ u: q.u + q.nu * o.ring, y: q.y + q.ny * o.ring }));
    const cuts = [v0, v0 + 1.2, v0 + 4, (v0 + v1) / 2, v1 - 4, v1 - 1.2, v1], dim = (v: number, q: number) => { const d = Math.min(v - v0, v1 - v), low = Math.sin(q / 28 * Math.PI); return (.24 + .5 * Math.exp(-d / 2.6)) * (1 - .28 * low); }; if (o.under) S.shine(...o.under, .5);
    for (let k = 0; k < A.length - 1; k++) for (let c = 0; c < cuts.length - 1; c++) { const p = A[k], q = A[k + 1], x = cuts[c], y = cuts[c + 1]; S.use(o.wall, dim((x + y) / 2, k + .5)); S.soft([P(p.u, x, p.y), P(p.u, y, p.y), P(q.u, y, q.y), P(q.u, x, q.y)], [p, p, q, q].map(g => [0, -g.ny, g.nu] as P3), [[x, p.s], [y, p.s], [y, q.s], [x, q.s]]); } S.shine();
    for (const [v, g] of [[v0, -1], [v1, 1]] as const) {
      const F: P3 = [g, 0, 0], at = (u: number, y: number, d = 0) => P(u, v + g * d, y);
      S.use(o.wall, .96); const xs = [a, ...out.map(q => q.u).filter(u => u > a && u < b), b]; const high = (u: number) => { for (let k = 0; k < out.length - 1; k++) if (u >= out[k].u - 1e-6 && u <= out[k + 1].u + 1e-6) return out[k].y + (out[k + 1].y - out[k].y) * (u - out[k].u) / (out[k + 1].u - out[k].u || 1); return u < out[0].u ? out[0].y : out[out.length - 1].y; };
      for (let k = 0; k < xs.length - 1; k++) { const p = xs[k], q = xs[k + 1], h0 = high(p) - .03, h1 = high(q) - .03, t0 = corn(p) - .2, t1 = corn(q) - .2; if (t0 > h0 || t1 > h1) S.face(at(p, Math.min(h0, t0)), at(q, Math.min(h1, t1)), at(q, t1), at(p, t0), F, [[p, h0], [q, h1], [q, t1], [p, t0]]); }
      const L = A[A.length - 1].s, n = o.stone ? (Math.round(L / o.stone) | 1) : 24, on = (t: number) => { const w = t * L; let k = 0; while (k < A.length - 2 && A[k + 1].s < w) k++; const p = A[k], q = A[k + 1], f = (w - p.s) / (q.s - p.s); return { u: p.u + (q.u - p.u) * f, y: p.y + (q.y - p.y) * f, nu: p.nu + (q.nu - p.nu) * f, ny: p.ny + (q.ny - p.ny) * f }; };
      for (let k = 0; k < n; k++) { const j = o.stone ? .006 / L : 0, p = on(k / n + j), q = on((k + 1) / n - j), key = o.stone && k === (n - 1) / 2, d = key ? .1 : .055, R = o.ring * (key ? 1.16 : 1), i0 = at(p.u, p.y, d), i1 = at(q.u, q.y, d), e0 = at(p.u + p.nu * R, p.y + p.ny * R, d), e1 = at(q.u + q.nu * R, q.y + q.ny * R, d), back = (x: P3): P3 => [x[0] - g * (d + .02), x[1], x[2]], f = o.stone ? .9 + rnd(k, bay * 7 + g) * .2 : 1, uv = [[k / n * L, 0], [(k + 1) / n * L, 0], [(k + 1) / n * L, R], [k / n * L, R]] as [number, number][];
        S.use(shade(o.ringSkin, f), .98).face(i0, i1, e1, e0, F, uv); S.light(.75).face(e0, e1, back(e1), back(e0), [0, p.ny, -p.nu]); S.light(.5).face(i0, i1, back(i1), back(i0), [0, -p.ny, p.nu]); if (o.stone) { S.light(.45); S.face(i1, e1, back(e1), back(i1), [0, 0, -1]); S.face(i0, e0, back(e0), back(i0), [0, 0, 1]); } }
    }
  });
  o.piers.forEach((p, k) => {
    const h = o.half, r = o.reach, tip = (g: number, grow: number): [number, number][] => { const v = g < 0 ? v0 : v1, w = h + grow, R = r + grow; if (o.nose === 'point') return [[p - w, v], [p - w * .62, v + g * R * .52], [p, v + g * R], [p + w * .62, v + g * R * .52], [p + w, v]]; return Array.from({ length: 13 }, (_, i) => { const t = Math.PI * i / 12; return [p - Math.cos(t) * w, v + g * Math.sin(t) * R] as [number, number]; }); }, ring = (grow: number) => [...tip(-1, grow), ...tip(1, grow).reverse()], soft = o.nose === 'round';
    S.use(o.wall, .9); s.block(S, p - h, p + h, v0, v1, o.spring - .2, Y(p) - .3, 'dfbt');
    S.use(o.hewn, .8); s.prism(S, ring(.5), -3, 1.45, ring(.5), true, false); s.prism(S, ring(.5), 1.45, 1.8, ring(.16), true, false); s.prism(S, ring(.12), 1.8, o.spring - .5, ring(.06), false, soft); S.use(o.trim, .9); s.prism(S, ring(.2), o.spring - .5, o.spring - .16, ring(.2), true, soft); s.prism(S, ring(.2), o.spring - .16, o.spring + .02, ring(.02), true, soft);
    for (const g of [-1, 1]) {
      const v = g < 0 ? v0 : v1, base = tip(g, .02), w = h * .8, d = .62, q = (grow: number): [number, number][] => [[p - w - grow, v], [p - w - grow, v + g * (d + grow)], [p + w + grow, v + g * (d + grow)], [p + w + grow, v]];
      const cap: [number, number][] = base.map(([u, x]) => [p + (u - p) * .8, v + (x - v) * (d / r) * .98]); S.use(o.trim, .92); s.prism(S, base, o.spring, o.spring + (o.nose === 'round' ? .75 : .95), cap, true, soft);
      const y = Y(p); if (o.glowRail) S.shine(1, .82, .55, .42); S.use(o.wall, .97); s.prism(S, q(0), o.spring + .3, y - .75, q(0), false); S.shine(); S.use(o.trim, .95); s.prism(S, q(.07), y - .85, y - .68, q(.07), true);
    }
    void k;
  });
  for (const [a, b, e] of [[o.ends[0], o.from, 0], [o.to, o.ends[1], 1]] as const) for (const [v, g] of [[v0, -1], [v1, 1]] as const) {
    S.use(o.wall, .92); s.block(S, a, b, g < 0 ? v : v - 1, g < 0 ? v + 1 : v, -3, u => corn(u) - .2, g < 0 ? 'rt' : 'lt'); const c = e ? o.to + .9 : o.from - .9; s.block(S, c - .9, c + .9, g < 0 ? v - .62 : v, g < 0 ? v : v + .62, -3, u => Y(u) - .7, (g < 0 ? 'r' : 'l') + 'd'); S.use(o.hewn, .85); s.block(S, c - 1.15, c + 1.15, g < 0 ? v - .85 : v, g < 0 ? v : v + .85, -3, o.spring - .2, (g < 0 ? 'r' : 'l') + 'd'); }
  S.use(o.wall, .3); for (const [u, f] of [[o.from, 'b'], [o.to, 'f']] as const) s.block(S, f === 'b' ? u - .6 : u, f === 'b' ? u : u + .6, v0, v1, -3, o.spring, f === 'b' ? 'bdlrt' : 'fdlrt');
  const dies = [o.from - .9, ...o.piers, o.to + .9], us = s.steps(o.ends[0], o.ends[1], 3, dies), cs = s.steps(o.ends[0], o.ends[1], 1.5);
  for (const [v, g] of [[v0, -1], [v1, 1]] as const) {
    const w = (d: number) => v + g * d; S.use(o.trim, 1); s.sweep(S, us, v, g, [[0, -.34], [.06, -.34], [.1, -.27], [.13, -.24], [.36, -.18], [.36, -.02], [.31, .02], [-.02, .05]], Y, false, true, k => [.6, .6, .5, .45, .9, .95, 1][k]);
    if (o.brackets) { const b = new Mould(); b.use(o.trim, .8); b.block(0, -.12, -.09, .2, 0, .09, 'uV'); b.block(0, -.2, -.075, .12, -.1, .075, 'uV'); const l: number[][] = []; for (let u = o.ends[0] + .3; u < o.ends[1]; u += o.brackets) if (!dies.some(d => Math.abs(d - u) < o.half)) l.push([u, w(.05), Y(u) - .2, g > 0 ? 0 : Math.PI]); s.crowd('bracket', 'stone', b.done('stone'), l, 150); }
    const lo = .2, hi = o.high; S.use(o.trim, 1); if (o.glowRail) S.shine(.95, 1, .98, .62); s.sweep(S, us, v, g, [[.02, .02], [.02, lo], [-.4, lo], [-.4, .02]], Y, false, true); s.sweep(S, us, v, g, [[.04, hi - .17], [.04, hi - .05], [-.02, hi], [-.36, hi], [-.42, hi - .05], [-.42, hi - .17], [-.36, hi - .21], [-.02, hi - .21]], Y, true, true); S.shine();
    const B = new Mould(); B.use(o.trim, .92); if (o.glowRail) B.shine(.95, 1, .98, .5); const H = hi - .21 - lo, top = o.baluster[o.baluster.length - 1][1]; B.block(-.085, 0, -.085, .085, .06, .085, 'v'); B.lathe(0, 0, 0, o.baluster.map(([r, y]) => [r, .05 + y / top * (H - .1)] as [number, number]), 10); B.block(-.08, H - .06, -.08, .08, H, .08, 'V'); const F = new Mould(); F.use(o.trim, .8); if (o.glowRail) F.shine(.95, 1, .98, .5); F.block(-.07, 0, -.07, .07, H, .07, 'vV'); const l: number[][] = [];
    const ds = [o.ends[0], ...dies, o.ends[1]]; for (let k = 0; k < ds.length - 1; k++) { const a = ds[k] + (k ? 1.15 : .3), b = ds[k + 1] - (k < ds.length - 2 ? 1.15 : .3), n = Math.floor((b - a) / o.gap); if (n < 2) continue; for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; l.push([u, w(-.19), Y(u) + lo]); } if (b - a > 11) { const u = (a + b) / 2; S.use(o.trim, 1); s.block(S, u - .32, u + .32, Math.min(w(.01), w(-.39)), Math.max(w(.01), w(-.39)), q => Y(q) + lo, q => Y(q) + hi - .2, 'dt'); } }
    s.crowd('baluster', 'stone', B.done('stone'), l, 45); s.crowd('baluster far', 'stone', F.done('stone'), l, 700, false, 45);
    for (const u of dies) die(s, S, o, u, v, g);
    void N; for (let k = 0; k < us.length - 1; k++) s.rails.push([us[k], w(-.4), us[k + 1], w(-.4), 1.4]);
  }
  deck(s, o.lanes, o.ends[0], o.ends[1]); void W; return s;
}
function die(s: Site, S: Mould, o: Masonry, u: number, v: number, g: number) {
  const y = s.Y(u), a = (x: number) => v + g * x, box = (hu: number, d0: number, d1: number, y0: number, y1: number, sk = '') => s.block(S, u - hu, u + hu, Math.min(a(d0), a(d1)), Math.max(a(d0), a(d1)), y + y0, y + y1, sk), H = o.high;
  S.use(o.trim, 1);
  if (o.die === 'drum') { const p = s.P(u, a(-.02), 0); S.lathe(p[0], p[2], y - .05, [[1.02, 0], [1.02, .3], [.9, .36], [.9, H - .1], [.98, H - .04], [1.06, H + .04], [1.06, H + .16], [.9, H + .24], [0, H + .4]], 20); return; }
  box(1.12, -.52, .74, -.12, .3); box(.95, -.42, .64, .3, H + .02, 'd'); box(1.06, -.52, .74, H + .02, H + .17);
  if (o.die === 'scroll') {
    box(.78, -.38, .6, H + .17, H + .5, 'd'); box(.88, -.46, .68, H + .5, H + .62); S.lathe(...((q: P3) => [q[0], q[2]] as [number, number])(s.P(u, a(.11), 0)), y + H + .62, [[.5, 0], [.5, .06], [.4, .16], [.44, .22], [.3, .32], [0, .36]], 16, 1, 1.35);
    for (const e of [-1, 1]) for (const d of [-.44, .66]) { const pts: [number, number, number][] = []; for (let k = 0; k <= 22; k++) { const t = k / 22 * Math.PI * 3.1, r = .19 * (1 - k / 30); pts.push([e * (.98 + Math.cos(t) * r * -1), H + .33 + Math.sin(t) * r, r]); } for (let k = 0; k < 22; k++) { const [p0, q0] = pts[k], [p1, q1] = pts[k + 1]; S.beam(s.P(u + p0, a(d), y + q0), s.P(u + p1, a(d), y + q1), .05, .045 * (1 - k / 40), [s.right(u)[0], 0, s.right(u)[2]]); } }
    for (const e of [-1, 1]) { const x = u + e * .98, q = s.P(x, a(.1), 0); void q; s.block(S, Math.min(x, x + e * .16), Math.max(x, x + e * .16), Math.min(a(-.4), a(.62)), Math.max(a(-.4), a(.62)), y + H + .17, y + H + .36); }
  } else { box(.84, -.34, .56, H + .17, H + .3); }
}
export const GRANITE = { pale: skin([172, 170, 163], .36, .12, .42, .8), wall: skin([166, 164, 157], .4, .16, .52, .8), hewn: skin([142, 139, 130], .46, .85, .6, .6), trim: skin([176, 174, 167], 0, .06, .34, .9), ring: skin([170, 168, 160], 0, .14, .46, .8) };
  export const BULB: [number, number][] = [[.062, 0], [.066, .05], [.05, .09], [.074, .2], [.082, .28], [.07, .38], [.046, .52], [.042, .64], [.056, .7], [.044, .74], [.06, .82]];
