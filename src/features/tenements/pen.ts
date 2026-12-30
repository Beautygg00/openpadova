import type { Mesh } from '../../core/tile';
export const ASHLAR = 0, ERODED = 1, DROVED = 2, ROCKFACE = 3, RUBBLE = 4, SLATE = 5, HARL = 6, PAINT = 7, BRICK = 8, SLAB = 9, MOSS = 10;
export const LEAD = 11, WALLY = 12, CLAY = 13, CHANNEL = 14, IRON = 15;
export const TOP = 16, LOW = 17, TOP2 = 18, LOW2 = 19, TOPL = 20, TOPG = 21, LOWG = 22, FIXED = 23, UPVC = 24, STAIR = 25, ROOFLIGHT = 26, FANLIGHT = 27, DOOR = 28, WHOLE = 29, DARK = 30, GATE = 31;
const dim = (ao: number, k: number) => Math.max(1, (ao >>> 24) * k) << 24;
const byte = (v: number) => v < 0 ? 0 : v > 255 ? 255 : v | 0;
export const paint = (c: ArrayLike<number>, soot = 0) => byte(c[0]) | byte(c[1]) << 8 | byte(c[2]) << 16 | byte(soot * 255) << 24;
const packed = (x: number, y: number, z: number) => ((x * 127) & 255) | (((y * 127) & 255) << 8) | (((z * 127) & 255) << 16);
const UP = packed(0, 1, 0), DOWN = packed(0, -1, 0), far16 = (m: number) => m <= 0 ? 0 : m >= 16 ? 65535 : m * 4095.9 | 0;
  const JOINT = .41, HALF = .016, CUT = .024;
