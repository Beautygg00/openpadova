import type { Ctx, Tile } from '../../core/types'; import { rnd } from '../../core/shapes'; import { WALK } from '../../core/tile'; import { LONG } from './place';
  export interface Stand { x: number; z: number; yaw: number; fell: number;   stray: boolean; id: number }
  export const DOCK = 9;
const PITCH = .53;   const SLOTS = [-1.85, -1.35, -.70, -.20, .45, .95, 1.42];
export function stands(t: Tile, ctx: Ctx): Stand[] {
  const a = t.data.a as any, X0 = t.data.x0, Z0 = t.data.z0, out: Stand[] = []; if (a.p_kind) for (let k = 0; k < a.p_kind.length; k++) if (a.p_kind[k] === DOCK) {
    const x = X0 + a.p_pos[k * 2] / 50, z = Z0 + a.p_pos[k * 2 + 1] / 50, ry = a.p_yaw[k] / 65536 * Math.PI * 2, id = Math.abs((X0 * 31 + Z0 * 17 + k * 101) | 0), r = (n: number) => rnd(id, n), c = Math.cos(ry), s = Math.sin(ry), full = .5 + .4 * r(1), at = (lx: number, lz: number, yaw: number, fell: number, n: number) => out.push({ x: x + lx * c + lz * s, z: z - lx * s + lz * c, yaw, fell, stray: false, id: id * 13 + n });
    for (let j = 0; j < SLOTS.length; j++) if (r(10 + j) < full) at(SLOTS[j] + (r(30 + j) - .5) * .06, (j % 2 ? .13 : -.09) + (r(40 + j) - .5) * .2, -ry + (r(50 + j) < .24 ? Math.PI : 0) + (r(60 + j) - .5) * .14, 0, j);
    if (r(2) < .3) at(2.55, .15, -ry + 1.2 + r(3), r(4) < .5 ? 1 : -1, 20);
    const g = ctx.graph.nearest(x, z, 24, e => e.ride && !e.tunnel && !e.bridge); if (g && r(5) < .75) { const e = g.side > 0 ? 1 : -1, d = (r(6) < .5 ? -1 : 1) * (11 + 26 * r(7)), o = (e > 0 ? g.edge.wr : g.edge.wl) + .75, px = g.x + g.dx * d - g.dz * e * o, pz = g.z + g.dz * d + g.dx * e * o; if (px > X0 + 1 && pz > Z0 + 1 && px < X0 + 255 && pz < Z0 + 255 && t.data.surface(px, pz) === WALK) out.push({ x: px, z: pz, yaw: Math.atan2(g.dx, -g.dz) + (r(8) - .5) * .5 + (r(9) < .5 ? Math.PI : 0), fell: 0, stray: true, id: id * 13 + 21 }); }
  }
  for (const l of LONG) { const b = bay(ctx, l); if (!b) continue; for (let k = 0; k < b.long / PITCH; k++) { const r = (n: number) => rnd(k * 7 + 3, n + 90), u = (k + .5) * PITCH - b.long / 2; if (r(1) > .8) continue; const over = r(2) < .14 ? 1.75 : 0, x = b.x + b.dx * u + b.nx * (1.08 + over + (r(3) - .5) * .3), z = b.z + b.dz * u + b.nz * (1.08 + over + (r(3) - .5) * .3); if (x < X0 || z < Z0 || x >= X0 + 256 || z >= Z0 + 256) continue; out.push({ x, z, yaw: Math.atan2(-b.nx, b.nz) + (r(4) < .2 ? Math.PI : 0) + (r(5) - .5) * (over ? 1.4 : .16), fell: over && r(6) < .35 ? 1 : 0, stray: false, id: 9000 + k }); } }
  return out;
}
export function bay(ctx: Ctx, l: (typeof LONG)[0]) { const g = ctx.graph.nearest(l.x, l.z, 20, e => e.ride && !e.tunnel && !e.bridge); if (!g) return null; const e = g.side > 0 ? 1 : -1, o = e > 0 ? g.edge.wr : g.edge.wl, nx = -g.dz * e, nz = g.dx * e; return { x: g.x + nx * o, z: g.z + nz * o, dx: g.dx, dz: g.dz, nx, nz, long: l.long }; }
