import type { Building } from '../../core/shapes'; import type { TileData } from '../../core/tile'; import { C, D, G, S, homes } from './home'; import { walls } from './walls';
export interface Door { x: number; z: number; nx: number; nz: number; wide: number; kind: 'front' | 'side' | 'garage' | 'back' }
export function doors(b: Building, t: TileData): Door[] {
  const out: Door[] = []; for (const h of homes(b, t)) for (const w of walls(h)) for (const o of w.open) { if (o.k !== D && o.k !== C && o.k !== G && o.k !== S) continue; const u = w.u + w.du * o.u, v = w.v + w.dv * o.u, [x, z] = h.at(u, v), [a, c] = h.at(u - w.dv, v + w.du); out.push({ x, z, nx: a - x, nz: c - z, wide: o.w, kind: o.k === G ? 'garage' : o.k === S || w.side === 2 && !w.street ? 'back' : w.side === 0 || w.street ? 'front' : 'side' }); } return out;
}
