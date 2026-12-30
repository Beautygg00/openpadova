export type P3 = readonly [number, number, number]; export type Colour = readonly [number, number, number];
export const BRICK = 0, ROCK = 1, STONES = 2, CONCRETE = 3, RIBS = 4, PLAIN = 5, PLANKS = 6, ASHLAR = 7, BED = 8; export const SCALE = [2.4, 3, 2.2, 3, 1.2, 3.4, 1, 3.2, 2.2];
export interface Stuff { c: Colour; l: number;   r?: number; m?: number; g?: number }
export interface Mesh { attrs: Record<string, { array: any; size: number; norm?: boolean }>; index: Uint32Array; at: P3 }
export const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: P3): P3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix3 = (a: P3, b: P3, f: number): P3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
export const rnd = (a: number, b = 0, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
export class Shape {
  n = 0; m = 0; p = new Float32Array(3072); q = new Int8Array(4096); t = new Float32Array(2048); c = new Uint8Array(4096); k = new Uint8Array(4096); ix = new Uint32Array(6144); private s: Stuff = { c: [128, 128, 128], l: PLAIN }; a = 1; private sc = 1 / 3;
  constructor(public at: P3 = [0, 0, 0]) {}
  use(s: Stuff, light = 1) { this.s = s; this.a = light; this.sc = 1 / SCALE[s.l]; return this; }
  light(a: number) { this.a = a; return this; }
  private room(v: number, i: number) {
    if (this.n + v > this.p.length / 3) { const w = Math.max(this.n + v, this.n * 2), grow = (o: any, z: number) => { const x = new o.constructor(w * z); x.set(o); return x; }; this.p = grow(this.p, 3); this.q = grow(this.q, 4); this.t = grow(this.t, 2); this.c = grow(this.c, 4); this.k = grow(this.k, 4); }
    if (this.m + i > this.ix.length) { const ix = new Uint32Array(Math.max(this.m + i, this.m * 2)); ix.set(this.ix); this.ix = ix; }
  }
  v(p: P3, n: P3, u: number, w: number, a = this.a) {
    this.room(1, 0); const k = this.n++, s = this.s; this.p[k * 3] = p[0] - this.at[0]; this.p[k * 3 + 1] = p[1] - this.at[1]; this.p[k * 3 + 2] = p[2] - this.at[2]; this.q[k * 4] = Math.round(n[0] * 127); this.q[k * 4 + 1] = Math.round(n[1] * 127); this.q[k * 4 + 2] = Math.round(n[2] * 127); this.t[k * 2] = u * this.sc; this.t[k * 2 + 1] = -w * this.sc;
    this.c[k * 4] = s.c[0]; this.c[k * 4 + 1] = s.c[1]; this.c[k * 4 + 2] = s.c[2]; this.c[k * 4 + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255); this.k[k * 4] = s.l; this.k[k * 4 + 1] = Math.round((s.r ?? .9) * 255); this.k[k * 4 + 2] = Math.round((s.m ?? 0) * 255); this.k[k * 4 + 3] = Math.round((s.g ?? 0) * 255); return k;
  }
  tri(a: number, b: number, c: number) { this.room(0, 3); this.ix[this.m++] = a; this.ix[this.m++] = b; this.ix[this.m++] = c; }
  quad(a: P3, b: P3, c: P3, d: P3, as?: readonly number[], uv?: readonly number[], n?: P3) {
    const m = n ?? unit(cross(sub(c, a), sub(d, b))); let f: (p: P3) => [number, number]; if (uv) { const i = this.v(a, m, uv[0], uv[1], as?.[0]), j = this.v(b, m, uv[2], uv[3], as?.[1]), k = this.v(c, m, uv[4], uv[5], as?.[2]), l = this.v(d, m, uv[6], uv[7], as?.[3]); this.tri(i, j, k); this.tri(i, k, l); return; }
    if (Math.abs(m[1]) > .75) f = p => [p[0], p[2]]; else { const h = Math.hypot(m[0], m[2]) || 1, x = m[2] / h, z = -m[0] / h; f = p => [p[0] * x + p[2] * z, p[1] / Math.max(h, .6)]; }
    const g = (p: P3, k: number) => { const [u, w] = f(p); return this.v(p, m, u, w, as?.[k]); }, i = g(a, 0), j = g(b, 1), k = g(c, 2), l = g(d, 3); this.tri(i, j, k); this.tri(i, k, l);
  }
  box(c: P3, u: P3, v: P3, w: P3, skip = '') {
    const at = (a: number, b: number, d: number): P3 => [c[0] + u[0] * a + v[0] * b + w[0] * d, c[1] + u[1] * a + v[1] * b + w[1] * d, c[2] + u[2] * a + v[2] * b + w[2] * d];
    if (!skip.includes('U')) this.quad(at(1, -1, -1), at(1, 1, -1), at(1, 1, 1), at(1, -1, 1)); if (!skip.includes('u')) this.quad(at(-1, -1, 1), at(-1, 1, 1), at(-1, 1, -1), at(-1, -1, -1));
    if (!skip.includes('V')) this.quad(at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1)); if (!skip.includes('v')) this.quad(at(-1, -1, -1), at(1, -1, -1), at(1, -1, 1), at(-1, -1, 1));
    if (!skip.includes('W')) this.quad(at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1)); if (!skip.includes('w')) this.quad(at(1, -1, -1), at(-1, -1, -1), at(-1, 1, -1), at(1, 1, -1));
  }
  beam(a: P3, b: P3, w: number, h: number, up: P3 = [0, 1, 0], ends = false) {
    const d = sub(b, a), L = Math.hypot(...d); if (L < 1e-4) return; const f = unit(d); let s = cross(f, up); if (Math.hypot(...s) < 1e-3) s = cross(f, [1, 0, 0]); s = unit(s); const t = cross(s, f);
    this.box(mix3(a, b, .5), [f[0] * L / 2, f[1] * L / 2, f[2] * L / 2], [t[0] * h / 2, t[1] * h / 2, t[2] * h / 2], [s[0] * w / 2, s[1] * w / 2, s[2] * w / 2], ends ? '' : 'uU');
  }
  tube(a: P3, b: P3, r0: number, r1 = r0, sides = 8, cap = false) {
    const f = unit(sub(b, a)), s = unit(cross(f, Math.abs(f[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = cross(s, f), L = Math.hypot(...sub(b, a)); let i0 = -1, j0 = -1; const top: number[] = [];
    for (let k = 0; k <= sides; k++) { const w = k / sides * Math.PI * 2, n: P3 = [s[0] * Math.cos(w) + t[0] * Math.sin(w), s[1] * Math.cos(w) + t[1] * Math.sin(w), s[2] * Math.cos(w) + t[2] * Math.sin(w)], i = this.v(add(a, n, r0), n, w * r0, 0), j = this.v(add(b, n, r1), n, w * r0, L); if (k) { this.tri(i0, j, i); this.tri(i0, j0, j); } i0 = i; j0 = j; if (cap && k < sides) top.push(this.v(add(b, n, r1), f, n[0] * r1, n[2] * r1)); }
    for (let k = 2; k < top.length; k++) this.tri(top[0], top[k], top[k - 1]);
  }
  skin(rows: readonly (readonly P3[])[], as?: (i: number, j: number) => number, flip = false) {
    const R = rows.length, C = rows[0].length, id: number[] = []; let s = 0; for (let i = 0; i < R; i++) { if (i) s += Math.hypot(...sub(rows[i][0], rows[i - 1][0])); let t = 0; for (let j = 0; j < C; j++) { if (j) t += Math.hypot(...sub(rows[i][j], rows[i][j - 1])); const d = sub(rows[Math.min(i + 1, R - 1)][j], rows[Math.max(i - 1, 0)][j]), e = sub(rows[i][Math.min(j + 1, C - 1)], rows[i][Math.max(j - 1, 0)]); let n = unit(cross(d, e)); if (flip) n = [-n[0], -n[1], -n[2]]; id.push(this.v(rows[i][j], n, s, t, as ? as(i, j) : this.a)); } }
    for (let i = 0; i + 1 < R; i++) for (let j = 0; j + 1 < C; j++) { const a = id[i * C + j], b = id[i * C + C + j], c = id[i * C + C + j + 1], d = id[i * C + j + 1]; if (flip) { this.tri(a, c, b); this.tri(a, d, c); } else { this.tri(a, b, c); this.tri(a, c, d); } }
  }
  done(): Mesh | null { if (!this.m) return null; const n = this.n; return { at: this.at, index: this.ix.slice(0, this.m), attrs: { position: { array: this.p.slice(0, n * 3), size: 3 }, normal: { array: this.q.slice(0, n * 4), size: 4, norm: true }, uv: { array: this.t.slice(0, n * 2), size: 2 }, tone: { array: this.c.slice(0, n * 4), size: 4, norm: true }, kind: { array: this.k.slice(0, n * 4), size: 4 } } }; }
}
export function ears(rings: number[][][]): [number[][], number[]] {
  const area = (r: number[][]) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }; const P: number[][] = []; const add = (r: number[][], ccw: boolean) => { const o = area(r) > 0 === ccw ? r : [...r].reverse(); return o.map(q => P.push(q) - 1); };
  let o = add(rings[0], true); const holes = rings.slice(1).map(r => add(r, false)).sort((a, b) => Math.max(...b.map(i => P[i][0])) - Math.max(...a.map(i => P[i][0])));
  const T = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (const h of holes) { let m = 0; for (let i = 1; i < h.length; i++) if (P[h[i]][0] > P[h[m]][0]) m = i; const A = P[h[m]]; const order = o.map((v, i) => [Math.hypot(P[v][0] - A[0], P[v][1] - A[1]), i]).sort((a, b) => a[0] - b[0]); let to = order[0][1];
    for (const [, i] of order) { const B = P[o[i]]; let ok = true; for (const r of [o, h]) for (let k = 0; k < r.length && ok; k++) { const C = P[r[k]], D = P[r[(k + 1) % r.length]]; if (C === A || D === A || C === B || D === B) continue; if (T(A, B, C) * T(A, B, D) < 0 && T(C, D, A) * T(C, D, B) < 0) ok = false; } if (ok) { to = i; break; } }
    o = [...o.slice(0, to + 1), ...h.slice(m), ...h.slice(0, m + 1), ...o.slice(to)]; }
  const out: number[] = []; let guard = o.length * o.length + 10; while (o.length > 3 && guard-- > 0) { let cut = false; for (let i = 0; i < o.length; i++) { const a = o[(i + o.length - 1) % o.length], b = o[i], c = o[(i + 1) % o.length]; if (T(P[a], P[b], P[c]) <= 1e-7) { if (Math.abs(T(P[a], P[b], P[c])) <= 1e-7) { o.splice(i, 1); cut = true; break; } continue; } let clean = true; for (const v of o) { if (v === a || v === b || v === c) continue; const q = P[v]; if (q === P[a] || q === P[b] || q === P[c]) continue; if (T(P[a], P[b], q) > 1e-7 && T(P[b], P[c], q) > 1e-7 && T(P[c], P[a], q) > 1e-7) { clean = false; break; } } if (!clean) continue; out.push(a, b, c); o.splice(i, 1); cut = true; break; } if (!cut) { o.splice(0, 1); } }
  if (o.length === 3) out.push(o[0], o[1], o[2]); return [P, out];
}
