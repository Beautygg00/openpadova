import { Grow, type Mesh } from '../../core/tile'; import { rnd } from '../../core/shapes';
export const KIND = {
    BOARDS: 0,   SLATS: 1,   PLAIN: 2, LEAF: 3, CLOTH: 4,   TUFT: 5,   SPRIG: 6, TWIG: 7,
  STONE: 8, RUBBLE: 9, BRICK: 10, NEWBRICK: 11, ROUGHCAST: 12, CONCRETE: 13, SHABBY: 14,   COPE: 15, MOSS: 16, IRON: 17,   SHEET: 18, PLASTIC: 19, GLASS: 20,
    BARS: 21,   POOL: 22,
} as const;
export const BAR = { SPEAR: 0, FLAT: 1, PALE: 2, MESH: 3, CHAIN: 4, BOW: 5, STUMP: 6, WIRE: 7 } as const;
export type C3 = [number, number, number];
export const shade = (c: C3, k: number): C3 => [c[0] * k, c[1] * k, c[2] * k];
const ball = (rows: number, n: number) => {
  const p: [number, number, number][] = [], f: number[] = [];
  for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) { const a = (k + (r % 2) / 2) / n * 6.2832, b = -.35 + r / rows * 1.75; p.push([Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]); }
  p.push([0, 1, 0]);
  for (let r = 0; r < rows - 1; r++) for (let k = 0; k < n; k++) { const a = r * n + k, b = r * n + (k + 1) % n; f.push(a, a + n, b, b, a + n, b + n); }
  for (let k = 0; k < n; k++) f.push((rows - 1) * n + k, rows * n, (rows - 1) * n + (k + 1) % n);
  return { p, f };
};
const BODIES = [ball(2, 4), ball(2, 6), ball(3, 8), ball(5, 9)];
const cut = (p: [number, number][], w: number, h: number) => p.map(([c, y], k) => { const a = p[Math.max(0, k - 1)], b = p[Math.min(p.length - 1, k + 1)], x = -(b[1] - a[1]) * h, z = (b[0] - a[0]) * w, l = Math.hypot(x, z) || 1; return { c, y, nc: x / l, ny: z / l }; });
const CLIPPED = cut([[-.86, 0], [-.98, .3], [-1, .74], [-.86, .95], [-.3, 1], [.3, 1], [.86, .95], [1, .74], [.98, .3], [.86, 0]], .3, 1.4), PLAINCUT = cut([[-.92, 0], [-1, .7], [-.8, .97], [.8, .97], [1, .7], [.92, 0]], .3, 1.4);
export type High = (x: number, z: number) => number;
export class Pen {
  private P = new Grow<Float32Array>(Float32Array, 24000); private N = new Grow<Int8Array>(Int8Array, 32000); private U = new Grow<Float32Array>(Float32Array, 16000); private C = new Grow<Uint8Array>(Uint8Array, 32000); private I = new Grow<Uint32Array>(Uint32Array, 24000);
  n = 0; col: C3 = [.2, .2, .2]; kind = 0; style = 0;
  use(kind: number, col: C3, style = 0) { this.kind = kind; this.col = col; this.style = style; return this; }
  dot(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, k = 1) {
    const c = this.col, g = (q: number) => Math.min(255, Math.sqrt(Math.min(1, q * k)) * 255 + .5) | 0;
    this.P.push(x, y, z); this.N.push(nx * 127, ny * 127, nz * 127, 0); this.U.push(u, v); this.C.push(g(c[0]), g(c[1]), g(c[2]), this.kind + this.style * 32); return this.n++;
  }
  tri(a: number, b: number, c: number) { this.I.push(a, b, c); }
  face(a: number[], b: number[], c: number[], d: number[], n: number[], uv: number[]) {
    const s = this.n; [a, b, c, d].forEach((p, k) => this.dot(p[0], p[1], p[2], n[0], n[1], n[2], uv[k * 2], uv[k * 2 + 1]));
    const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    if ((e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] > 0) this.I.push(s, s + 1, s + 2, s, s + 2, s + 3); else this.I.push(s, s + 2, s + 1, s, s + 3, s + 2);
  }
  box(x: number, z: number, ux: number, uz: number, l: number, w: number, y0: number, y1: number, sides = 7, u = 0) { this.beam(x - ux * l / 2, z - uz * l / 2, x + ux * l / 2, z + uz * l / 2, w, y0, y1, y0, y1, sides, u); }
  beam(x0: number, z0: number, x1: number, z1: number, w: number, a0: number, a1: number, b0: number, b1: number, sides = 6, u = 0) {
    const l = Math.hypot(x1 - x0, z1 - z0) || 1e-6, ux = (x1 - x0) / l, uz = (z1 - z0) / l, wx = -uz * w / 2, wz = ux * w / 2, p = (e: number, s: number, y: number) => [(e ? x1 : x0) + wx * s, y, (e ? z1 : z0) + wz * s], ha = a1 - a0, hb = b1 - b0;
    if (sides & 2) for (const s of [1, -1]) this.face(p(0, s, a0), p(1, s, b0), p(1, s, b1), p(0, s, a1), [-uz * s, 0, ux * s], [u, -ha, u + l, -hb, u + l, 0, u, 0]);
    if (sides & 1) { this.face(p(0, -1, a0), p(0, 1, a0), p(0, 1, a1), p(0, -1, a1), [-ux, 0, -uz], [u, -ha, u + w, -ha, u + w, 0, u, 0]); this.face(p(1, -1, b0), p(1, 1, b0), p(1, 1, b1), p(1, -1, b1), [ux, 0, uz], [u, -hb, u + w, -hb, u + w, 0, u, 0]); }
    const s = (b1 - a1) / l, q = Math.hypot(1, s); if (sides & 4) this.face(p(0, -1, a1), p(1, -1, b1), p(1, 1, b1), p(0, 1, a1), [-ux * s / q, 1 / q, -uz * s / q], [u, 9, u + l, 9, u + l, 9 + w, u, 9 + w]);
    if (sides & 8) this.face(p(0, -1, a0), p(1, -1, b0), p(1, 1, b0), p(0, 1, a0), [0, -1, 0], [u, 9, u + l, 9, u + l, 9 + w, u, 9 + w]);
  }
  cope(x0: number, z0: number, x1: number, z1: number, w: number, ya: number, yb: number, h: number, up: number, u = 0, ends = true) {
    this.beam(x0, z0, x1, z1, w, ya, ya + h, yb, yb + h, up ? 10 : 14, u); const l = Math.hypot(x1 - x0, z1 - z0) || 1e-6, ux = (x1 - x0) / l, uz = (z1 - z0) / l, g = up ? w * .12 : w / 2;
    if (up) { const n = Math.hypot(up, w / 2 - g), p = (e: number, c: number, y: number) => [(e ? x1 : x0) - uz * c, (e ? yb : ya) + h + y, (e ? z1 : z0) + ux * c]; for (const s of [1, -1]) this.face(p(0, s * w / 2, 0), p(1, s * w / 2, 0), p(1, s * g, up), p(0, s * g, up), [-uz * s * up / n, (w / 2 - g) / n, ux * s * up / n], [u, 9, u + l, 9, u + l, 9 + w / 2, u, 9 + w / 2]); this.face(p(0, -g, up), p(1, -g, up), p(1, g, up), p(0, g, up), [0, 1, 0], [u, 9.2, u + l, 9.2, u + l, 9.2 + g, u, 9.2 + g]); }
    if (ends) for (const e of [0, 1]) { const s = e ? 1 : -1, y = e ? yb : ya, x = e ? x1 : x0, z = e ? z1 : z0, q = (c: number, v: number) => [x - uz * c, y + v, z + ux * c]; if (up) { const i = this.n, o: [number, number][] = [[-w / 2, 0], [w / 2, 0], [w / 2, h], [g, h + up], [-g, h + up], [-w / 2, h]]; for (const [c, v] of o) { const r = q(c, v); this.dot(r[0], r[1], r[2], ux * s, 0, uz * s, u + c, 9 + v); } for (let k = 1; k < 5; k++) if (e) this.I.push(i, i + k + 1, i + k); else this.I.push(i, i + k, i + k + 1); } else this.face(q(-g, 0), q(g, 0), q(g, h), q(-g, h), [ux * s, 0, uz * s], [u, 9, u + w, 9, u + w, 9 + h, u, 9 + h]); }
  }
  pane(x0: number, z0: number, x1: number, z1: number, ya: number, yb: number, h: number, u = 0) { const l = Math.hypot(x1 - x0, z1 - z0) || 1e-6, nx = -(z1 - z0) / l, nz = (x1 - x0) / l; this.face([x0, ya - h, z0], [x1, yb - h, z1], [x1, yb, z1], [x0, ya, z0], [nx, 0, nz], [u, -h, u + l, -h, u + l, 0, u, 0]); }
  pipe(a: number[], b: number[], r: number, r1 = r, sides = 5, cap = false) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1e-6, t = d.map(v => v / l), q = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let e = [t[1] * q[2] - t[2] * q[1], t[2] * q[0] - t[0] * q[2], t[0] * q[1] - t[1] * q[0]]; const m = Math.hypot(e[0], e[1], e[2]); e = e.map(v => v / m); const f = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], s = this.n;
    for (let k = 0; k <= sides; k++) { const w = k / sides * 6.2832, c = Math.cos(w), g = Math.sin(w), n = [0, 1, 2].map(i => e[i] * c + f[i] * g); for (const [p, R, v] of [[a, r, 0], [b, r1, l]] as [number[], number, number][]) this.dot(p[0] + n[0] * R, p[1] + n[1] * R, p[2] + n[2] * R, n[0], n[1], n[2], w * r, v); }
    for (let k = 0; k < sides; k++) { const i = s + k * 2; this.I.push(i, i + 2, i + 1, i + 2, i + 3, i + 1); }
    if (cap) { const c = this.dot(b[0], b[1], b[2], t[0], t[1], t[2], 0, 0), o = this.n; for (let k = 0; k <= sides; k++) { const w = k / sides * 6.2832, n = [0, 1, 2].map(i => e[i] * Math.cos(w) + f[i] * Math.sin(w)); this.dot(b[0] + n[0] * r1, b[1] + n[1] * r1, b[2] + n[2] * r1, t[0], t[1], t[2], 0, 0); } for (let k = 0; k < sides; k++) this.I.push(c, o + k, o + k + 1); }
  }
  hedge(x0: number, z0: number, x1: number, z1: number, wide: number, H: number, high: High, id: number, step: number, skin?: Pen) {
    const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, S = step < 1.5 ? CLIPPED : PLAINCUT, m = S.length, n = Math.max(2, Math.ceil(L / step)), soft = (k: number, q: number) => { const a = Math.floor(k), f = k - a, e = f * f * (3 - 2 * f); return (rnd(id, q + a) * (1 - e) + rnd(id, q + a + 1) * e) * 2 - 1; };
    const at: [number, number, number][] = [[-.05, .74, -1], [.1, .96, -.5]]; for (let k = 1; k < n; k++) at.push([k / n * L, 1, 0]); at.push([L - .1, .96, .5], [L + .05, .74, 1]);
    for (const [pen, out] of (skin ? [[this, 0], [skin, .05]] : [[this, 0]]) as [Pen, number][]) {
      const s = pen.n; pen.col = this.col; pen.style = 0; pen.kind = out ? KIND.TUFT : KIND.LEAF;
      at.forEach(([o, k, e], q) => {
        const x = x0 + ux * o, z = z0 + uz * o, y = high(x, z), w = wide / 2 * k * (1 + .17 * soft(o * .9, 100)), h = H * (.93 + .07 * k) * (1 + .035 * soft(o * .7, 300));
        S.forEach((p, j) => { const f = Math.sqrt(1 - Math.min(.8, Math.abs(e) * .8)), b = (rnd(id, 500 + q * 16 + j) - .5) * .07 + out, c = p.c * w + p.nc * b, v = Math.max(p.y ? .1 : -.12, p.y * h + p.ny * b), nx = -uz * p.nc * f + ux * e, nz = ux * p.nc * f + uz * e, l = Math.hypot(nx, nz, p.ny * f) || 1; pen.dot(x - uz * c + ux * e * b, y + v, z + ux * c + uz * e * b, nx / l, p.ny * f / l, nz / l, o + id % 50, v + j * .01, (.5 + .5 * Math.min(1, p.y * 1.25)) * (.93 + .14 * rnd(id, 900 + q * 16 + j))); });
      });
      for (let q = 0; q + 1 < at.length; q++) for (let j = 0; j + 1 < m; j++) { const a = s + q * m + j, b = a + m; pen.I.push(a, a + 1, b, b, a + 1, b + 1); }
      for (const q of [0, at.length - 1]) { const [o, , e] = at[q], x = x0 + ux * (o + e * .04), z = z0 + uz * (o + e * .04), i = pen.dot(x, high(x, z) + H * .5, z, ux * e, 0, uz * e, o + id % 50, H * .5, .85); for (let j = 0; j < m; j++) { const a = s + q * m + j, b = s + q * m + (j + 1) % m; if (e < 0) pen.I.push(i, b, a); else pen.I.push(i, a, b); } }
    }
  }
  bush(x: number, y: number, z: number, r: number, h: number, id: number, detail: number, bloom = 0, skin?: Pen, point = 0) {
    const loose = this.kind === KIND.TWIG, b = BODIES[detail], turn = rnd(id, 40) * 6.28, heads = detail && !point ? [0, 1, 2, 3, 4].map(k => { const a = turn + k * 1.2566 + rnd(id, 60 + k), e = k ? .15 + .75 * rnd(id, 70 + k) : 1.3, c = Math.cos(e); return [Math.cos(a) * c, Math.sin(e), Math.sin(a) * c, .8 + .32 * rnd(id, 80 + k)]; }) : [];
    for (const [pen, over] of (skin ? [[this, 0], [skin, .04]] : [[this, 0]]) as [Pen, number][]) {
      const s = pen.n; pen.col = this.col; pen.kind = over || loose ? KIND.TWIG : KIND.SPRIG; pen.style = bloom;
      b.p.forEach((p, k) => {
        let m = heads.length ? .66 : .9 + .2 * rnd(id, 41 + k); for (const q of heads) { const d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; if (d > .55) m = Math.max(m, .66 + (q[3] - .5) * ((d - .55) / .45) ** .6); } m *= .95 + .1 * rnd(id, 90 + k);
        const up = Math.max(0, p[1]), slim = 1 - point * up * .55, px = p[0] * slim * (m * r + over), pz = p[2] * slim * (m * r + over), py = p[1] * (m * h + over); pen.dot(x + px, y + py, z + pz, p[0], p[1] * .8 + .2, p[2], px + pz * .7 + id % 97, py + pz * .4, (.55 + .5 * up) * (.4 + .6 * m));
      });
      for (const f of b.f) pen.I.push(s + f);
    }
  }
  cloth(a: number[], b: number[], d: number, waist = 1, n = 3) {
    const w = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1e-6, nx = -(b[2] - a[2]) / w, nz = (b[0] - a[0]) / w, s = this.n;
    for (let k = 0; k <= n; k++) { const v = k / n, g = 1 - (1 - waist) * v; for (const e of [0, 1]) { const c = .5 + (e - .5) * g; this.dot(a[0] + (b[0] - a[0]) * c, a[1] + (b[1] - a[1]) * c - d * v, a[2] + (b[2] - a[2]) * c, nx, 0, nz, a[0] * 3 + w * c, d * v); } }
    for (let k = 0; k < n; k++) { const i = s + k * 2; this.I.push(i, i + 1, i + 2, i + 2, i + 1, i + 3); }
  }
  done(): Mesh | null { return this.n ? { attrs: { position: { array: this.P.done(), size: 3 }, normal: { array: this.N.done(), size: 4, norm: true }, uv: { array: this.U.done(), size: 2 }, tint: { array: this.C.done(), size: 4, norm: true } }, index: this.I.done() } : null; }
}
