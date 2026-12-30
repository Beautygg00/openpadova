import { T } from '../../core/tile';
export const CELL = .25, PAD = 16, N = (T + PAD * 2) / CELL, NONE = -1e4;
export interface Solid { pos: Float32Array; index: ArrayLike<number> }
export class Roofs {
  readonly h = new Float32Array(N * N).fill(NONE);   readonly full = new Uint8Array(N * N);
  constructor(solids: Solid[]) { for (const s of solids) this.add(s); }
  private add({ pos, index }: Solid) {
    const h = this.h; for (let k = 0; k < index.length; k += 3) {
      const a = index[k] * 3, b = index[k + 1] * 3, c = index[k + 2] * 3, ax = (pos[a] + PAD) / CELL, az = (pos[a + 2] + PAD) / CELL, bx = (pos[b] + PAD) / CELL, bz = (pos[b + 2] + PAD) / CELL, cx = (pos[c] + PAD) / CELL, cz = (pos[c + 2] + PAD) / CELL, area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax); if (Math.abs(area) < .02) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .5)), x1 = Math.min(N - 1, Math.floor(Math.max(ax, bx, cx) - .5)), z0 = Math.max(0, Math.ceil(Math.min(az, bz, cz) - .5)), z1 = Math.min(N - 1, Math.floor(Math.max(az, bz, cz) - .5)), ya = pos[a + 1], yb = pos[b + 1], yc = pos[c + 1];
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const X = x + .5, Z = z + .5, u = ((cz - az) * (X - ax) - (cx - ax) * (Z - az)) / area, v = ((bx - ax) * (Z - az) - (bz - az) * (X - ax)) / area; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = ya + (yb - ya) * u + (yc - ya) * v, o = z * N + x; if (y > h[o]) h[o] = y; }
    }
  }
  ledge(x: number, z: number, nx: number, nz: number, w: number, d: number, y: number) { for (let u = -w / 2 + .1; u < w / 2; u += .2) for (let v = .08; v < d; v += .2) { const o = this.cell(x - nz * u + nx * v, z + nx * u + nz * v); if (o >= 0 && this.h[o] < y) this.h[o] = y; } }
  cell(x: number, z: number) { const i = Math.floor((x + PAD) / CELL), j = Math.floor((z + PAD) / CELL); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; }
  y(x: number, z: number) { const o = this.cell(x, z); return o < 0 ? NONE : this.h[o]; }
  taken(x: number, z: number) { const o = this.cell(x, z); return o < 0 || this.full[o] > 0; }
  top(x: number, z: number, r: number) { let m = NONE; for (let a = -r; a <= r + .01; a += CELL) for (let b = -r; b <= r + .01; b += CELL) m = Math.max(m, this.y(x + a, z + b)); return m; }
  floor(x: number, z: number, angle: number, a: number, d: number, slack = .13) {
    const c = Math.cos(angle), s = Math.sin(angle), y = this.y(x, z); if (y === NONE) return NONE; const A = Math.max(1, Math.ceil(a / .4)), D = Math.max(1, Math.ceil(d / .4)); for (let i = -A; i <= A; i++) for (let j = -D; j <= D; j++) { const u = a * i / A, v = d * j / D, o = this.cell(x + c * u - s * v, z + s * u + c * v); if (o < 0 || this.full[o] || Math.abs(this.h[o] - y) > slack) return NONE; } return y;
  }
  take(x: number, z: number, angle: number, a: number, d: number) { const c = Math.cos(angle), s = Math.sin(angle); for (let u = -a; u <= a + .01; u += CELL * .7) for (let v = -d; v <= d + .01; v += CELL * .7) { const o = this.cell(x + c * u - s * v, z + s * u + c * v); if (o >= 0) this.full[o] = 1; } }
  slope(x: number, z: number, r = .75): [number, number] | null { const y = this.y(x, z), e = this.y(x + r, z), w = this.y(x - r, z), n = this.y(x, z - r), s = this.y(x, z + r); if (Math.min(y, e, w, n, s) < -900 || Math.abs(e + w - 2 * y) > .12 || Math.abs(n + s - 2 * y) > .12) return null; return [(e - w) / 2 / r, (s - n) / 2 / r]; }
  heads(x0: number, z0: number, x1: number, z1: number, inside: (x: number, z: number) => boolean) {
    const out: { x: number; y: number; z: number }[] = []; for (let z = z0; z <= z1; z += .5) for (let x = x0; x <= x1; x += .5) { const y = this.y(x, z); if (y < -900 || !inside(x, z)) continue; let low = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = this.y(x + Math.cos(a) * 2.1, z + Math.sin(a) * 2.1); if (q > -900 && q < y - 1 && q > y - 9) low++; } if (low < 5) continue; const e = out.find(p => Math.hypot(p.x - x, p.z - z) < 2.4); if (e) { if (y > e.y + .3) { e.x = x; e.y = y; e.z = z; } } else out.push({ x, y, z }); } return out;
  }
}
