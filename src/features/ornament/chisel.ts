export type X = number | readonly [number, number]; export type Y = number | readonly [number, number] | readonly [number, number, number];
  export type P = [number, number, number, number, number, number, number];
export type V2 = [number, number];
 
export const STONE = 0, WOOD = 1, GLASS = 2, IRON = 3, LEAD = 4, SLATE = 5, CLAY = 6, BRASS = 7, DARK = 8, METAL = 9, BRONZE = 10, SECOND = 11;
const xo = (x: X) => typeof x === 'number' ? x : x[0], xk = (x: X) => typeof x === 'number' ? 0 : x[1], yo = (y: Y) => typeof y === 'number' ? y : y[0], yh = (y: Y) => typeof y === 'number' ? 0 : y[1], yw = (y: Y) => typeof y === 'number' ? 0 : y[2] ?? 0;
export const pt = (x: X, y: Y, z: number, kd = 0): P => [xo(x), yo(y), z, xk(x), yh(y), yw(y), kd];
  export const ax = (x: X, d: number): X => [xo(x) + d, xk(x)], ay = (y: Y, d: number): Y => [yo(y) + d, yh(y), yw(y)];
const lerp = (a: P, b: P, t: number) => a.map((v, k) => v + (b[k] - v) * t) as P;
export interface Out { pos: Float32Array; pull: Int16Array; nor: Int8Array; mat: Uint8Array; index: Uint16Array; box: number[] }
 
export function ease(p: V2[], tol: number): V2[] { if (p.length < 3 || !tol) return p; let far = 0, at = 0; const a = p[0], b = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; for (let k = 1; k < p.length - 1; k++) { const d = Math.abs((p[k][0] - a[0]) * (b[1] - a[1]) - (p[k][1] - a[1]) * (b[0] - a[0])) / l; if (d > far) { far = d; at = k; } } return far < tol ? [a, b] : [...ease(p.slice(0, at + 1), tol), ...ease(p.slice(at), tol).slice(1)]; }
  export const curve = (a: V2, b: V2, hollow = false, n = 4): V2[] => Array.from({ length: n + 1 }, (_, k) => { const t = k / n * Math.PI / 2; return hollow ? [a[0] + (b[0] - a[0]) * (1 - Math.cos(t)), a[1] + (b[1] - a[1]) * Math.sin(t)] : [a[0] + (b[0] - a[0]) * Math.sin(t), a[1] + (b[1] - a[1]) * (1 - Math.cos(t))]; });

export class Chisel {
    private t: P[] = []; private m: number[] = []; private g: number[] = []; private group = 0; stuff = STONE;
    constructor(public lod: 0 | 1 | 2) {}
  get tol() { return [0, .012, .05][this.lod]; }
  tri(a: P, b: P, c: P) { this.t.push(a, b, c); this.m.push(this.stuff); this.g.push(this.group); }
  quad(a: P, b: P, c: P, d: P) { this.tri(a, b, c); this.tri(a, c, d); }
    part() { this.group++; }
   
