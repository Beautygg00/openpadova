import { clamp } from './mix';
const N = 64, CELL = 2.5, HALF = N / 2, RAYS = 160, WALL = 2;
export interface Way {   x: number; z: number;   d: number;   g: number;   cut: number;   hid: number }
export class Walls {
  free = new Float32Array(RAYS).fill(80);
  private kind = new Uint8Array(N * N); private keyX = new Int32Array(N * N).fill(1e9); private keyZ = new Int32Array(N * N);
  private near: Int16Array; private turn = 0; private tick = 0;
  private ox = 0; private oz = 0; private ex = 0; private ez = 0; private dist = new Float32Array(N * N); private door = new Int16Array(N * N); private queue = new Int16Array(N * N * 4); private inside_ = new Uint8Array(N * N);
  private way: Way = { x: 0, z: 0, d: 1, g: 1, cut: 2e4, hid: 0 };
  constructor(private solid: (x: number, z: number) => boolean) {
    const l: [number, number][] = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) l.push([(i - HALF) ** 2 + (j - HALF) ** 2, j * N + i]); l.sort((a, b) => a[0] - b[0]); this.near = Int16Array.from(l, q => q[1]);
  }
  private slot(cx: number, cz: number) { return (cz & N - 1) * N + (cx & N - 1); }
  private ask(cx: number, cz: number) { const s = this.slot(cx, cz); this.keyX[s] = cx; this.keyZ[s] = cz; this.kind[s] = this.solid((cx + .5) * CELL, (cz + .5) * CELL) ? WALL : 1; }
  frame(x: number, z: number, budget = 90) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); let left = budget;
    for (let k = 0; k < N * N && left > 0; k++) { const q = this.near[k], i = cx - HALF + q % N, j = cz - HALF + (q / N | 0), s = this.slot(i, j); if (this.keyX[s] !== i || this.keyZ[s] !== j) { this.ask(i, j); left--; } }
    for (let k = 0; k < 6; k++) { const q = this.near[this.turn = (this.turn + 1) % (N * N)]; this.ask(cx - HALF + q % N, cz - HALF + (q / N | 0)); }
    if (this.tick++ % 12 === 0) this.flood(x, z);
  }
  private flood(x: number, z: number) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), ox = this.ox = cx - HALF, oz = this.oz = cz - HALF, D = this.dist, F = this.door, B = this.inside_, Q = this.queue; this.ex = x; this.ez = z; D.fill(1e6); F.fill(-1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const s = this.slot(ox + i, oz + j); B[j * N + i] = this.keyX[s] === ox + i && this.keyZ[s] === oz + j && this.kind[s] === WALL ? 1 : 0; }
    const fx = x / CELL - ox, fz = z / CELL - oz; let head = 0, tail = 0; const mask = Q.length - 1;
    for (let k = 0; k < RAYS; k++) {
      const a = k / RAYS * 2 * Math.PI, dx = Math.sin(a) * .7, dz = Math.cos(a) * .7; let px = fx, pz = fz, n = 0;
      for (; n < 48; n++) { px += dx; pz += dz; const i = px | 0, j = pz | 0; if (px < 0 || pz < 0 || i >= N || j >= N) break; const c = j * N + i; if (B[c] && n > 1) break; if (F[c] < 0) { F[c] = c; D[c] = Math.hypot(i + .5 - fx, j + .5 - fz) * CELL; Q[tail++ & mask] = c; } }
      this.free[k] = n * .7 * CELL;
    }
    while (head < tail && tail - head < mask) {
      const c = Q[head++ & mask], i = c % N, j = c / N | 0, d = D[c], f = F[c];
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const p = i + u, q = j + v; if (!u && !v || p < 0 || q < 0 || p >= N || q >= N) continue; const e = q * N + p; if (B[e] || F[e] === e) continue; const l = d + (u && v ? 1.36 : .98) * CELL; if (l < D[e] - .4) { D[e] = l; F[e] = f; Q[tail++ & mask] = e; } }
    }
  }
  to(x: number, z: number, up: number, ex: number, ez: number): Way {
    const w = this.way, dx = x - ex, dz = z - ez, L = Math.hypot(dx, dz) + .001; w.x = dx; w.z = dz; w.d = L; w.g = 1; w.cut = 2e4; w.hid = 0; if (L < 3) return w;
    const far = Math.min(1, (HALF - 2) * CELL / Math.max(Math.abs(x - this.ex), Math.abs(z - this.ez), .01)), i = Math.floor((this.ex + (x - this.ex) * far) / CELL) - this.ox, j = Math.floor((this.ez + (z - this.ez) * far) / CELL) - this.oz; if (i < 0 || j < 0 || i >= N || j >= N) return w;
    let c = j * N + i; if (this.dist[c] > 1e5) { let best = 1e5; for (let r = 1; r <= 3 && best >= 1e5; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const p = i + u, q = j + v; if (p < 0 || q < 0 || p >= N || q >= N) continue; const d = this.dist[q * N + p] + r; if (d < best) { best = d; c = q * N + p; } } }
    const over = clamp((up - 7) / 9), D = this.dist[c]; if (D > 1e5) { w.hid = 1 - over; w.g = .05 + .95 * over; w.cut = 300 + 9000 * over; return w; }
    const L0 = L * far, more = Math.max(0, D - L0 - 2.4 - L0 * .07), f = this.door[c]; if (more < .05 || f === c) return w;
    const deep = 1 - Math.exp(-more / 11), hid = w.hid = deep * (1 - over); w.g = 10 ** (-1.15 * hid); w.cut = 420 + 15600 * Math.exp(-hid * 5); w.d = L + more * (1 - over);
    const qx = (this.ox + f % N + .5) * CELL - ex, qz = (this.oz + (f / N | 0) + .5) * CELL - ez, m = Math.hypot(qx, qz) || 1, s = Math.min(1, hid * 2.4), ax = dx / L * (1 - s) + qx / m * s, az = dz / L * (1 - s) + qz / m * s, n = Math.hypot(ax, az) || 1; w.x = ax / n * w.d; w.z = az / n * w.d; return w;
  }
  wall(dx: number, dz: number) { const k0 = Math.round(Math.atan2(dx, dz) / (2 * Math.PI) * RAYS), l: number[] = []; for (let k = -8; k <= 8; k++) { const d = this.free[((k0 + k) % RAYS + RAYS) % RAYS]; l.push(d * Math.cos(k / RAYS * 2 * Math.PI)); } l.sort((a, b) => a - b); return l[5]; }
  room() { let width = 160, near = 0, sum = 0; const F = this.free, H = RAYS / 2; for (let k = 0; k < RAYS; k++) { const d = Math.min(F[k], 60); sum += d; if (d < 32) near++; if (k < H) width = Math.min(width, F[k] + F[k + H]); } return { width, walled: near / RAYS, sight: sum / RAYS }; }
}
