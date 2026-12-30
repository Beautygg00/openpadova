import type { Building } from '../../core/shapes'; import type { TileData } from '../../core/tile'; import { houses, type House } from './house'; import { backDoor, stairOut } from './back';
export interface Door { x: number; z: number; nx: number; nz: number; wide: number; back: boolean; rise: number; out: number }
const found = new WeakMap<TileData, Map<number, House>>();
export function doors(b: Building, t: TileData): Door[] {
  let m = found.get(t); if (!m) found.set(t, m = new Map(houses(t).map(h => [h.b.id, h]))); const h = m.get(b.id), out: Door[] = []; if (!h) return out;
  for (const f of h.fronts) for (const d of f.doors) { const w = f.wall; out.push({ x: w.x + w.ux * d.u, z: w.z + w.uz * d.u, nx: -w.uz, nz: w.ux, wide: d.wide, back: false, rise: d.sill - d.y, out: d.out }); }
  const q = backDoor(h); if (q) { const w = q.wall, s = stairOut(h, w); out.push({ x: w.x + w.ux * q.u - w.uz * s, z: w.z + w.uz * q.u + w.ux * s, nx: -w.uz, nz: w.ux, wide: 1, back: true, rise: 0, out: 0 }); } return out;
}