export class Pen {
  P = new Float32Array(3 << 16); N = new Uint32Array(1 << 16); C = new Uint32Array(1 << 16); F = new Uint32Array(1 << 16); Q = new Uint32Array(1 << 16); I = new Uint32Array(3 << 16); v = 0; i = 0;
  private col = 0; private mat = 0; private ao = 127 << 24; private seed = 0; private surface = 0;
  private ox = 0; private oz = 0; ux = 1; uz = 0; nx = 0; nz = 1; private front = 0; private rear = 0; private right = 0; private left = 0;
    grooves = false;
    private y0 = 0; private y1 = 0;
  span(y0 = 0, y1 = 0) { this.y0 = y0; this.y1 = y1; }
  reset() { this.v = this.i = 0; }
  room(n: number) {
    if (this.v + n < this.N.length && this.i + n * 2 < this.I.length) return;
    const twice = (a: any) => { const b = new a.constructor(a.length * 2); b.set(a); return b; };
    this.P = twice(this.P); this.N = twice(this.N); this.C = twice(this.C); this.F = twice(this.F); this.Q = twice(this.Q); this.I = twice(this.I);
  }
  light(a: number) { this.ao = Math.max(1, a * 127) << 24; }
  use(col: number, surface: number, seed = 0) { this.col = col; this.surface = surface; this.seed = byte(seed * 255) << 24; this.mat = surface | this.seed; }
  stain(top: number, foot = 0) { this.mat = this.surface | byte(top * 255) << 8 | byte(foot * 127) << 16 | this.seed; }
  leak(top: number, damp: number) { this.mat = this.surface | byte(top * 255) << 8 | byte(128 + damp * 127) << 16 | this.seed; }
  frame(ox: number, oz: number, ux: number, uz: number) {
    this.ox = ox; this.oz = oz; this.ux = ux; this.uz = uz; const nx = this.nx = -uz, nz = this.nz = ux;
    this.front = packed(nx, 0, nz); this.rear = packed(-nx, 0, -nz); this.right = packed(ux, 0, uz); this.left = packed(-ux, 0, -uz);
  }
  X(u: number, w: number) { return this.ox + u * this.ux + w * this.nx; }
  Z(u: number, w: number) { return this.oz + u * this.uz + w * this.nz; }
  private at(u: number, y: number, w: number, n: number, q: number) { this.put(this.ox + u * this.ux + w * this.nx, y, this.oz + u * this.uz + w * this.nz, n, q); }
  private put(x: number, y: number, z: number, n: number, q: number) { const v = this.v++, k = v * 3, P = this.P; P[k] = x; P[k + 1] = y; P[k + 2] = z; this.N[v] = n; this.C[v] = this.col; this.F[v] = this.mat; this.Q[v] = q; }
  private four() { const v = this.v - 4, I = this.I; let i = this.i; I[i++] = v; I[i++] = v + 1; I[i++] = v + 2; I[i++] = v; I[i++] = v + 2; I[i++] = v + 3; this.i = i; }
  rect(u0: number, u1: number, y0: number, y1: number, w = 0) {
    if (u1 - u0 < .004 || y1 - y0 < .004) return; const own = this.y1 > this.y0, top = own ? Math.max(this.y1, y1) : y1, low = own ? Math.min(this.y0, y0) : y0;
    if (this.grooves && this.surface === CHANNEL && u1 - u0 > .03 && y1 - y0 > .06) { this.courses(u0, u1, y0, y1, w, y => far16(top - y) | far16(y - low) << 16, null); return; }
    this.strip(u0, u1, y0, y1, w, w, far16(top - y0) | far16(y0 - low) << 16, far16(top - y1) | far16(y1 - low) << 16, 0, 0);
  }
  private strip(u0: number, u1: number, y0: number, y1: number, w0: number, w1: number, lo: number, hi: number, l: number, r: number) { const n = this.front | this.ao; this.at(u0, y0, w0, n, lo | l); this.at(u1, y0, w0, n, lo | r); this.at(u1, y1, w1, n, hi | r); this.at(u0, y1, w1, n, hi | l); this.four(); }
  private courses(u0: number, u1: number, y0: number, y1: number, w: number, q: (y: number) => number, side: [number, number] | null) {
    const [l, r] = side ?? [0, 0], ao = this.ao, front = this.front, tilt = (s: number) => packed(this.nx * .62, s * .78, this.nz * .62), up = tilt(1), down = tilt(-1); let y = y0;
    for (let n = Math.ceil((y0 + .05) / JOINT); n * JOINT < y1 - .05; n++) {
      const m = n * JOINT, a = m - HALF, b = m + HALF, a1 = m - HALF * .35, b1 = m + HALF * .35, d = w - CUT; this.room(16); this.strip(u0, u1, y, a, w, w, q(y), q(a), l, r);
      this.ao = dim(ao, .8); this.front = up; this.strip(u0, u1, a, a1, w, d, q(a), q(a1), l, r); this.ao = dim(ao, .45); this.front = down; this.strip(u0, u1, b1, b, d, w, q(b1), q(b), l, r); this.front = front; this.strip(u0, u1, a1, b1, d, d, q(a1), q(b1), l, r); this.ao = ao; y = b;
    } this.room(4); this.strip(u0, u1, y, y1, w, w, q(y), q(y1), l, r);
  }
  beside(u0: number, u1: number, y0: number, y1: number, pipe: number, w = 0) {
    if (u1 - u0 < .004 || y1 - y0 < .004) return; const n = this.front | this.ao, h = far16(y1 - y0), A = far16(Math.abs(u0 - pipe)) << 16, B = far16(Math.abs(u1 - pipe)) << 16; if (this.grooves && this.surface === CHANNEL) { this.courses(u0, u1, y0, y1, w, y => far16(y1 - y), [A, B]); return; } const a = far16(Math.abs(u0 - pipe)) << 16, b = far16(Math.abs(u1 - pipe)) << 16;
    this.at(u0, y0, w, n, h | a); this.at(u1, y0, w, n, h | b); this.at(u1, y1, w, n, b); this.at(u0, y1, w, n, a); this.four();
  }
  pane(col: number, pattern: number, seed: number, u0: number, u1: number, y0: number, y1: number, w: number) {
    this.col = col; this.mat = pattern | byte((u1 - u0) * 50 + .5) << 8 | byte((y1 - y0) * 50 + .5) << 16 | byte(seed * 255) << 24; const n = this.front | this.ao;
    this.at(u0, y0, w, n, 0); this.at(u1, y0, w, n, 0xffff); this.at(u1, y1, w, n, 0xffffffff); this.at(u0, y1, w, n, 0xffff0000); this.four();
  }
  glass(col: number, pattern: number, seed: number, wide: number, high: number, c: ArrayLike<number>) {
    const v = this.v; this.col = col; this.mat = pattern | byte(wide * 50) << 8 | byte(high * 50) << 16 | byte(seed * 255) << 24;
    this.quad(c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], c[9], c[10], c[11]); this.Q[v] = 0; this.Q[v + 1] = 0xffff; this.Q[v + 2] = 0xffffffff; this.Q[v + 3] = 0xffff0000;
  }
  back(u0: number, u1: number, y0: number, y1: number, w: number) { const n = this.rear | this.ao, h = far16(y1 - y0); this.at(u1, y0, w, n, h); this.at(u0, y0, w, n, h); this.at(u0, y1, w, n, h << 16); this.at(u1, y1, w, n, h << 16); this.four(); }
  side(s: number, u: number, y0: number, y1: number, w0: number, w1: number) {
    const n = (s > 0 ? this.right : this.left) | this.ao, a = s > 0 ? w1 : w0, b = s > 0 ? w0 : w1, h = far16(y1 - y0); this.at(u, y0, a, n, h); this.at(u, y0, b, n, h); this.at(u, y1, b, n, h << 16); this.at(u, y1, a, n, h << 16); this.four();
  }
  flat(s: number, y: number, u0: number, u1: number, w0: number, w1: number) { const n = (s > 0 ? UP : DOWN) | this.ao, a = s > 0 ? u0 : u1, b = s > 0 ? u1 : u0; this.at(a, y, w1, n, 0); this.at(b, y, w1, n, 0); this.at(b, y, w0, n, 0); this.at(a, y, w0, n, 0); this.four(); }
  box(u0: number, u1: number, y0: number, y1: number, w0: number, w1: number, sides = 61) {
    if (sides & 1) this.rect(u0, u1, y0, y1, w1); if (sides & 2) this.back(u0, u1, y0, y1, w0); if (sides & 4) this.side(1, u1, y0, y1, w0, w1); if (sides & 8) this.side(-1, u0, y0, y1, w0, w1); if (sides & 16) this.flat(1, y1, u0, u1, w0, w1); if (sides & 32) this.flat(-1, y0, u0, u1, w0, w1);
  }
  quad(u0: number, y0: number, w0: number, u1: number, y1: number, w1: number, u2: number, y2: number, w2: number, u3: number, y3: number, w3: number) {
    const px = u2 - u0, py = y2 - y0, pz = w2 - w0, qx = u3 - u1, qy = y3 - y1, qz = w3 - w1; let a = py * qz - pz * qy, b = pz * qx - px * qz, c = px * qy - py * qx; const l = Math.sqrt(a * a + b * b + c * c) || 1; a /= l; b /= l; c /= l;
    const n = packed(a * this.ux + c * this.nx, b, a * this.uz + c * this.nz) | this.ao, top = Math.max(y0, y1, y2, y3), low = Math.min(y0, y1, y2, y3), q = (y: number) => far16(top - y) | far16(y - low) << 16;
    this.at(u0, y0, w0, n, q(y0)); this.at(u1, y1, w1, n, q(y1)); this.at(u2, y2, w2, n, q(y2)); this.at(u3, y3, w3, n, q(y3)); this.four();
  }
  fan(uy: ArrayLike<number>, w = 0) {
    const o = this.v, m = uy.length >> 1; let top = -1e9; for (let k = 0; k < m; k++) top = Math.max(top, uy[k * 2 + 1]); this.room(m);
    for (let k = 0; k < m; k++) this.at(uy[k * 2], uy[k * 2 + 1], w, this.front | this.ao, far16(top - uy[k * 2 + 1]) | 0xffff0000);
    for (let k = 1; k < m - 1; k++) { this.I[this.i++] = o; this.I[this.i++] = o + k; this.I[this.i++] = o + k + 1; }
  }
  plate(xz: ArrayLike<number>, tri: ArrayLike<number>, y: number | ArrayLike<number>, up = true) {
    const o = this.v, fixed = typeof y === 'number', n = (up ? UP : DOWN) | this.ao; this.room(xz.length); for (let k = 0; k < xz.length; k += 2) this.put(xz[k], fixed ? y as number : (y as ArrayLike<number>)[k >> 1], xz[k + 1], n, 0);
    for (let k = 0; k < tri.length; k += 3) {
      const a = tri[k], b = tri[k + 1], c = tri[k + 2], s = (xz[b * 2 + 1] - xz[a * 2 + 1]) * (xz[c * 2] - xz[a * 2]) - (xz[b * 2] - xz[a * 2]) * (xz[c * 2 + 1] - xz[a * 2 + 1]) > 0;
      this.I[this.i++] = o + a; this.I[this.i++] = o + (s === up ? b : c); this.I[this.i++] = o + (s === up ? c : b);
    }
  }
  facet(p: ArrayLike<number>, tri: ArrayLike<number>, nx: number, ny: number, nz: number) {
    const o = this.v, m = p.length / 3, n = packed(nx, ny, nz) | this.ao; this.room(m); let top = -1e9, low = 1e9; for (let k = 0; k < m; k++) { top = Math.max(top, p[k * 3 + 1]); low = Math.min(low, p[k * 3 + 1]); }
    for (let k = 0; k < m; k++) this.put(p[k * 3], p[k * 3 + 1], p[k * 3 + 2], n, far16(top - p[k * 3 + 1]) | far16(p[k * 3 + 1] - low) << 16);
    for (let k = 0; k < tri.length; k += 3) { const a = tri[k], b = tri[k + 1], c = tri[k + 2], s = (p[b * 3 + 2] - p[a * 3 + 2]) * (p[c * 3] - p[a * 3]) - (p[b * 3] - p[a * 3]) * (p[c * 3 + 2] - p[a * 3 + 2]) > 0; this.I[this.i++] = o + a; this.I[this.i++] = o + (s ? b : c); this.I[this.i++] = o + (s ? c : b); }
  }
  sweep(path: ArrayLike<number>, n: number, prof: ArrayLike<number>, y: number, caps = 3) {
    const m = prof.length >> 1; this.room(n * m * 4 + 40); let top = -1e9; for (let j = 0; j < m; j++) top = Math.max(top, prof[j * 2 + 1]);
    for (let s = 0; s < n - 1; s++) {
      const a = s * 4, b = a + 4, dx = path[b] - path[a], dz = path[b + 1] - path[a + 1], l = Math.sqrt(dx * dx + dz * dz); if (l < .01) continue; const nx = -dz / l, nz = dx / l;
      for (let j = 0; j < m - 1; j++) {
        const w0 = prof[j * 2], v0 = prof[j * 2 + 1], w1 = prof[j * 2 + 2], v1 = prof[j * 2 + 3], dw = w1 - w0, dv = v1 - v0, q = Math.sqrt(dw * dw + dv * dv) || 1, no = dv / q, nv = -dw / q, N = packed(nx * no, nv, nz * no) | this.ao, lo = far16(top - v0) | far16(.4) << 16, hi = far16(top - v1) | far16(.4) << 16;
        this.put(path[a] + path[a + 2] * w0, y + v0, path[a + 1] + path[a + 3] * w0, N, lo); this.put(path[b] + path[b + 2] * w0, y + v0, path[b + 1] + path[b + 3] * w0, N, lo); this.put(path[b] + path[b + 2] * w1, y + v1, path[b + 1] + path[b + 3] * w1, N, hi); this.put(path[a] + path[a + 2] * w1, y + v1, path[a + 1] + path[a + 3] * w1, N, hi); this.four();
      }
    }
    for (let e = 0; e < 2; e++) if (caps & 1 << e) {
      const k = (e ? n - 1 : 0) * 4, p = (e ? n - 2 : 1) * 4, dx = path[k] - path[p], dz = path[k + 1] - path[p + 1], l = Math.sqrt(dx * dx + dz * dz) || 1, N = packed(dx / l, 0, dz / l) | this.ao, o = this.v;
      for (let j = 0; j < m; j++) this.put(path[k] + path[k + 2] * prof[j * 2], y + prof[j * 2 + 1], path[k + 1] + path[k + 3] * prof[j * 2], N, far16(.3));
      for (let j = 1; j < m - 1; j++) { this.I[this.i++] = o; this.I[this.i++] = o + (e ? j + 1 : j); this.I[this.i++] = o + (e ? j : j + 1); }
    }
  }
  round(u: number, w: number, y0: number, y1: number, r0: number, r1: number, n: number, lid = false, turn = 0) {
    const cx = this.X(u, w), cz = this.Z(u, w), h = y1 - y0, slope = (r0 - r1) / (h || 1), nl = 1 / Math.sqrt(1 + slope * slope), o = this.v; this.room(n * 3 + 6); const lo = far16(h), hi = far16(h) << 16;
    for (let k = 0; k <= n; k++) { const a = (k + turn) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), N = packed(c * nl, slope * nl, s * nl) | this.ao; this.put(cx + c * r0, y0, cz + s * r0, N, lo); this.put(cx + c * r1, y1, cz + s * r1, N, hi); }
    const I = this.I; let i = this.i; for (let k = 0; k < n; k++) { const a = o + k * 2; I[i++] = a; I[i++] = a + 1; I[i++] = a + 3; I[i++] = a; I[i++] = a + 3; I[i++] = a + 2; }
    if (lid) { const q = this.v; for (let k = 0; k < n; k++) { const a = (k + turn) / n * Math.PI * 2; this.put(cx + Math.cos(a) * r1, y1, cz + Math.sin(a) * r1, UP | this.ao, 0); } for (let k = 1; k < n - 1; k++) { I[i++] = q; I[i++] = q + k + 1; I[i++] = q + k; } }
    this.i = i;
  }
  done(): Mesh | null {
    const v = this.v; if (!v) return null; const bytes = (a: Uint32Array) => new Uint8Array(a.slice(0, v).buffer);
    return { attrs: { position: { array: this.P.slice(0, v * 3), size: 3 }, normal: { array: new Int8Array(this.N.slice(0, v).buffer), size: 4, norm: true }, color: { array: bytes(this.C), size: 4, norm: true }, info: { array: bytes(this.F), size: 4, norm: true }, uv: { array: new Uint16Array(this.Q.slice(0, v).buffer), size: 2, norm: true } }, index: this.I.slice(0, this.i) };
  }
}
export function mitred(xz: ArrayLike<number>, out: number[], closed = false): number {
  const P: number[] = []; for (let k = 0; k < xz.length; k += 2) { const n = P.length; if (n && Math.abs(P[n - 2] - xz[k]) + Math.abs(P[n - 1] - xz[k + 1]) < .02) continue; P.push(xz[k], xz[k + 1]); }
  const n = P.length / 2; out.length = 0;
  for (let i = 0; i < n; i++) {
    let p = i - 1, q = i + 1; if (closed) { if (p < 0) p = n - 2; if (q >= n) q = 1; } let nx = 0, nz = 0, k = 0, ax = 0, az = 0, cos = 1;
    if (p >= 0) { const dx = P[i * 2] - P[p * 2], dz = P[i * 2 + 1] - P[p * 2 + 1], l = Math.sqrt(dx * dx + dz * dz) || 1; ax = -dz / l; az = dx / l; nx += ax; nz += az; k++; }
    if (q < n) { const dx = P[q * 2] - P[i * 2], dz = P[q * 2 + 1] - P[i * 2 + 1], l = Math.sqrt(dx * dx + dz * dz) || 1, bx = -dz / l, bz = dx / l; if (k) cos = ax * bx + az * bz; nx += bx; nz += bz; k++; }
    const m = k === 2 ? 1 / Math.max(1 + cos, .4) : 1; out.push(P[i * 2], P[i * 2 + 1], nx * m, nz * m);
  }
  return n;
}
