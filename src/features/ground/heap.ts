import { type Mesh } from '../../core/tile'; import type { Foot } from '../seams/foot';
const rnd = (a: number, b: number) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }, soft = (x: number, k: number) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return rnd(i, k) * (1 - s) + rnd(i + 1, k) * s; };
  export const MUCH = [.8, 1, .5, 1, 1.35, 1];
  const HARD = [1, 1, 0, 0, 1, 0, 0, 0, 1, 1];
  const STEP = .3;
export function heaps(feet: Foot[], seed: number, floor: (x: number, z: number) => number, cls: (x: number, z: number) => number, out: Mesh): void {
  const P: number[] = [], Q: number[] = [], C: number[] = [], I: number[] = [], base = out.attrs.position.array.length / 3; let n = base;
  for (const [no, f] of feet.entries()) {
    const m = f.x.length, id = seed + no * 131; let row = -1; for (let k = 0; k < m - 1; k++) {
      const L = f.s[k + 1] - f.s[k], c = Math.max(1, Math.round(L / STEP)), p = f.piece[k], far = MUCH[p.from]; for (let j = k ? 1 : 0; j <= c; j++) {
        const g = j / c, x = f.x[k] + (f.x[k + 1] - f.x[k]) * g, z = f.z[k] + (f.z[k + 1] - f.z[k]) * g, nx = f.nx[k] + (f.nx[k + 1] - f.nx[k]) * g, nz = f.nz[k] + (f.nz[k + 1] - f.nz[k]) * g; if (x < 0 || z < 0 || x > 256 || z > 256) { row = -1; continue; }
        const s = f.s[k] + L * g, a = soft(s / .55, id), b = soft(s / 2.7, id + 1), d = soft(s / .3, id + 2), h = Math.max(-.004, (a * .5 + b * .8 + d * .25 - .42) * .042 * far), w = (.022 + (b * .6 + d * .5) * .07) * (far * .5 + .5), kind = cls(x + nx * .08, z + nz * .08); if (!HARD[kind]) { row = -1; continue; }
        const here = n; for (const [o, y, u] of [[-.02, h + .004, .25], [w * .3, h * .72, .55], [w * .68, h * .26, .8], [w, -.005, 1]] as const) { const X = x + nx * o, Z = z + nz * o; P.push(X, floor(x + nx * .05, z + nz * .05) + y, Z); const e = h > .004 ? 1 - u : 0, l = 127 / (Math.hypot(e, u) || 1); Q.push(nx * e * l, u * l, nz * e * l, 0); C.push(kind, 0, 0, 0); n++; }
        if (row >= 0) for (let q = 0; q < 3; q++) I.push(row + q, row + q + 1, here + q, here + q, row + q + 1, here + q + 1); row = here;
      }
    }
  }
  if (!I.length) return; const add = (k: string, A: any, v: number[]) => { const was = out.attrs[k].array as any, a = new A(was.length + v.length); a.set(was); a.set(v, was.length); out.attrs[k].array = a; }; add('position', Float32Array, P); add('normal', Int8Array, Q); add('cls', Uint8Array, C); const i = new Uint32Array(out.index!.length + I.length); i.set(out.index!); i.set(I, out.index!.length); out.index = i;
}
