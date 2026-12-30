import earcut from 'earcut'; import { Grow, type Mesh, type TileData } from '../../core/tile'; import { buildings, rnd, type Building } from '../../core/shapes'; import { owner } from '../../core/owners';
type RGB = [number, number, number];
  const WALL: RGB[] = [[184, 172, 150], [201, 180, 142], [146, 102, 84], [126, 124, 120], [128, 90, 76], [174, 168, 156], [212, 206, 194], [98, 116, 128], [150, 147, 141], [182, 156, 117]];
  const USUAL = [1, 1, 5, 6, 1, 7, 6, 0, 1, 0, 8, 8];
const SLATE: RGB = [72, 76, 84], TILE: RGB = [98, 78, 68], FELT: RGB = [98, 96, 92];
  type Plane = [number, number, number];
function roof(b: Building): Plane[] {
  if (!b.shape || b.rings.length > 1 || b.top - b.eave < .4) return [[0, 0, b.top]]; const p = b.rings[0].pts, ux = Math.cos(b.axis), uz = Math.sin(b.axis); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (let k = 0; k < p.length; k += 2) { const u = p[k] * ux + p[k + 1] * uz, v = p[k + 1] * ux - p[k] * uz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const steep = b.shape === 3 ? (b.top - b.eave) / Math.min(1.6, (v1 - v0) / 3) : (b.top - b.eave) * 2 / Math.max(v1 - v0, .5), plane = (nx: number, nz: number, at: number): Plane => [nx * steep, nz * steep, b.eave - at * steep];
  const l = [plane(-uz, ux, v0), plane(uz, -ux, -v1)]; if (b.shape > 1) l.push(plane(ux, uz, u0), plane(-ux, -uz, -u1)); if (b.shape === 3) l.push([0, 0, b.top]); return l;
}
const at = (p: Plane, x: number, z: number) => p[0] * x + p[1] * z + p[2], lowest = (l: Plane[], x: number, z: number) => { let y = 1e9; for (const p of l) y = Math.min(y, at(p, x, z)); return y; };
function under(pts: ArrayLike<number>, l: Plane[], k: number): number[] {
  let o = Array.from(pts); for (let j = 0; j < l.length && o.length; j++) { if (j === k) continue; const d = (x: number, z: number) => at(l[j], x, z) - at(l[k], x, z), out: number[] = []; for (let q = 0; q < o.length; q += 2) { const n = (q + 2) % o.length, a = d(o[q], o[q + 1]), b = d(o[n], o[n + 1]); if (a >= 0) out.push(o[q], o[q + 1]); if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push(o[q] + (o[n] - o[q]) * t, o[q + 1] + (o[n + 1] - o[q + 1]) * t); } } o = out; } return o;
}
export function build(t: TileData, lod: 0 | 1): { walls: Mesh } | null {
  const P = new Grow<Float32Array>(Float32Array, 1 << 14), N = new Grow<Int8Array>(Int8Array, 1 << 14), C = new Grow<Uint8Array>(Uint8Array, 1 << 14), I = new Grow<Uint32Array>(Uint32Array, 1 << 14); let v = 0;
  for (const b of buildings(t)) {
    if (owner(b.kind) !== 'buildings' || lod && b.kind === 9) continue; const s = .84 + rnd(b.id) * .26, w = (rnd(b.id, 1) - .5) * 14, tint = (c: RGB) => [Math.min(255, c[0] * s + w), Math.min(255, c[1] * s), Math.min(255, c[2] * s - w), 255], wall = tint(WALL[b.mat] && b.mat ? WALL[b.mat] : WALL[USUAL[b.kind] ?? 0]), l = roof(b), top = tint(l.length < 2 ? FELT : b.kind === 2 || b.kind === 3 ? TILE : SLATE);
    for (const r of b.rings) {
      const n = r.pts.length / 2; for (let k = 0; k < n; k++) {
        const q = (k + 1) % n, x0 = r.pts[k * 2], z0 = r.pts[k * 2 + 1], x1 = r.pts[q * 2], z1 = r.pts[q * 2 + 1], len = Math.hypot(x1 - x0, z1 - z0); if (len < .02) continue; const y0 = Math.max(b.base, r.face[k] === 2 ? b.lo + r.cover[k] - .3 : -1e9), nx = (z1 - z0) / len * 127, nz = -(x1 - x0) / len * 127;
        const cuts = [0, 1]; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { const a = at(l[i], x0, z0) - at(l[j], x0, z0), c = at(l[i], x1, z1) - at(l[j], x1, z1); if (a * c < 0) cuts.push(a / (a - c)); } cuts.sort((a, c) => a - c);
        for (let i = 1; i < cuts.length; i++) { const f = cuts[i - 1], g = cuts[i]; if (g - f < 1e-4) continue; const ax = x0 + (x1 - x0) * f, az = z0 + (z1 - z0) * f, bx = x0 + (x1 - x0) * g, bz = z0 + (z1 - z0) * g, ya = lowest(l, ax, az), yb = lowest(l, bx, bz); if (y0 >= Math.max(ya, yb)) continue; P.push(ax, y0, az, bx, y0, bz, bx, Math.max(y0, yb), bz, ax, Math.max(y0, ya), az); for (let j = 0; j < 4; j++) { N.push(nx, 0, nz, 0); C.push(...wall); } I.push(v, v + 2, v + 1, v, v + 3, v + 2); v += 4; }
      }
    }
    l.forEach((p, i) => {
      const holes: number[] = []; let flat: number[] = []; if (l.length < 2) b.rings.forEach((r, j) => { if (j) holes.push(flat.length / 2); flat.push(...r.pts); }); else flat = under(b.rings[0].pts, l, i); if (flat.length < 6) return;
      const tri = earcut(flat, holes), o = v, m = Math.hypot(p[0], p[1], 1); for (let k = 0; k < flat.length; k += 2) { P.push(flat[k], at(p, flat[k], flat[k + 1]), flat[k + 1]); N.push(-p[0] / m * 127, 127 / m, -p[1] / m * 127, 0); C.push(...top); v++; }
      for (let k = 0; k < tri.length; k += 3) { const [a, d, e] = [tri[k], tri[k + 1], tri[k + 2]], up = (flat[d * 2 + 1] - flat[a * 2 + 1]) * (flat[e * 2] - flat[a * 2]) - (flat[d * 2] - flat[a * 2]) * (flat[e * 2 + 1] - flat[a * 2 + 1]); up > 0 ? I.push(o + a, o + d, o + e) : I.push(o + a, o + e, o + d); }
    });
  }
  return v ? { walls: { attrs: { position: { array: P.done(), size: 3 }, normal: { array: N.done(), size: 4, norm: true }, color: { array: C.done(), size: 4, norm: true } }, index: I.done() } } : null;
}
