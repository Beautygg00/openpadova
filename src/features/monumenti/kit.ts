/** Hand tools of Padova's monuments, on top of the landmarks' modelling kit (Shape, paints, material).
 *  Local axes: the front looks along +z, x to the right as seen from outside, y up from the pavement. */
import { add, ASHLAR, BRICK, BRONZED, cross, LEAD, PANE, RUSTIC, TAU, TILE, rnd, sub, unit, WOOD, type P2, type Paint, type Shape, type V } from '../landmarks/kit';
import { cornice, finial, hole, mould, offset, pierced } from '../landmarks/parts';
export * from '../landmarks/kit'; export { cornice, finial, hole, mould, offset, pierced };
export { along, column, disc, flag, on, punched, rail, tracery, rose, corinthian, dentils, type Hole } from '../landmarks/parts';
type More = Partial<Paint>; const mk = (p: Paint) => (o: More = {}): Paint => ({ ...p, ...o });
export const mattone = mk({ c: 0x98694a, s: BRICK, win: [.27, .075], rough: .94, vary: .6, soot: .1, rain: .3 }), pietra = mk({ c: 0xd9d3c4, s: ASHLAR, win: [12, 12], rough: .85, vary: 0, soot: .12, rain: .18 }), conci = mk({ c: 0xc3baa6, s: ASHLAR, win: [1, .45], rough: .88, vary: .3, soot: .15, rain: .4 }), bugnato = mk({ c: 0xbdb39d, s: ASHLAR, win: [.95, .42], work: RUSTIC, rough: .9, vary: .3, soot: .2, rain: .4 }), intonaco = mk({ c: 0xddd2b8, rough: .94, soot: .12, rain: .22 }), piombo = mk({ c: 0x929da4, s: LEAD, win: [.7, 0], rough: .62, metal: .08, rain: .35 }), coppi = mk({ c: 0x8c553c, s: TILE, win: [.19, .36], rough: .9 }), vetro = mk({ c: 0x34332f, s: PANE, win: [.93, .95, .06, .2], glow: .3, rough: .4 }), legno = mk({ c: 0x4b382a, s: WOOD, win: [.16, 0], rough: .65 }), buio = mk({ c: 0x14120f, rough: 1 }), bronzo = mk({ c: 0x3c4f45, s: BRONZED, rough: .5, metal: .35, rain: .9 }), ferro = mk({ c: 0x26282a, rough: .5, metal: .2 });
export interface Monumento { name: string; x: number; z: number; /** World way of the front: (sin, cos). */ yaw: number; r: number; h: number; near?: number; mid?: number; /** Solid stretches for bikes: x0, z0, x1, z1, width; local. */ muri?: number[][]; /** Floors one may ride on: x0, z0, x1, z1, height; local. */ piani?: number[][]; build(s: Shape): void }
/** World places into the frame of a monument. */
export const frame = (x: number, z: number, yaw: number) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (X: number, Z: number): P2 => [(X - x) * c - (Z - z) * s, (X - x) * s + (Z - z) * c]; };
/** Solid stretches along an open line of walls, left to right seen from outside; the thickness goes inwards. */
export const contorno = (r: P2[], w = -.4) => r.slice(1).map((b, k) => [r[k][0], r[k][1], b[0], b[1], w]);
/** Polygon in the x-y plane, thick towards -z: front, rim and (back) the other side. */
export function lastra(s: Shape, p: P2[], z: number, deep: number, back = false, skip: (k: number) => boolean = () => false) {
  let a = 0; p.forEach((q, i) => { const w = p[(i + 1) % p.length]; a += q[0] * w[1] - q[1] * w[0]; }); const r = a > 0 ? p : [...p].reverse(); s.at(0, 0, z, () => s.flat(r.map(q => [q[0], -q[1]] as P2), 0), 0, 1, Math.PI / 2); if (back) s.at(0, 0, z - deep, () => s.flat(r.map(q => [q[0], -q[1]] as P2), 0, false), 0, 1, Math.PI / 2);
  if (deep > 0) r.forEach((q, i) => { const w = r[(i + 1) % r.length]; if (!skip(i)) s.quad([q[0], q[1], z - deep], [w[0], w[1], z - deep], [w[0], w[1], z], [q[0], q[1], z]); });
}
/** Band along an open line in the x-y plane (left foot, over the top, right foot), growing to the outside from w0 to w1, standing out by o. */
export function nastro(s: Shape, p: P2[], w0: number, w1: number, o: number, z = 0, closed = false) {
  const n = p.length, m = p.map((c, k) => { const a = p[closed ? (k + n - 1) % n : Math.max(0, k - 1)], b = p[closed ? (k + 1) % n : Math.min(n - 1, k + 1)], u = [c[0] - a[0], c[1] - a[1]], v = [b[0] - c[0], b[1] - c[1]], N = (e: number[]) => { const l = Math.hypot(e[0], e[1]); return l < 1e-6 ? null : [-e[1] / l, e[0] / l]; }, i = N(u) ?? N(v)!, j = N(v) ?? i, t = [i[0] + j[0], i[1] + j[1]], q = Math.max(.5, t[0] * i[0] + t[1] * i[1]); return [t[0] / q * 1, t[1] / q * 1]; }), P = (k: number, w: number, e: number): V => [p[k][0] + m[k][0] * w, p[k][1] + m[k][1] * w, z + e];
  for (let k = 0; k < (closed ? n : n - 1); k++) { const j = (k + 1) % n; s.quad(P(k, w0, o), P(j, w0, o), P(j, w1, o), P(k, w1, o)); s.quad(P(k, w1, o), P(j, w1, o), P(j, w1, 0), P(k, w1, 0)); if (!s.lod || o > .25) s.quad(P(k, w0, 0), P(j, w0, 0), P(j, w0, o), P(k, w0, o)); }
}
export const cerchio = (x: number, y: number, r: number, n: number): P2[] => Array.from({ length: n }, (_, k) => [x - Math.cos(k / n * TAU) * r, y + Math.sin(k / n * TAU) * r]);
/** The line of an arch without its feet. */
export const curva = (c: number, half: number, spring: number, p: number, n: number) => hole(c, half, spring, spring, p, n).slice(1, -1);
/** Wall carried by open arches: front, soffits and back. */
export function arcata(s: Shape, x0: number, x1: number, top: number, spring: number, C: { c: number; half: number; s?: number }[], p: number, deep: number, o: { back?: boolean; n?: number; soffit?: Paint } = {}) {
  const n = o.n ?? (s.lod ? 4 : 10), base = C[0].s ?? spring, line: P2[] = [[x0, base]], wall = s.paintNow, A = C.map(a => curva(a.c, a.half, a.s ?? spring, p, n)); for (const a of A) line.push(...a); line.push([x1, C[C.length - 1].s ?? spring], [x1, top], [x0, top]); const g = line.filter((q, i) => !i || Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]) > 1e-4), f = (z: number, up: boolean) => s.at(0, 0, z, () => s.flat(g.map(q => [q[0], -q[1]] as P2), 0, up), 0, 1, Math.PI / 2); f(0, true); if (o.back !== false) f(-deep, false);
  s.paint(o.soffit ?? { ...wall, ao: (wall.ao ?? 1) * .8 }); for (const a of A) for (let k = 0; k < a.length - 1; k++) s.quad([a[k][0], a[k][1], 0], [a[k][0], a[k][1], -deep], [a[k + 1][0], a[k + 1][1], -deep], [a[k + 1][0], a[k + 1][1], 0]); s.paint(wall); return A;
}
/** Groined vault over a bay, seen from below. */
export function crociera(s: Shape, x0: number, x1: number, z0: number, z1: number, y: number, rise: number, p = 0) {
  const n = s.lod ? 4 : 12, bow = (t: number) => { const u = Math.min(1, Math.abs(t * 2 - 1)); if (!p) return Math.sqrt(1 - u * u); const R = 1 + p; return Math.sqrt(Math.max(0, R * R - (p + u) ** 2)) / Math.sqrt(R * R - p * p); }, h = (i: number, k: number) => y + rise * Math.max(bow(i / n), bow(k / n)), P = (i: number, k: number): V => [x0 + (x1 - x0) * i / n, h(i, k), z0 + (z1 - z0) * k / n];
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) s.quad(P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1));
}
/** Roof planes over a ring that lean in to a smaller one. */
export function padiglione(s: Shape, r: P2[], y: number, h: number, k = .02, out = .5) {
  let a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; a += p[1] * q[0] - p[0] * q[1]; }); const o = offset(a > 0 ? r : [...r].reverse(), out), m: P2 = [o.reduce((t, p) => t + p[0], 0) / o.length, o.reduce((t, p) => t + p[1], 0) / o.length]; s.prism(o, y, y + .12, { bottom: true, top: false }); s.prism(o, y + .12, y + h, { scale: k, mid: m, top: k > .05 });
}
/** Gabled roof over a rectangle with the ridge along z (or x), eaves standing out. */
export function falde(s: Shape, x0: number, x1: number, z0: number, z1: number, y: number, h: number, o = .5, along: 'x' | 'z' = 'z') {
  const t = .14, go = (a0: number, a1: number, b0: number, b1: number) => { const m = (a0 + a1) / 2, d = o * h / ((a1 - a0) / 2); for (const q of [-1, 1]) { const e = m + q * ((a1 - a0) / 2 + o), P = (a: number, yy: number, b: number): V => [a, yy, b], y0 = y - d; if (q > 0) { s.quad(P(e, y0 + t, b1), P(e, y0 + t, b0), P(m, y + h + t, b0), P(m, y + h + t, b1)); s.quad(P(e, y0, b1), P(e, y0, b0), P(e, y0 + t, b0), P(e, y0 + t, b1)); s.quad(P(m, y + h, b1), P(m, y + h, b0), P(e, y0, b0), P(e, y0, b1)); } else { s.quad(P(e, y0 + t, b0), P(e, y0 + t, b1), P(m, y + h + t, b1), P(m, y + h + t, b0)); s.quad(P(e, y0, b0), P(e, y0, b1), P(e, y0 + t, b1), P(e, y0 + t, b0)); s.quad(P(m, y + h, b0), P(m, y + h, b1), P(e, y0, b1), P(e, y0, b0)); }
    for (const [b, w] of [[b1, 1], [b0, -1]]) w * q > 0 ? s.quad(P(m, y + h, b), P(e, y0, b), P(e, y0 + t, b), P(m, y + h + t, b)) : s.quad(P(e, y0, b), P(m, y + h, b), P(m, y + h + t, b), P(e, y0 + t, b)); } };
  if (along === 'z') go(x0, x1, z0, z1); else s.at(0, 0, 0, () => go(-z1, -z0, x0, x1), Math.PI / 2);
}
/** Round or many-sided drum of flat bays, each with an opening cut in. */
export function tamburo(s: Shape, r: number, y0: number, y1: number, n: number, w: { w: number; a: number; b: number; p?: number; every?: number; frame?: Paint; pane?: Paint } | null, a0 = 0) {
  const wall = s.paintNow, half = r * Math.tan(Math.PI / n); for (let k = 0; k < n; k++) s.at(0, 0, 0, () => s.at(0, 0, r, () => {
    if (!w || w.every && k % w.every) { s.quad([-half, y0, 0], [half, y0, 0], [half, y1, 0], [-half, y1, 0]); return; } const p = hole(0, w.w / 2, w.a, w.b, w.p ?? -1, 5); pierced(s, [[-half, y0], [half, y0], [half, y1], [-half, y1]], [p], .35, w.pane ?? vetro()); if (w.frame && !s.lod) { s.paint(w.frame); nastro(s, p, 0, .16, .07); s.box(0, w.a - .14, .06, w.w + .5, .14, .16, 'b'); } s.paint(wall);
  }), a0 + k / n * TAU);
}
export const anello = (s: Shape, r: number, y: number, h: number, o: number, n = 48) => s.lathe([[r, y], [r + o * .35, y + h * .15], [r + o * .4, y + h * .5], [r + o * .95, y + h * .6], [r + o, y + h], [r - .05, y + h + .03]], s.lod > 1 ? 10 : s.lod ? 24 : n, { soft: 30 });
/** Lead dome with standing seams, r wide, h high. */
export function cupola(s: Shape, y: number, r: number, h: number, ribs = 28, top = 0) {
  const m = s.lod > 1 ? 4 : s.lod ? 7 : 16, n = s.lod > 1 ? 10 : s.lod ? 24 : 56, e = Math.acos(Math.min(1, top / r)), pr = Array.from({ length: m + 1 }, (_, k): P2 => { const a = e * k / m; return [Math.max(top, r * Math.cos(a)), y + h * Math.sin(a) / Math.sin(e)]; }); s.lathe(pr, n, { soft: 60 }); if (s.lod > 1 || !ribs) return; const q = s.lod ? ribs / 2 : ribs;
  for (let k = 0; k < q; k++) { const a = k / q * TAU, x = Math.sin(a), z = Math.cos(a); for (let i = 0; i < m; i++) { const [r0, y0] = pr[i], [r1, y1] = pr[i + 1], w = .09, u: V = [z, 0, -x], A: V = [x * r0, y0, z * r0], B: V = [x * r1, y1, z * r1], N = unit(cross(sub(B, A), u)), g = N[0] * x + N[2] * z + N[1] > 0 ? 1 : -1, t: V = [N[0] * g, N[1] * g, N[2] * g], C = add(A, t, .08), D = add(B, t, .08); s.quad(add(C, u, -w / 2), add(C, u, w / 2), add(D, u, w / 2), add(D, u, -w / 2)); s.quad(add(A, u, -w), add(C, u, -w / 2), add(D, u, -w / 2), add(B, u, -w)); s.quad(add(C, u, w / 2), add(A, u, w), add(B, u, w), add(D, u, w / 2)); } }
}
/** Lantern with arched openings, its own little dome and a cross; returns the height of its top. */
export function lanterna(s: Shape, y: number, r: number, h: number, wall: Paint, roof: Paint, cap = .8, n = 8) {
  s.paint(wall); s.lathe([[r * 1.5, y - .3], [r * 1.5, y + h * .1], [r * 1.15, y + h * .14]], s.lod ? 10 : 24, { soft: 30 }); if (s.lod > 1) s.lathe([[r, y], [r, y + h]], 6); else { tamburo(s, r, y + h * .12, y + h * .88, n, { w: r * .42, a: y + h * .22, b: y + h * .66, p: 0, pane: buio() }); if (!s.lod) for (let k = 0; k < n; k++) { const a = (k + .5) / n * TAU; s.rod([Math.sin(a) * r * 1.12, y + h * .14, Math.cos(a) * r * 1.12], [Math.sin(a) * r * 1.12, y + h * .86, Math.cos(a) * r * 1.12], r * .1, 8); } } s.paint(wall); anello(s, r, y + h * .86, h * .12, r * .4, 24); s.paint(roof); cupola(s, y + h, r * 1.12, r * cap * 1.3, 8); return y + h + r * cap * 1.3;
}
/** Courses that stand out of a raw brick wall, a little ragged; holes for scaffolding between them. free(x, y): there is wall here. */
export function filari(s: Shape, x0: number, x1: number, y0: number, y1: number, free: (x: number, y: number) => boolean, seed = 1, step = .62) {
  if (s.lod > 1) return; const w = s.paintNow, n = Math.round((y1 - y0) / step); for (let k = 0; k < n; k++) { if (s.lod && k % 2) continue; const y = y0 + (k + .25 + rnd(k, seed) * .4) * step, o = (s.lod ? .1 : .03) + rnd(k, seed + 3) * .035, h = s.lod ? .16 : .075, q = Math.max(1, Math.round((x1 - x0) / .9)), L = (x1 - x0) / q; let from = -1; const put = (a: number, b: number) => { a += rnd(k, a + seed) * .35; b -= rnd(k, b + seed + 5) * .35; s.paint({ ...w, c: tinta(w.c, .92 + rnd(k, a + 9) * .22) }); s.quad([a, y, o], [b, y, o], [b, y + h, o], [a, y + h, o]); s.quad([a, y + h, o], [b, y + h, o], [b, y + h, 0], [a, y + h, 0]); s.paint({ ...w, ao: .72 }); s.quad([a, y, 0], [b, y, 0], [b, y, o], [a, y, o]); if (!s.lod) s.quad([a, y - .03, .012], [b, y - .03, .012], [b, y, .012], [a, y, .012]); };
    for (let i = 0; i <= q; i++) { const ok = i < q && free(x0 + (i + .5) * L, y) && free(x0 + i * L, y) && free(x0 + (i + 1) * L, y) && rnd(i * 31 + k, seed + 7) > .06; if (ok && from < 0) from = i; if (!ok && from >= 0) { put(x0 + from * L, x0 + i * L); from = -1; } } }
  if (!s.lod) { s.paint(buio()); for (let j = 0; j * 1.9 + 1.4 < y1 - y0; j++) for (let i = 0; i * 2.6 + 1 < x1 - x0; i++) { const x = x0 + 1 + i * 2.6 + rnd(i, j + seed) * .5, y = y0 + 1.4 + j * 1.9 + rnd(j, seed) * .12; if (free(x - .3, y) && free(x + .3, y + .3)) s.quad([x, y, .03], [x + .17, y, .03], [x + .17, y + .2, .03], [x, y + .2, .03]); } } s.paint(w);
}
export const tinta = (c: number, k: number) => { const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return f(c >> 16 & 255) << 16 | f(c >> 8 & 255) << 8 | f(c & 255); };
/** Steps in front of a stretch of wall: n of them down from height h, going out along +z. */
export function gradini(s: Shape, x0: number, x1: number, z: number, h: number, n: number, land: number, tread = .36) { for (let k = 0; k < n; k++) { const d = land + (n - 1 - k) * tread, y0 = k * h / n, y1 = (k + 1) * h / n; s.box((x0 + x1) / 2, k ? y0 : -.1, z + d / 2, x1 - x0 + (n - 1 - k) * tread * 2, y1 - y0 + (k ? 0 : .1), d, 'ub'); } }
export const RUSTICO = RUSTIC;
