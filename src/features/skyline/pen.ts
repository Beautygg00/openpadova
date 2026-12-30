import type { Mesh } from '../../core/tile';
export const KIND = { PAINT: 0, GALV: 1, LEAD: 2, LOUVRE: 3, GLASS: 4, LAMP: 5, MOSS: 6, WOOD: 7, RUST: 8, STONE: 9, PLASTIC: 10, FAN: 11, RIBBED: 12, WINDOW: 13, BRICK: 14 } as const;
export const SOFT = { FLAG: 0, LEAF: 1, NET: 2, GRASS: 3, SHEET: 4, SALTIRE: 5 } as const;
type V3 = [number, number, number];
const byte = (v: number) => v < 0 ? 0 : v > 255 ? 255 : v | 0, snorm = (v: number) => Math.max(-127, Math.min(127, Math.round(v * 127)));
export class Pen {
  n = 0; private i = 0; private cap = 2048; private pos = new Float32Array(this.cap * 3); private nor = new Int8Array(this.cap * 4); private tint = new Uint8Array(this.cap * 4); private uv = new Float32Array(this.cap * 2); private index = new Uint32Array(this.cap * 3);
  private r = 0; private g = 0; private b = 0; private kind = 0;
  ox = 0; oy = 0; oz = 0; ax = 1; az = 0; dx = 0; dz = 1;
  use(colour: number, kind: number, shade = 1) { this.r = byte((colour >> 16 & 255) * shade); this.g = byte((colour >> 8 & 255) * shade); this.b = byte((colour & 255) * shade); this.kind = kind; return this; }
  frame(x: number, y: number, z: number, angle = 0) { this.ox = x; this.oy = y; this.oz = z; this.ax = Math.cos(angle); this.az = Math.sin(angle); this.dx = -this.az; this.dz = this.ax; return this; }
  at(a: number, y: number, d: number): V3 { return [this.ox + this.ax * a + this.dx * d, this.oy + y, this.oz + this.az * a + this.dz * d]; }
  private turn(a: number, d: number): [number, number] { return [this.ax * a + this.dx * d, this.az * a + this.dz * d]; }
  room(v: number, i: number) {
    while (this.n + v > this.cap) { this.cap *= 2; const grow = (o: any) => { const q = new o.constructor(o.length * 2); q.set(o); return q; }; this.pos = grow(this.pos); this.nor = grow(this.nor); this.tint = grow(this.tint); this.uv = grow(this.uv); }
    while (this.i + i > this.index.length) { const q = new Uint32Array(this.index.length * 2); q.set(this.index); this.index = q; }
  }
  corner(x: number, y: number, z: number, nx: number, ny: number, nz: number, w: number, u: number, v: number) {
    const k = this.n++; this.pos[k * 3] = x; this.pos[k * 3 + 1] = y; this.pos[k * 3 + 2] = z; const o = k * 4; this.nor[o] = snorm(nx); this.nor[o + 1] = snorm(ny); this.nor[o + 2] = snorm(nz); this.nor[o + 3] = Math.max(0, Math.min(127, Math.round(w)));
    this.tint[o] = this.r; this.tint[o + 1] = this.g; this.tint[o + 2] = this.b; this.tint[o + 3] = this.kind; this.uv[k * 2] = u; this.uv[k * 2 + 1] = v; return k;
  }
  tri(a: number, b: number, c: number) { this.index[this.i++] = a; this.index[this.i++] = b; this.index[this.i++] = c; }
  quad(a: V3, b: V3, c: V3, d: V3, uv?: number[], w = 0) {
    this.room(4, 6); const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const U = Math.hypot(ux, uy, uz), V = Math.hypot(vx, vy, vz), q = uv ?? [0, 0, U, 0, U, V, 0, V], s = this.n; [a, b, c, d].forEach((p, k) => this.corner(p[0], p[1], p[2], nx, ny, nz, w, q[k * 2], q[k * 2 + 1])); this.tri(s, s + 1, s + 2); this.tri(s, s + 2, s + 3);
  }
  box(a0: number, a1: number, y0: number, y1: number, d0: number, d1: number, skip = 1) {
    const p = (a: number, y: number, d: number) => this.at(a, y, d);
    if (!(skip & 32)) this.quad(p(a0, y0, d1), p(a1, y0, d1), p(a1, y1, d1), p(a0, y1, d1)); if (!(skip & 16)) this.quad(p(a1, y0, d0), p(a0, y0, d0), p(a0, y1, d0), p(a1, y1, d0));
    if (!(skip & 8)) this.quad(p(a1, y0, d1), p(a1, y0, d0), p(a1, y1, d0), p(a1, y1, d1)); if (!(skip & 4)) this.quad(p(a0, y0, d0), p(a0, y0, d1), p(a0, y1, d1), p(a0, y1, d0));
    if (!(skip & 2)) this.quad(p(a0, y1, d1), p(a1, y1, d1), p(a1, y1, d0), p(a0, y1, d0)); if (!(skip & 1)) this.quad(p(a0, y0, d0), p(a1, y0, d0), p(a1, y0, d1), p(a0, y0, d1));
  }
  bar(p: V3, q: V3, r0: number, r1 = r0, sides = 4, cap = false) {
    const X = q[0] - p[0], Y = q[1] - p[1], Z = q[2] - p[2], L = Math.hypot(X, Y, Z); if (L < 1e-3) return; this.room(sides * 2 + 2, sides * 9); const tx = X / L, ty = Y / L, tz = Z / L;
    let ex = Math.abs(ty) < .9 ? -tz : 1, ey = 0, ez = Math.abs(ty) < .9 ? tx : 0; if (Math.abs(ty) >= .9) { const k = tx; ex = 1 - k * tx; ey = -k * ty; ez = -k * tz; } const l = Math.hypot(ex, ey, ez); ex /= l; ey /= l; ez /= l; const fx = ty * ez - tz * ey, fy = tz * ex - tx * ez, fz = tx * ey - ty * ex, s = this.n;
    for (let k = 0; k < sides; k++) { const t = (k + .5) / sides * Math.PI * 2, c = Math.cos(t), e = Math.sin(t), nx = ex * c + fx * e, ny = ey * c + fy * e, nz = ez * c + fz * e; this.corner(p[0] + nx * r0, p[1] + ny * r0, p[2] + nz * r0, nx, ny, nz, Math.max(1, r0 * 1000), k / sides, 0); this.corner(q[0] + nx * r1, q[1] + ny * r1, q[2] + nz * r1, nx, ny, nz, Math.max(1, r1 * 1000), k / sides, L); }
    for (let k = 0; k < sides; k++) { const a = s + k * 2, b = s + (k + 1) % sides * 2; this.tri(a, b, b + 1); this.tri(a, b + 1, a + 1); }
    if (cap) { const c = this.corner(q[0], q[1], q[2], tx, ty, tz, 0, 0, L); for (let k = 0; k < sides; k++) this.tri(c, s + k * 2 + 1, s + (k + 1) % sides * 2 + 1); }
  }
  rod(a0: number, y0: number, d0: number, a1: number, y1: number, d1: number, r = .02, sides = 4, cap = false) { this.bar(this.at(a0, y0, d0), this.at(a1, y1, d1), r, r, sides, cap); }
  lathe(a: number, d: number, line: number[], sides = 8, smooth = false) {
    const c = this.at(a, 0, d); for (let k = 0; k + 3 < line.length; k += 2) { const r0 = line[k], y0 = line[k + 1], r1 = line[k + 2], y1 = line[k + 3], l = Math.hypot(r1 - r0, y1 - y0); if (l < 1e-4) continue; const ny = (r0 - r1) / l, nr = (y1 - y0) / l, s = this.n; this.room(sides * 2 + 2, sides * 6);
      for (let q = 0; q <= sides; q++) { const t = q / sides * Math.PI * 2, x = Math.cos(t), z = Math.sin(t), up = smooth ? ny * .8 : ny; this.corner(c[0] + x * r0, c[1] + y0, c[2] + z * r0, x * nr, up, z * nr, 0, q / sides, y0); this.corner(c[0] + x * r1, c[1] + y1, c[2] + z * r1, x * nr, up, z * nr, 0, q / sides, y1); }
      for (let q = 0; q < sides; q++) { const o = s + q * 2; if (r0 > 1e-4) this.tri(o, o + 3, o + 2); if (r1 > 1e-4) this.tri(o, o + 1, o + 3); } }
  }
  poly(p: V3[], w = 0) { for (let k = 1; k + 1 < p.length; k++) { const [a, b, c] = [p[0], p[k], p[k + 1]]; this.room(3, 3); const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, s = this.n; for (const q of [a, b, c]) this.corner(q[0], q[1], q[2], nx / l, ny / l, nz / l, w, q[0], q[2]); this.tri(s, s + 1, s + 2); } }
  done(): Mesh | null { if (!this.i) return null; const n = this.n; return { attrs: { position: { array: this.pos.slice(0, n * 3), size: 3 }, normal: { array: this.nor.slice(0, n * 4), size: 4, norm: true }, tint: { array: this.tint.slice(0, n * 4), size: 4, norm: true }, uv: { array: this.uv.slice(0, n * 2), size: 2 } }, index: n < 65536 ? new Uint16Array(this.index.subarray(0, this.i)) : this.index.slice(0, this.i) }; }
}
