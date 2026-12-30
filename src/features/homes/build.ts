import type { Mesh, TileData } from '../../core/tile'; import { city } from '../blocks/seen'; import { Out } from './emit'; import { homes } from './home'; import { draw } from './draw'; import { walls } from './walls'; import { split, square } from '../../core/parts'; import { owner } from '../../core/owners';
const D = new Out(), K = new Out(), G = new Out(), L = new Out(), all = [D, K, G, L];
export function build(t: TileData, lod: 0 | 1): { detail: Mesh | null; cut: Mesh | null; glass: Mesh | null; plain: Mesh | null; n: number } | null {
  for (const o of all) o.reset(); let n = 0;   const runs: number[][] = [[], [], [], []];
  for (const b of city(t)) { if (owner(b.kind) !== 'homes') continue; for (const h of homes(b, t)) { n++; const w = walls(h); if (!lod) draw(h, w, D, K, G, true); draw(h, w, L, K, G, false); const c = h.at(h.W / 2, -h.D / 2), q = square(c[0], c[1]); all.forEach((o, i) => runs[i].push(o.i, q)); } }
  if (!n) return null; const [detail, cut, glass, plain] = all.map((o, i) => { const m = o.done(); if (m) split(m, runs[i]); return m; }); return { detail, cut, glass, plain, n };
}
