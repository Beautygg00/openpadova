import type { Building } from '../../core/shapes';
export interface Corner { u: number; v: number; face: number; cover: number }
export interface Frame { ox: number; oz: number; ux: number; uz: number }
export const world = (f: Frame, u: number, v: number): [number, number] => [f.ox + f.ux * u - f.uz * v, f.oz + f.uz * u + f.ux * v];
interface Ring { x: number[]; z: number[]; face: number[]; cover: number[] }
export function clean(pts: ArrayLike<number>, face: ArrayLike<number>, cover: ArrayLike<number>): Ring {
  const x: number[] = [], z: number[] = [], f: number[] = [], c: number[] = [], n = pts.length / 2;
  for (let k = 0; k < n; k++) { const q = (k + 1) % n; if (Math.hypot(pts[q * 2] - pts[k * 2], pts[q * 2 + 1] - pts[k * 2 + 1]) < .08) continue; x.push(pts[k * 2]); z.push(pts[k * 2 + 1]); f.push(face[k]); c.push(cover[k]); }
  for (let k = 0; k < x.length && x.length > 4;) { const p = (k + x.length - 1) % x.length, q = (k + 1) % x.length, ax = x[k] - x[p], az = z[k] - z[p], bx = x[q] - x[k], bz = z[q] - z[k], la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); if (f[p] === f[k] && Math.abs(ax * bz - az * bx) < .02 * la * lb && ax * bx + az * bz > 0) { x.splice(k, 1); z.splice(k, 1); f.splice(k, 1); c.splice(k, 1); } else k++; }
  return { x, z, face: f, cover: c };
}
export const area = (r: { x: ArrayLike<number>; z: ArrayLike<number> }) => { let a = 0; for (let k = 0, n = r.x.length; k < n; k++) { const q = (k + 1) % n; a += r.x[k] * r.z[q] - r.x[q] * r.z[k]; } return Math.abs(a) / 2; };
function grain(r: Ring) { let s = 0, c = 0; for (let k = 0, n = r.x.length; k < n; k++) { const q = (k + 1) % n, dx = r.x[q] - r.x[k], dz = r.z[q] - r.z[k], l = Math.hypot(dx, dz), a = Math.atan2(dz, dx) * 4; s += Math.sin(a) * l; c += Math.cos(a) * l; } return Math.atan2(s, c) / 4; }
export interface Lay { frame: Frame; W: number; D: number; pts: Corner[];   square: number;   street: number[] }
export function lay(b: Building): Lay | null {
  const g = b.rings[0], r = clean(g.pts, g.face, g.cover), n = r.x.length; if (n < 3 || area(r) < 6) return null; const t = grain(r), street = [0, 0, 0, 0]; let along = 0, all = 0;
  const dirs = [0, 1, 2, 3].map(k => [Math.cos(t + k * Math.PI / 2), Math.sin(t + k * Math.PI / 2)]);
  for (let k = 0; k < n; k++) { const q = (k + 1) % n, dx = r.x[q] - r.x[k], dz = r.z[q] - r.z[k], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l; let best = -2, s = 0; for (let d = 0; d < 4; d++) { const c = nx * dirs[d][0] + nz * dirs[d][1]; if (c > best) { best = c; s = d; } } all += l; if (best > .985) along += l; if (r.face[k] === 1) street[s] += l; }
  const span = (d: number[]) => { let a = 1e9, e = -1e9; for (let k = 0; k < n; k++) { const v = r.x[k] * d[0] + r.z[k] * d[1]; a = Math.min(a, v); e = Math.max(e, v); } return [a, e]; };
  const s0 = span(dirs[0]), s1 = span(dirs[1]), depth0 = s0[1] - s0[0], depth1 = s1[1] - s1[0];
  const long = Math.max(depth0, depth1) / Math.min(depth0, depth1) > 1.3, wide = (d: number) => d % 2 ? depth0 : depth1; let front = 0, score = -1e9;
  for (let d = 0; d < 4; d++) { const w = wide(d), v = street[d] / w * 3 + (long && w === Math.max(depth0, depth1) ? 2.2 : 0) + street[d] * .01 - d * .01; if (v > score) { score = v; front = d; } }
  const o = dirs[front], ux = o[1], uz = -o[0]; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let k = 0; k < n; k++) { const u = r.x[k] * ux + r.z[k] * uz, v = -r.x[k] * uz + r.z[k] * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const frame = { ux, uz, ox: u0 * ux - v1 * uz, oz: u0 * uz + v1 * ux }, pts: Corner[] = []; for (let k = 0; k < n; k++) pts.push({ u: r.x[k] * ux + r.z[k] * uz - u0, v: -r.x[k] * uz + r.z[k] * ux - v1, face: r.face[k], cover: r.cover[k] });
  return { frame, W: u1 - u0, D: v1 - v0, pts, square: along / all, street: [0, 1, 2, 3].map(k => street[(front + k) % 4]) };
}
export function slice(p: Corner[], a: number, b: number): Corner[] {
  for (const [at, s] of [[a, 1], [b, -1]]) { const out: Corner[] = [], n = p.length, on = (c: Corner) => (c.u - at) * s >= -1e-6; for (let k = 0; k < n; k++) { const c = p[k], d = p[(k + 1) % n], i = on(c), j = on(d); if (i) out.push(c); if (i !== j) { const t = (at - c.u) / (d.u - c.u), v = c.v + (d.v - c.v) * t; out.push(i ? { u: at, v, face: 2, cover: -1 } : { u: at, v, face: c.face, cover: c.cover }); } } p = out; if (p.length < 3) return []; }
  return p;
}
export function inset(p: { u: number; v: number }[], d: number): number[] {
  const n = p.length, out: number[] = []; for (let k = 0; k < n; k++) { const a = p[(k + n - 1) % n], c = p[k], b = p[(k + 1) % n]; let ax = c.u - a.u, az = c.v - a.v, bx = b.u - c.u, bz = b.v - c.v; const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1; ax /= la; az /= la; bx /= lb; bz /= lb; const q = d / Math.max(1 + ax * bx + az * bz, .5); out.push(c.u - (az + bz) * q, c.v + (ax + bx) * q); } return out;
}
export function inside(p: { u: number; v: number }[], u: number, v: number) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].v > v) !== (p[j].v > v) && u < (p[j].u - p[i].u) * (v - p[i].v) / (p[j].v - p[i].v) + p[i].u) c = !c; return c; }
export function shrink(p: Corner[], d: number): Corner[] | null {
  const q = inset(p, d), n = p.length; let a = 0, b = 0; for (let k = 0; k < n; k++) { const j = (k + 1) % n, x = p[j].u - p[k].u, z = p[j].v - p[k].v, X = q[j * 2] - q[k * 2], Z = q[j * 2 + 1] - q[k * 2 + 1]; if (x * X + z * Z <= .1 * (x * x + z * z) && x * x + z * z > .3) return null; a += p[k].u * p[j].v - p[j].u * p[k].v; b += q[k * 2] * q[j * 2 + 1] - q[j * 2] * q[k * 2 + 1]; }
  return b / a > .3 ? p.map((c, k) => ({ ...c, u: q[k * 2], v: q[k * 2 + 1] })) : null;
}