  box(x0: X, x1: X, y0: Y, y1: Y, z0: number, z1: number, skip = '') {
    this.part(); const q = (x: X, y: Y, z: number) => pt(x, y, z), F = (s: string, ...c: [P, P, P, P]) => { if (!skip.includes(s)) { this.part(); this.quad(...c); } };
    F('f', q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1)); F('l', q(x0, y0, z0), q(x0, y0, z1), q(x0, y1, z1), q(x0, y1, z0)); F('r', q(x1, y0, z1), q(x1, y0, z0), q(x1, y1, z0), q(x1, y1, z1)); F('t', q(x0, y1, z1), q(x1, y1, z1), q(x1, y1, z0), q(x0, y1, z0)); F('b', q(x0, y0, z0), q(x1, y0, z0), q(x1, y0, z1), q(x0, y0, z1));
  }
   
  slab(x0: X, x1: X, y0: Y, y1: Y, z0: number, z1: number, e = .012) {
    if (this.lod === 2 || !e || (this.lod === 1 && e < .02)) { this.box(x0, x1, y0, y1, z0, z1); return; } this.part(); const a = (z: number, i: number): P[] => [pt(ax(x0, i), ay(y0, i), z), pt(ax(x1, -i), ay(y0, i), z), pt(ax(x1, -i), ay(y1, -i), z), pt(ax(x0, i), ay(y1, -i), z)], A = a(z1, e), B = a(z1 - e, 0), C = a(z0, 0); this.quad(A[0], A[1], A[2], A[3]); this.ring(C, B); this.ring(B, A);
  }
   
  ring(a: P[], b: P[], closed = true) { const n = a.length; for (let k = 0; k < (closed ? n : n - 1); k++) { const j = (k + 1) % n; this.quad(a[k], a[j], b[j], b[k]); } }
   
  ledge(x0: X, x1: X, y: Y, prof: V2[], o: { ends?: boolean; z?: number; lid?: boolean } = {}) {
    const p = ease(prof, this.tol), z = o.z ?? 0; this.part();
    for (let k = 0; k + 1 < p.length; k++) { const [a, h] = p[k], [b, g] = p[k + 1], r = (d: number, u: number): P[] => o.ends === false ? [pt(x0, ay(y, u), z + d), pt(x1, ay(y, u), z + d)] : [pt(ax(x0, -d), ay(y, u), z), pt(ax(x0, -d), ay(y, u), z + d), pt(ax(x1, d), ay(y, u), z + d), pt(ax(x1, d), ay(y, u), z)]; this.ring(r(a, h), r(b, g), false); }
    if (o.lid !== false) { const [d, u] = p[p.length - 1]; if (d > .01) { this.part(); this.quad(pt(ax(x0, -d), ay(y, u), z + d), pt(ax(x1, d), ay(y, u), z + d), pt(ax(x1, d), ay(y, u), z), pt(ax(x0, -d), ay(y, u), z)); } }
  }
   
  trace(nodes: { p: P; d: V2 }[], prof: V2[], closed = false) {
    const q = ease(prof, this.tol); this.part(); const at = (n: { p: P; d: V2 }, [o, z]: V2): P => { const c = n.p.slice() as P; c[0] += n.d[0] * o; c[1] += n.d[1] * o; c[2] += z; return c; };
    for (let k = 0; k + 1 < nodes.length + (closed ? 1 : 0); k++) { const a = nodes[k], b = nodes[(k + 1) % nodes.length]; for (let j = 0; j + 1 < q.length; j++) this.quad(at(a, q[j]), at(b, q[j]), at(b, q[j + 1]), at(a, q[j + 1])); }
    if (!closed) for (const [n, s] of [[nodes[0], 1], [nodes[nodes.length - 1], 0]] as const) { this.part(); const c = q.map(v => at(n, v)); for (let j = 1; j + 1 < c.length; j++) s ? this.tri(c[0], c[j], c[j + 1]) : this.tri(c[0], c[j + 1], c[j]); }
  }
   
  lathe(x: X, z: number, prof: [number, Y, boolean?][], n: number, a0 = -Math.PI, a1 = Math.PI, flutes = 0, deep = .07) {
    n = this.lod ? Math.max(4, Math.round(n * (this.lod === 1 ? .5 : .3) * (a1 - a0) / 6.3)) : Math.max(6, Math.round(n * (a1 - a0) / 6.3)); this.part(); const fl = flutes && !this.lod, m = fl ? Math.round(flutes * (a1 - a0) / (Math.PI * 2)) * 4 : n;
    const row = ([r, y, f]: [number, Y, boolean?]): P[] => Array.from({ length: m + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / m, q = r * (f && fl ? [1, 1 - deep * .75, 1 - deep, 1 - deep * .75][k % 4] : 1); return pt(ax(x, Math.sin(a) * q), y, z + Math.cos(a) * q); });
    for (let j = 0; j + 1 < prof.length; j++) { if (fl && prof[j][2] && prof[j + 1][2]) {   const a = row(prof[j]), b = row(prof[j + 1]); for (let k = 0; k < m; k++) { if (k % 4 === 0) this.part(); this.quad(a[k], a[k + 1], b[k + 1], b[k]); } this.part(); } else this.ring(row(prof[j]), row(prof[j + 1]), false); }
  }
   
  lathe2(x: X, y: Y, z: number, r: number, dx: number, thick: number, scroll = false) {
    const n = this.lod ? (this.lod === 1 ? 8 : 5) : 18; if (dx) {   if (this.lod) return; const c = (q: number, o: number) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2 * Math.sign(dx); return pt(ax(x, dx + Math.sign(dx) * o), ay(y, Math.sin(a) * q), z - Math.cos(a) * q); }); this.part(); const A = c(r, 0), B = c(r * .9, thick), C = c(r * .4, thick * .4), m = pt(ax(x, dx + Math.sign(dx) * thick * 1.4), y, z); this.ring(A, B); this.ring(B, C); for (let k = 0; k < n; k++) this.tri(C[k], C[(k + 1) % n], m); return; }
    const c = (q: number, o: number) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return pt(ax(x, Math.cos(a) * q), ay(y, Math.sin(a) * q), z + o); }), m = (o: number) => pt(x, y, z + o); this.part(); this.ring(c(r, 0), c(r, thick * .94));
    if (!scroll || this.lod) { this.part(); this.ring(c(r, thick * .94), c(r * .93, thick)); const A = c(r * .93, thick); for (let k = 0; k < n; k++) this.tri(A[k], A[(k + 1) % n], m(thick)); return; }
    this.part(); const N = 60, turns = 2.4, w = (t: number) => r * (1 - t * .84), lip = r * .085, P = (t: number, q: number, o: number) => { const a = Math.PI / 2 - t * turns * Math.PI * 2 * (dx < 0 ? -1 : 1); return pt(ax(x, Math.cos(a) * q), ay(y, Math.sin(a) * q), z + o); }; { const A = c(r, thick * .9); for (let k = 0; k < n; k++) this.tri(A[k], A[(k + 1) % n], m(thick * .9)); }
    this.part(); for (let k = 0; k < N; k++) { const a = k / N, b = (k + 1) / N, f = (t: number) => [P(t, w(t), thick * .9), P(t, w(t) - lip * .25, thick * .9 + lip), P(t, w(t) - lip, thick * .9 + lip), P(t, w(t) - lip * 1.35, thick * .9)], A = f(a), B = f(b); for (let j = 0; j < 3; j++) this.quad(A[j], B[j], B[j + 1], A[j + 1]); } this.ball(x, y, z + thick * .9, r * .17, [1, 1, .6], 8);
  }
   
  ledge2(x0: X, x1: X, y: Y, prof: V2[], half = 0, ends = false) { const p = ease(prof, this.tol); void half; this.part(); const r = ([d, u]: V2): P[] => { const e = ends ? d - .14 : 0; return [pt(ax(x0, -e), ay(y, u), d), pt(ax(x1, e), ay(y, u), d), pt(ax(x1, e), ay(y, u), -d), pt(ax(x0, -e), ay(y, u), -d)]; }; for (let k = 0; k + 1 < p.length; k++) { const a = r(p[k]), b = r(p[k + 1]); if (ends) this.ring(a, b); else { this.quad(a[0], a[1], b[1], b[0]); this.quad(a[2], a[3], b[3], b[2]); } } this.part(); const t = r(p[p.length - 1]); this.quad(t[0], t[1], t[2], t[3]); this.part(); const f = r(p[0]); this.quad(f[1], f[0], f[3], f[2]); }
   
  across2([a, b]: [X, X], y0: Y, y1: Y, z: number) { this.part(); const e = .02, q = (y: Y) => [pt(a, y, 0), pt(ax(a, e), y, z), pt(ax(b, -e), y, z), pt(b, y, 0)]; this.ring(q(y0), q(y1), false); }
   
  plate(o: P[], z1: number, z0 = 0, bevel = 0) {
    this.part(); const c = o.reduce((s, p) => s.map((v, k) => v + p[k] / o.length) as P, [0, 0, 0, 0, 0, 0, 0] as P), at = (p: P, z: number, f = 0): P => { const q = lerp(p, c, 0); if (f) { const dx = c[0] + c[3] - p[0] - p[3], dy = c[1] + c[4] + c[5] - p[1] - p[4] - p[5], l = Math.hypot(dx, dy) || 1; q[0] += dx / l * f; q[1] += dy / l * f; } q[2] = z; return q; }, A = o.map(p => at(p, z1, bevel)), m = at(c, z1);
    for (let k = 0; k < o.length; k++) this.tri(m, A[k], A[(k + 1) % o.length]); if (bevel) { const B = o.map(p => at(p, z1 - bevel)); this.ring(B, A); this.part(); this.ring(o.map(p => at(p, z0)), B); } else { this.part(); this.ring(o.map(p => at(p, z0)), A); }
  }
   
  across(x0: X, x1: X, y: Y, side: V2[], z = 0) {
    const s = ease(side, this.tol), q = (x: X, p: V2) => pt(x, ay(y, p[1]), z + p[0]); this.part(); for (let k = 0; k + 1 < s.length; k++) this.quad(q(x0, s[k]), q(x1, s[k]), q(x1, s[k + 1]), q(x0, s[k + 1]));
    const lo = Math.min(...s.map(p => p[1])), hi = Math.max(...s.map(p => p[1])); void lo; void hi; for (const [x, w] of [[x0, 1], [x1, 0]] as const) { this.part(); for (let k = 0; k + 1 < s.length; k++) { const a = q(x, s[k]), b = q(x, s[k + 1]), c = q(x, [0, s[k + 1][1]]), d = q(x, [0, s[k][1]]); w ? this.quad(d, a, b, c) : this.quad(a, d, c, b); } }
  }
   
  relief(x0: X, x1: X, y0: Y, y1: Y, z: number, nx: number, ny: number, f: (u: number, v: number) => number) {
    if (this.lod === 2) return; const k = this.lod ? .42 : 1; nx = Math.max(3, Math.round(nx * k)); ny = Math.max(3, Math.round(ny * k)); this.part(); const A = pt(x0, y0, z), B = pt(x1, y0, z), C = pt(x1, y1, z), D = pt(x0, y1, z), rows: (P | null)[][] = [];
    for (let j = 0; j <= ny; j++) { const l: (P | null)[] = []; for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, h = f(u, v); if (h < -9) { l.push(null); continue; } const p = lerp(lerp(A, B, u), lerp(D, C, u), v); p[2] += h; l.push(p); } rows.push(l); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i + 1], d = rows[j + 1][i]; if (a && b && c) this.tri(a, b, c); if (a && c && d) this.tri(a, c, d); }
  }
   
  rod(a: P, b: P, r: number, n = 6) { if (this.lod) n = Math.min(n, this.lod === 1 ? 4 : 3); this.part(); const d = [b[0] + b[3] - a[0] - a[3], b[1] + b[4] + b[5] - a[1] - a[4] - a[5], b[2] - a[2]], l = Math.hypot(...d) || 1, e = d.map(v => v / l), h = Math.abs(e[1]) > .9 ? [1, 0, 0] : [0, 1, 0], u = cross(e, h), w = cross(e, unit(u)), c = (p: P): P[] => Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2 + (n === 4 ? .785 : 0), q = unit(u), s = p.slice() as P; for (let i = 0; i < 3; i++) s[i] += (q[i] * Math.cos(t) + w[i] * Math.sin(t)) * r; return s; }); this.ring(c(a), c(b)); }
  ball(x: X, y: Y, z: number, r: number, k: [number, number, number] = [1, 1, 1], n = 10) { if (this.lod) n = this.lod === 1 ? 6 : 4; this.part(); const m = Math.max(2, n >> 1), row = (j: number) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2, b = (j / m - .5) * Math.PI; return pt(ax(x, Math.sin(a) * Math.cos(b) * r * k[0]), ay(y, Math.sin(b) * r * k[1]), z + Math.cos(a) * Math.cos(b) * r * k[2]); }); for (let j = 0; j < m; j++) this.ring(row(j), row(j + 1), false); }

   
  relative(w0: number) { for (const p of this.t) { p[3] += p[0] / w0; p[5] += p[1] / w0; p[6] += p[2] / w0; p[0] = p[1] = p[2] = 0; } }
   
  done(W: number, H: number, D: number, o: { wall?: boolean; hole?: boolean; reach?: number; rays?: number } = {}): Out {
    const T = this.t, n = T.length / 3, W3 = T.map(p => [p[0] + p[3] * W, p[1] + p[4] * H + p[5] * W, p[2] + p[6] * D]), fn: number[][] = [], keep: number[] = []; for (let k = 0; k < n; k++) { const a = W3[k * 3], c = cross(sub(W3[k * 3 + 1], a), sub(W3[k * 3 + 2], a)); fn.push(c); if (Math.hypot(...c) > 1e-9) keep.push(k); }
    const near = new Map<string, number[]>(), key = (p: P, g: number) => `${p.map(v => Math.round(v * 4000)).join()}|${g}`; for (const k of keep) for (let c = 0; c < 3; c++) { const q = key(T[k * 3 + c], this.g[k]); let l = near.get(q); if (!l) near.set(q, l = []); l.push(k); }
    const seen = new Map<string, number>(), pos: number[] = [], pull: number[] = [], nor: number[] = [], mat: number[] = [], index: number[] = [], at: number[][] = [], ns: number[][] = [];
    for (const k of keep) for (let c = 0; c < 3; c++) { const p = T[k * 3 + c], q = key(p, this.g[k]), f = unit(fn[k]), s = [0, 0, 0]; for (const j of near.get(q)!) { const e = unit(fn[j]); if (e[0] * f[0] + e[1] * f[1] + e[2] * f[2] > .62) for (let i = 0; i < 3; i++) s[i] += fn[j][i]; } const N = unit(s), id = `${q}|${N.map(v => Math.round(v * 60)).join()}|${this.m[k]}`; let v = seen.get(id); if (v === undefined) { seen.set(id, v = at.length); at.push(W3[k * 3 + c]); ns.push(N); pos.push(p[0], p[1], p[2]); pull.push(p[3], p[4], p[5], p[6]); mat.push(this.m[k], 0, 0, 0); } index.push(v); }
    const ao = shade(keep.map(k => [W3[k * 3], W3[k * 3 + 1], W3[k * 3 + 2]]), at, ns, o.wall !== false, o.hole ? [W, H] : null, o.reach ?? .55, o.rays ?? (this.lod ? 24 : 56)); ns.forEach((v, k) => { nor.push(v[0] * 127, v[1] * 127, v[2] * 127, ao[k] * 127); });
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const p of at) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], p[i]); b[i + 3] = Math.max(b[i + 3], p[i]); } if (at.length > 65535) throw new Error('piece too fine'); return { pos: Float32Array.from(pos), pull: Int16Array.from(pull, v => Math.round(v * 8191)), nor: Int8Array.from(nor, v => Math.round(v)), mat: Uint8Array.from(mat), index: Uint16Array.from(index), box: b };
  }
}
const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: number[]) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
 
