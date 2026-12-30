import { Shape, add, cross, dot, sub, unit, type Colour, type P3, type Part } from './shape';
export interface Mark { id: string; name: string;   line: [number, number][]; len: number;   v0: number; v1: number;   from_: number; step: number; ys: number[]; water: number }
export interface Skin { c: Colour; s: readonly [number, number, number, number] }
export const skin = (c: Colour, a = 0, b = 0, d = 0, e = 0): Skin => ({ c, s: [a, b, d, e] });
export const shade = (k: Skin, f: number): Skin => ({ ...k, c: k.c.map(v => Math.max(0, Math.min(255, Math.round(v * f)))) as unknown as Colour });
export class Mould extends Shape {
  private k = new Uint8Array(4096); private w = new Float32Array(2048); private l = new Uint8Array(4096); private s: readonly number[] = [0, 0, 0, 0]; private at2: readonly [number, number] | null = null; private lamp: readonly number[] = [0, 0, 0, 0];
  use(k: Skin, light = 1) { this.tint(k.c, light); this.s = k.s; return this; }
  shine(r = 0, g = 0, b = 0, a = 0) { this.lamp = [r, g, b, a]; return this; }
  override v(p: P3, nx: number, ny: number, nz: number, x?: readonly number[]) {
    const n = super.v(p, nx, ny, nz, x); if ((n + 1) * 4 > this.k.length) { const k = new Uint8Array(this.k.length * 2), w = new Float32Array(this.w.length * 2), l = new Uint8Array(this.l.length * 2); k.set(this.k); w.set(this.w); l.set(this.l); this.k = k; this.w = w; this.l = l; }
    for (let i = 0; i < 4; i++) { this.k[n * 4 + i] = Math.round(this.s[i] * 255); this.l[n * 4 + i] = Math.round(this.lamp[i] * 255); }
    const q = this.at2, ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); this.w[n * 2] = q ? q[0] : ay > .7 ? p[2] : ax > az ? p[2] : p[0]; this.w[n * 2 + 1] = q ? q[1] : ay > .7 ? p[0] : p[1]; return n;
  }
  face(a: P3, b: P3, c: P3, d: P3, n: P3, uv?: readonly (readonly [number, number])[], xs?: readonly (readonly number[])[]) {
    let m = cross(sub(c, a), sub(d, b)); if (Math.hypot(...m) < 1e-9) return; m = unit(m); const turned = dot(m, n) < 0; if (turned) m = [-m[0], -m[1], -m[2]]; const P = [a, b, c, d], id = P.map((p, i) => { this.at2 = uv ? uv[i] : null; return this.v(p, ...m, xs?.[i]); }); this.at2 = null;
    if (turned) { this.tri(id[0], id[2], id[1]); this.tri(id[0], id[3], id[2]); } else { this.tri(id[0], id[1], id[2]); this.tri(id[0], id[2], id[3]); }
  }
  soft(P: readonly P3[], N: readonly P3[], uv?: readonly (readonly [number, number])[]) { const id = P.map((p, i) => { this.at2 = uv ? uv[i] : null; return this.v(p, ...N[i]); }); this.at2 = null; const m = cross(sub(P[1], P[0]), sub(P[2], P[0])), t = dot(m, N[0]) < 0; for (let i = 2; i < P.length; i++) t ? this.tri(id[0], id[i], id[i - 1]) : this.tri(id[0], id[i - 1], id[i]); }
  lathe(x: number, z: number, y0: number, prof: readonly (readonly [number, number])[], n = 10, sx = 1, sz = 1) {
    let run = 0; for (let k = 0; k < prof.length - 1; k++) {
      const [r0, h0] = prof[k], [r1, h1] = prof[k + 1], L = Math.hypot(r1 - r0, h1 - h0); if (L < 1e-5) continue; const nr = (h1 - h0) / L, ny = (r0 - r1) / L, big = Math.max(r0, r1);
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), p = (r: number, c: number, s: number, h: number): P3 => [x + r * c * sx, y0 + h, z + r * s * sz], m = (c: number, s: number): P3 => unit([nr * c / sx, ny, nr * s / sz]), u0 = a * big, u1 = b * big; this.soft([p(r0, ca, sa, h0), p(r0, cb, sb, h0), p(r1, cb, sb, h1), p(r1, ca, sa, h1)], [m(ca, sa), m(cb, sb), m(cb, sb), m(ca, sa)], [[u0, y0 + run], [u1, y0 + run], [u1, y0 + run + L], [u0, y0 + run + L]]); }
      run += L;
    }
  }
  override done(name: string, tag?: any): Part | null { const p = super.done(name, tag); if (p) { p.attrs.skin = { array: this.k.slice(0, this.n * 4), size: 4, norm: true }; p.attrs.lit = { array: this.l.slice(0, this.n * 4), size: 4, norm: true }; p.attrs.uv = { array: this.w.slice(0, this.n * 2), size: 2 }; } return p; }
}
export class Ropes {
  p: number[] = []; r: number[] = []; c: number[] = []; ix: number[] = [];
  add(a: P3, b: P3, R: number, c: Colour) { const d = unit(sub(b, a)), n = this.p.length / 3; for (const [q, k] of [[a, 2], [a, 3], [b, 3], [b, 2]] as const) { this.p.push(...q); this.r.push(d[0], d[1], d[2], k * 4 + R); this.c.push(c[0], c[1], c[2], 255); } this.ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  done(tag?: any): Part | null { if (!this.ix.length) return null; const n = this.p.length / 3, q = new Int8Array(n * 4); for (let k = 0; k < n; k++) q[k * 4 + 1] = 127; return { name: 'rope', at: [0, 0, 0], tag, index: new Uint32Array(this.ix), attrs: { position: { array: new Float32Array(this.p), size: 3 }, normal: { array: q, size: 4, norm: true }, run: { array: new Float32Array(this.r), size: 4 }, tone: { array: new Uint8Array(this.c), size: 4, norm: true } } }; }
}
export interface Many { name: string; mat: string; part: Part;   from: number; reach: number;   runs: { x: number; z: number; at: Float32Array }[]; shadow: boolean }
export class Site {
  stone = new Mould(); iron = new Mould();   stoneNear = new Mould(); ironNear = new Mould(); glass = new Mould();
  road = new Mould([0, 0, 0], 4); net = new Mould([0, 0, 0], 4); ropes = new Ropes(); many: Many[] = [];
    glow: number[] = [];   lamps: [number, number, number][] = [];
    rails: [number, number, number, number, number][] = [];   posts: [number, number, number][] = [];
    floors: [number, number, number, number, number][] = [];
  private pts: { s: number; x: number; z: number }[] = [];   kids: Site[] = []; private own: boolean;
  constructor(public m: Mark, public of?: Site) {
    const top = of?.m ?? m, [ox, oz] = top.line[0], n = top.line.length - 1, dx = top.line[n][0] - ox, dz = top.line[n][1] - oz, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; let s = 0; this.own = !of; if (of) { for (const k of ['stone', 'iron', 'stoneNear', 'ironNear', 'glass', 'road', 'net', 'ropes', 'many', 'glow', 'lamps'] as const) (this as any)[k] = of[k]; of.kids.push(this); }
    m.line.forEach(([x, z], k) => { if (k) s += Math.hypot(x - m.line[k - 1][0], z - m.line[k - 1][1]); const a = x - ox, b = z - oz; this.pts.push({ s, x: -a * uz + b * ux, z: -(a * ux + b * uz) }); });
  }
  part(line: [number, number][], y: number | [number, number] = 0): Site { let len = 0; line.forEach((p, k) => { if (k) len += Math.hypot(p[0] - line[k - 1][0], p[1] - line[k - 1][1]); }); const [a, b] = typeof y === 'number' ? [y, y] : y; return new Site({ id: this.m.id, name: '', line, len, v0: 0, v1: 0, from_: 0, step: len, ys: [a, b], water: this.m.water }, this.of ?? this); }
  Y = (u: number) => { const y = this.m.ys, t = Math.min(Math.max((u - this.m.from_) / this.m.step, 0), y.length - 1.0001), k = t | 0; return y[k] + (y[k + 1] - y[k]) * (t - k); };
  P = (u: number, v: number, y: number): P3 => { const q = this.pts, n = q.length; if (n === 2 && this.own) return [v, y, -u]; let k = 0; while (k < n - 2 && q[k + 1].s < u) k++; const a = q[k], b = q[k + 1], f = (u - a.s) / (b.s - a.s), r = this.right(u); return [a.x + (b.x - a.x) * f + r[0] * v, y, a.z + (b.z - a.z) * f + r[2] * v]; };
  right = (u: number): P3 => { const q = this.pts, n = q.length; if (n === 2 && this.own) return [1, 0, 0]; const dir = (k: number) => { const a = q[Math.max(0, Math.min(n - 2, k))], b = q[Math.max(0, Math.min(n - 2, k)) + 1], l = Math.hypot(b.x - a.x, b.z - a.z); return [(b.x - a.x) / l, (b.z - a.z) / l]; }; let k = 0; while (k < n - 2 && q[k + 1].s < u) k++; const f = Math.min(1, Math.max(0, (u - q[k].s) / (q[k + 1].s - q[k].s))), a = dir(f < .5 ? k - 1 : k), b = dir(f < .5 ? k : k + 1), g = f < .5 ? f + .5 : f - .5, x = a[0] + (b[0] - a[0]) * g, z = a[1] + (b[1] - a[1]) * g, l = Math.hypot(x, z); return [-z / l, 0, x / l]; };
  steps(a: number, b: number, step: number, also: number[] = []) { const n = Math.max(1, Math.round((b - a) / step)), o = Array.from({ length: n + 1 }, (_, k) => a + (b - a) * k / n); for (const q of also) if (q > a && q < b && !o.some(v => Math.abs(v - q) < .02)) o.push(q); return o.sort((x, y) => x - y); }
  sweep(m: Mould, us: readonly number[], v: number, side: number, prof: readonly (readonly [number, number])[], base: (u: number) => number = this.Y, closed = false, ends = false, light?: (k: number) => number) {
    const n = prof.length - (closed ? 0 : 1); let run = 0; for (let k = 0; k < n; k++) {
      const [d0, h0] = prof[k], [d1, h1] = prof[(k + 1) % prof.length], L = Math.hypot(d1 - d0, h1 - h0); if (L < 1e-5) continue; const no = (h1 - h0) / L, ny = (d0 - d1) / L; if (light) m.light(light(k)); const flat = Math.abs(ny) > .7;
      for (let i = 0; i < us.length - 1; i++) { const a = us[i], b = us[i + 1], ya = base(a), yb = base(b), ra = this.right((a + b) / 2), N: P3 = [ra[0] * no * side, ny, ra[2] * no * side], v0 = flat ? v + d0 : ya + h0, v1 = flat ? v + d1 : ya + h1, w0 = flat ? v0 : yb + h0, w1 = flat ? v1 : yb + h1; m.face(this.P(a, v + d0 * side, ya + h0), this.P(b, v + d0 * side, yb + h0), this.P(b, v + d1 * side, yb + h1), this.P(a, v + d1 * side, ya + h1), N, [[a, v0], [b, w0], [b, w1], [a, v1]]); }
      run += L;
    }
    if (ends) for (const [u, f] of [[us[0], -1], [us[us.length - 1], 1]] as const) { const y = base(u), Q = prof.map(([d, h]) => this.P(u, v + d * side, y + h)), r = this.right(u), N: P3 = [-r[2] * -f, 0, r[0] * -f], id = Q.map(p => m.v(p, N[0], N[1], N[2])); for (let k = 2; k < id.length; k++) { const c = cross(sub(Q[k - 1], Q[0]), sub(Q[k], Q[0])); dot(c, N) < 0 ? m.tri(id[0], id[k], id[k - 1]) : m.tri(id[0], id[k - 1], id[k]); } }
  }
  block(m: Mould, u0: number, u1: number, v0: number, v1: number, y0: number | ((u: number) => number), y1: number | ((u: number) => number), skip = '') {
    const lo = typeof y0 === 'number' ? () => y0 : y0, hi = typeof y1 === 'number' ? () => y1 : y1, P = this.P, r = this.right((u0 + u1) / 2), R: P3 = r, F: P3 = [r[2], 0, -r[0]], L: P3 = [-r[0], 0, -r[2]], B: P3 = [-F[0], 0, -F[2]], a0 = lo(u0), b0 = lo(u1), a1 = hi(u0), b1 = hi(u1);
    if (!skip.includes('r')) m.face(P(u0, v1, a0), P(u1, v1, b0), P(u1, v1, b1), P(u0, v1, a1), R, [[u0, a0], [u1, b0], [u1, b1], [u0, a1]]); if (!skip.includes('l')) m.face(P(u0, v0, a0), P(u1, v0, b0), P(u1, v0, b1), P(u0, v0, a1), L, [[u0, a0], [u1, b0], [u1, b1], [u0, a1]]);
    if (!skip.includes('f')) m.face(P(u1, v0, b0), P(u1, v1, b0), P(u1, v1, b1), P(u1, v0, b1), F, [[v0, b0], [v1, b0], [v1, b1], [v0, b1]]); if (!skip.includes('b')) m.face(P(u0, v0, a0), P(u0, v1, a0), P(u0, v1, a1), P(u0, v0, a1), B, [[v0, a0], [v1, a0], [v1, a1], [v0, a1]]);
    if (!skip.includes('t')) m.face(P(u0, v0, a1), P(u0, v1, a1), P(u1, v1, b1), P(u1, v0, b1), [0, 1, 0], [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]); if (!skip.includes('d')) m.face(P(u0, v0, a0), P(u0, v1, a0), P(u1, v1, b0), P(u1, v0, b0), [0, -1, 0], [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]);
  }
  bar(m: Mould, a: P3, b: P3, w: number, h: number, up: P3 = [0, 1, 0], ends = false) { m.beam(a, b, w, h, up, ends); }
  prism(m: Mould, o: readonly (readonly [number, number])[], y0: number, y1: number, o1 = o, lid = true, soft = false) {
    let A = 0; const n = o.length; for (let k = 0; k < n; k++) { const a = o[k], b = o[(k + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } const turn = A > 0 ? 1 : -1, N = o.map((_, k): P3 => { const a = this.P(...o[k], y0), b = this.P(...o[(k + 1) % n], y0), d = unit(sub(b, a)); return [d[2] * -turn, 0, -d[0] * -turn]; }), c: P3 = [0, 0, 0]; let run = 0; void c;
    const mid = o.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n], [0, 0]), M = this.P(mid[0], mid[1], y0);
    for (let k = 0; k < n; k++) { const q = (k + 1) % n, a = this.P(...o[k], y0), b = this.P(...o[q], y0), e = this.P(...o1[q], y1), f = this.P(...o1[k], y1), L = Math.hypot(b[0] - a[0], b[2] - a[2]), out = sub([(a[0] + b[0]) / 2, y0, (a[2] + b[2]) / 2], M), uv = [[run, y0], [run + L, y0], [run + L, y1], [run, y1]] as [number, number][]; let w = N[k]; if (dot(w, out) < 0) w = [-w[0], 0, -w[2]]; if (soft) { const fix = (v: P3): P3 => dot(v, out) < 0 ? [-v[0], 0, -v[2]] : v, p = unit(add(fix(N[k]), fix(N[(k + n - 1) % n]))), r = unit(add(fix(N[k]), fix(N[q]))); m.soft([a, b, e, f], [p, r, r, p], uv); } else m.face(a, b, e, f, w, uv); run += L; }
    if (lid) { const Q = o1.map(q => this.P(...q, y1)), id = Q.map(p => m.v(p, 0, 1, 0)); for (let k = 2; k < n; k++) { const s = cross(sub(Q[k - 1], Q[0]), sub(Q[k], Q[0])); s[1] < 0 ? m.tri(id[0], id[k], id[k - 1]) : m.tri(id[0], id[k - 1], id[k]); } }
  }
  crowd(name: string, mat: string, part: Part | null, list: number[][], reach: number, shadow = false, from = 0, stretch = 24) {
    if (!part) return; const by = new Map<number, number[][]>(); for (const q of list) { const k = Math.floor(q[0] / stretch); by.get(k)?.push(q) ?? by.set(k, [q]); } const runs = [...by.values()].map(l => { const at = new Float32Array(l.length * 5); let x = 0, z = 0; l.forEach(([u, v, y, turn = 0, lean = 0], k) => { const p = this.P(u, v, y), r = this.right(u); at.set([p[0], y, p[2], turn + Math.atan2(-r[2], r[0]), lean], k * 5); x += p[0] / l.length; z += p[2] / l.length; }); return { x, z, at }; }); this.many.push({ name, mat, part, from, reach, runs, shadow });
  }
  lay(us: readonly number[], v0: number, v1: number, up: number, code: number) { const W = v1 - v0; this.road.tint([255, 255, 255]); for (let i = 0; i < us.length - 1; i++) { const a = us[i], b = us[i + 1]; this.road.face(this.P(a, v0, this.Y(a) + up), this.P(b, v0, this.Y(b) + up), this.P(b, v1, this.Y(b) + up), this.P(a, v1, this.Y(a) + up), [0, 1, 0], undefined, [[0, a, W, code], [0, b, W, code], [W, b, W, code], [W, a, W, code]]); } }
  parts(): Part[] { return [this.stone.done('stone'), this.iron.done('iron'), this.stoneNear.done('stone', 'near'), this.ironNear.done('iron', 'near'), this.glass.done('glass'), this.road.done('road'), this.net.done('net'), this.ropes.done()].filter(p => !!p) as Part[]; }
}
export function arch(u0: number, u1: number, spring: number, rise: number, n: number, kind: 'segment' | 'ellipse' = 'segment') {
  const w = (u1 - u0) / 2, c = (u0 + u1) / 2, o: { u: number; y: number; nu: number; ny: number; s: number }[] = []; let s = 0; if (kind === 'segment') { const R = (w * w + rise * rise) / (2 * rise), a = Math.asin(Math.min(1, w / R)) * (rise > w ? 1 : 1), yc = spring + rise - R; for (let k = 0; k <= n; k++) { const t = -a + 2 * a * k / n; o.push({ u: c + Math.sin(t) * R, y: yc + Math.cos(t) * R, nu: Math.sin(t), ny: Math.cos(t), s: 0 }); } }
  else for (let k = 0; k <= n; k++) { const t = Math.PI * (1 - k / n), x = Math.cos(t), y = Math.sin(t), l = Math.hypot(x / w, y / rise); o.push({ u: c + x * w, y: spring + y * rise, nu: x / w / l, ny: y / rise / l, s: 0 }); }
  for (let k = 1; k <= n; k++) o[k].s = s += Math.hypot(o[k].u - o[k - 1].u, o[k].y - o[k - 1].y); return o;
}
export const ROAD = { yl: 8, yr: 16, two: 32, edges: 64, tar: 0, flags: 256, cycle: 512, resin: 768, planks: 1024, slab: 1280 };
export type { Colour, P3, Part };
