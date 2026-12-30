import type { Mesh, TileData } from '../../core/tile'; import { feet, floorOf } from './foot'; import { splash } from './splash';
export const after = true;
export function build(t: TileData, lod: 0 | 1, built: any): { film: Mesh | null; feet: number; long: number } | null {
  if (lod) return null; const f = feet(t, built); return { film: splash(t, f, floorOf(t)), feet: f.low.length, long: f.low.reduce((a, l) => a + l.s[l.s.length - 1], 0) };
}
