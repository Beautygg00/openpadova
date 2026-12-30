import { quarters } from '../../../places/here.ts'; import type { Edge, Graph } from '../../core/graph';
const BUSY: Record<string, number> = quarters.CYCLING;
const CLASS: Record<string, number> = { residential: .12, living_street: .15, tertiary: .25, secondary: .2, primary: .1, unclassified: .12, pedestrian: .2, trunk: 0 };
export function busy(g: Graph) { const p = new Float32Array(g.edges.length); for (const e of g.edges) { if (!e.ride || e.tunnel || e.len < 4) continue; const v = BUSY[e.name] ?? (e.bike ? .3 : CLASS[e.cls] ?? 0); const up = Math.abs(e.yb - e.ya) / e.len; p[e.id] = v * (up > .15 ? .04 : up > .1 ? .15 : up > .06 ? .45 : 1); }
  return p; }
export const hourly = (h: number) => h < 5 ? .12 : h < 7 ? .4 : h < 10 ? 1 : h < 15.5 ? .8 : h < 19.5 ? 1 : h < 22 ? .55 : .25;
const PARK = 2.2, NOCAR = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'busway', 'service']);
export function side(e: Edge, way: number) {
  const w = way > 0 ? e.wl : e.wr, spare = e.wl + e.wr - e.lanes * 3 - (e.bike ? 1.7 : 0), cars = !e.bridge && !NOCAR.has(e.cls) && spare >= (way > 0 ? 1.9 : 3.8) ? PARK : 0;
  const o = e.bike ? w - cars - (cars ? .825 : 1.175) : w - cars - (cars ? 1.05 : .95); return e.oneway ? Math.max(o, -e.wr + 1) : Math.max(o, Math.min(w * .42, 1.1));
}
