import type { Building } from '../../core/shapes'; import type { TileData } from '../../core/tile';
export const OPEN = 0, STREET = 1, PARTY = 2;
export interface Wall {
  x: number; z: number; ux: number; uz: number; len: number; face: number;
    cover: number;
    bays: number[];
}
export interface Outline { walls: Wall[]; area: number }
const MAX_BAY = 1.75;
export function outline(pts: ArrayLike<number>, faces: ArrayLike<number>, covers: ArrayLike<number>, straighten: boolean): Outline {
  const x: number[] = [], z: number[] = [], face: number[] = [], cover: number[] = [], m = pts.length / 2; let area = 0;
  for (let k = 0; k < m; k++) {
    const q = (k + 1) % m; area += (pts[k * 2] * pts[q * 2 + 1] - pts[q * 2] * pts[k * 2 + 1]) / 2;
    if (Math.hypot(pts[q * 2] - pts[k * 2], pts[q * 2 + 1] - pts[k * 2 + 1]) < .06 && m > 4) continue; x.push(pts[k * 2]); z.push(pts[k * 2 + 1]); face.push(faces[k]); cover.push(covers[k]);
  }
  const n = x.length, X = x.slice(), Z = z.slice(), next = (k: number) => (k + 1) % n, len = (k: number) => Math.hypot(x[next(k)] - x[k], z[next(k)] - z[k]);
  const of = new Array<number>(n).fill(-1), fronts: { first: number; count: number; bays: number[] }[] = [];
  if (straighten) for (;;) {
    let seed = -1, best = 2.2; for (let k = 0; k < n; k++) if (face[k] === STREET && of[k] < 0 && len(k) > best) { best = len(k); seed = k; } if (seed < 0) break;
    const ax = x[seed], az = z[seed], dx = (x[next(seed)] - ax) / best, dz = (z[next(seed)] - az) / best, out = (k: number) => (x[k] - ax) * dz - (z[k] - az) * dx, along = (k: number) => (x[k] - ax) * dx + (z[k] - az) * dz;
    const joins = (k: number, far: number) => { const l = len(k), dot = (along(next(k)) - along(k)) / l; return Math.abs(far) > MAX_BAY || dot < -.15 || (face[k] === PARTY && l > .5) ? 0 : face[k] === STREET && ((dot > .97 && l > .35) || (dot > .5 && Math.abs(far) < .15)) ? 2 : 1; };
    let first = seed, last = seed;
    for (let c = 1; c < 24 && c < n - 1; c++) { const k = (seed + c) % n; if (of[k] >= 0) break; const j = joins(k, out(next(k))); if (!j) break; if (j === 2) last = k; }
    for (let c = 1; c < 24 && c < n - 1; c++) { const k = (seed - c + n * 2) % n; if (of[k] >= 0 || k === last) break; const j = joins(k, out(k)); if (!j) break; if (j === 2) first = k; }
    const count = (last - first + n) % n + 1, u0 = along(first), all = along(next(last)) - u0, id = fronts.length; let base = 0;
    for (let i = 0; i < count; i++) { const k = (first + i) % n; if (len(k) > .45 && (along(next(k)) - along(k)) / len(k) > .97) base = Math.min(base, (out(k) + out(next(k))) / 2); }
    const bays: number[] = []; let i = 0;
    while (i < count) {
      const k = (first + i) % n; if (Math.max(out(k), out(next(k))) < base + .22) { i++; continue; }
      let end = i, depth = 0; while (end < count) { const q = (first + end) % n; if (Math.max(out(q), out(next(q))) < base + .22) break; depth = Math.max(depth, out(q) - base, out(next(q)) - base); end++; }
      const a = along(k), b = along((first + end) % n); let f0 = 1e9, f1 = -1e9; for (let p = i; p <= end; p++) { const q = (first + p) % n; if (out(q) - base > depth - .15) { f0 = Math.min(f0, along(q)); f1 = Math.max(f1, along(q)); } }
      if (b - a > 1.4 && b - a < 6 && depth > .3) bays.push(all - (b - u0), all - (a - u0), Math.min(depth, 1.2), Math.max(0, Math.min((f0 - a + b - f1) / 2, 1.1))); i = end;
    }
    for (let c = 0; c < count; c++) of[(first + c) % n] = id;
    for (const k of [first, next(last)]) { const w = (X[k] - ax) * dz - (Z[k] - az) * dx - base; X[k] -= dz * w; Z[k] += dx * w; }
    bays.reverse(); for (let p = 0; p + 3 < bays.length; p += 4) { const q = bays.slice(p, p + 4).reverse(); bays.splice(p, 4, ...q); }
    fronts.push({ first, count, bays });
  }
  const walls: Wall[] = []; let k = 0; if (n && of[0] >= 0) k = (fronts[of[0]].first + fronts[of[0]].count) % n;
  for (let left = n; left > 0;) {
    const f = of[k] >= 0 ? fronts[of[k]] : null, c = f ? f.count : 1, q = (k + c) % n, l = Math.hypot(X[k] - X[q], Z[k] - Z[q]);
    if (l > .02) walls.push({ x: X[q], z: Z[q], ux: (X[k] - X[q]) / l, uz: (Z[k] - Z[q]) / l, len: l, face: face[k], cover: cover[k], bays: f ? f.bays : [] }); k = q; left -= c;
  }
  return { walls, area: Math.abs(area) };
}
export function pavement(t: TileData, b: Building) {
  const lo = b.lo - .3, hi = b.hi + .3;
  return (x: number, z: number) => {
    const X = x < -3 ? -3 : x > 259 ? 259 : x, Z = z < -3 ? -3 : z > 259 ? 259 : z; let h = t.height(t.x0 + X, t.z0 + Z);
    if (X !== x || Z !== z) {
      const gx = X !== x ? (h - t.height(t.x0 + X - Math.sign(x - X) * 10, t.z0 + Z)) / 10 : 0, gz = Z !== z ? (h - t.height(t.x0 + X, t.z0 + Z - Math.sign(z - Z) * 10)) / 10 : 0;
      h = Math.min(Math.max(h + gx * Math.abs(x - X) + gz * Math.abs(z - Z), lo), hi);
    }
    return h + .14;
  };
}