function shade(tri: number[][][], at: number[][], ns: number[][], wall: boolean, hole: number[] | null, reach: number, rays: number): number[] {
  const E = tri.map(([a, b, c]) => { const u = sub(b, a), v = sub(c, a), lo = [0, 1, 2].map(i => Math.min(a[i], b[i], c[i])), hi = [0, 1, 2].map(i => Math.max(a[i], b[i], c[i])); return { a, u, v, lo, hi }; }), dirs = Array.from({ length: rays }, (_, k) => { const y = 1 - (k + .5) / rays, r = Math.sqrt(1 - y * y), f = k * 2.39996; return [Math.cos(f) * r, y, Math.sin(f) * r]; });
  return at.map((p, k) => { const N = ns[k], T = unit(cross(Math.abs(N[1]) > .9 ? [1, 0, 0] : [0, 1, 0], N)), B = cross(N, T), o = p.map((v, i) => v + N[i] * .004), close = E.filter(e => e.lo.every((l, i) => l < o[i] + reach) && e.hi.every((h, i) => h > o[i] - reach)); let sum = 0, all = 0;
    for (const d of dirs) { const r = [0, 1, 2].map(i => T[i] * d[0] + N[i] * d[1] + B[i] * d[2]), w = d[1] * (r[1] > -.2 ? 1 : .55); all += w; let far = reach; for (const e of close) { const q = cross(r, e.v), det = e.u[0] * q[0] + e.u[1] * q[1] + e.u[2] * q[2]; if (Math.abs(det) < 1e-12) continue; const s = sub(o, e.a), x = (s[0] * q[0] + s[1] * q[1] + s[2] * q[2]) / det; if (x < 0 || x > 1) continue; const c = cross(s, e.u), y = (r[0] * c[0] + r[1] * c[1] + r[2] * c[2]) / det; if (y < 0 || x + y > 1) continue; const t = (e.v[0] * c[0] + e.v[1] * c[1] + e.v[2] * c[2]) / det; if (t > .002 && t < far) far = t; }
      if (wall && r[2] < 0 && o[2] > 0) { const t = -o[2] / r[2], x = o[0] + r[0] * t, y = o[1] + r[1] * t; if (t < far && !(hole && Math.abs(x) < hole[0] / 2 && y > 0 && y < hole[1])) far = t; } sum += w * Math.min(1, (far / reach) ** .8); }
    return Math.max(.12, Math.min(1, (sum / all) ** 1.15 * 1.06)); });
}
