import { signs } from '../../../places/here.ts'; import type { Ctx } from '../../core/types'; import type { Edge } from '../../core/graph'; import { T, ROAD, WALK, PLAZA, KERB, WATER } from '../../core/tile'; import { rnd } from '../../core/shapes';
import { namePlate, routes, type Board } from './words';
export interface Out { put(model: string, x: number, y: number, z: number, yaw: number, o?: { c?: number; v?: number; seed?: number; sx?: number; sy?: number }): void; board(b: Board): void; solid(x: number, z: number, r: number): void; perch(...p: number[]): void }
const PI = Math.PI;
 
const at = (lat: number, lon: number): [number, number] => [(lon + 4.2325) * 62640, -(lat - 55.8555) * 111320];
export const CENTRE = at(signs.CENTRE[0], signs.CENTRE[1]);
 
const PLACES: { to: string; road?: string; p: [number, number]; near?: boolean }[] = signs.PLACES.map(({ at: p, ...o }) => ({ ...o, p: at(p[0], p[1]) }));
const BIG: Record<string, number> = { trunk: 3, primary: 3, secondary: 2, tertiary: 1 };
  export const sorted = (ctx: Ctx) => { if (ctx.graph) index(ctx); };
const byTile = new WeakMap<object, Map<string, { e: Edge[]; n: number[] }>>();
function index(ctx: Ctx) {
  const G = ctx.graph; let m = byTile.get(G); if (m) return m; m = new Map(); const get = (x: number, z: number) => { const k = `${Math.floor(x / T)}_${Math.floor(z / T)}`; let l = m!.get(k); if (!l) m!.set(k, l = { e: [], n: [] }); return l; };
  for (const e of G.edges) { const p = G.along(e, e.len / 2); get(p.x, p.z).e.push(e); } for (let n = 0; n < G.nx.length; n++) if (G.out[n].length > 2) get(G.nx[n], G.nz[n]).n.push(n); byTile.set(G, m); return m;
}
 
const ZONE = signs.ZONE.map(p => at(p[0], p[1]));
const inZone = (x: number, z: number) => { let c = false; for (let i = 0, j = ZONE.length - 1; i < ZONE.length; j = i++) { const [xi, zi] = ZONE[i], [xj, zj] = ZONE[j]; if (zi > z !== zj > z && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
 
export function wallAt(ctx: Ctx, x: number, z: number, nx: number, nz: number, from: number, to: number) {
  let last = from; if (ctx.world.inside(x + nx * from, z + nz * from)) return -1;
  for (let d = from + .35; d <= to; d += .35) { if (ctx.world.inside(x + nx * d, z + nz * d)) { let a = last, b = d; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; ctx.world.inside(x + nx * m, z + nz * m) ? b = m : a = m; } return a; } last = d; } return -1;
}
const street = (e: Edge) => !e.bridge && !e.tunnel && !/motorway|path|cycleway/.test(e.cls);

 
export function* town(ctx: Ctx, i: number, j: number, out: Out): Generator<void> {
  const G = ctx.graph, here = index(ctx).get(`${i}_${j}`); if (!here) return; const W = ctx.world;
  const ground = (x: number, z: number) => W.height(x, z) + KERB, walkable = (x: number, z: number) => { const s = W.surface(x, z); return s !== ROAD && s !== WATER; };
   
  for (const n of here.n) {
    yield; const seen = new Set<string>();
    for (const k of G.out[n]) {
      yield; const e = G.edges[k]; if (!e.name || seen.has(e.name) || !street(e) || e.len < 14 || /^[AM]\d/.test(e.name)) continue; seen.add(e.name);
      const from = e.a === n, gap = (from ? e.sa : e.sb) + 2.2; if (gap > e.len - 2) continue; const p = G.along(e, from ? gap : e.len - gap), dx = from ? p.dx : -p.dx, dz = from ? p.dz : -p.dz;
      const side = rnd(n * 31 + k, 1) < .5 ? 1 : -1, nx = -dz * side, nz = dx * side, half = (side > 0) === from ? e.wr : e.wl;
      const pl = namePlate(e.name, false), wall = wallAt(ctx, p.x, p.z, nx, nz, half + .5, half + e.walk + 3), yaw = Math.atan2(-nx, -nz);
      if (wall > 0) { const x = p.x + nx * (wall - .03), z = p.z + nz * (wall - .03), y = ground(x, z) + 3.55; out.put('plateBack', x, y, z, yaw, { sx: pl.w, sy: 1.5 }); out.board({ x: p.x + nx * (wall - .05), y, z: p.z + nz * (wall - .05), yaw, ...pl }); }
    }
     
  }
   
  for (const e of here.e) {
    yield; if (!street(e) || e.cls === 'pedestrian' && e.len < 10) continue; const id = e.id;
     
    if (e.cls !== 'pedestrian') for (let s = 7 + rnd(id, 1) * 12, k = 0; s < e.len - 6; s += 19 + rnd(id, k++ + 2) * 26) { const p = G.along(e, s), o = (rnd(id, k + 40) - .5) * (e.wl + e.wr - 2.4) + (e.wr - e.wl) / 2, x = p.x - p.dz * o, z = p.z + p.dx * o; if (W.surface(x, z) === ROAD) out.put('cover', x, W.height(x, z), z, rnd(id, k) * 6.28, { seed: rnd(id, k + 90) }); }
     
    if (e.cls !== 'residential' && e.cls !== 'tertiary' && e.cls !== 'unclassified') continue;
     
    if (rnd(id, 21) < .035 && e.len > 30) { const s = e.len * (.3 + rnd(id, 22) * .4), p = G.along(e, s), side = rnd(id, 23) < .5 ? 1 : -1, nx = -p.dz * side, nz = p.dx * side, half = side > 0 ? e.wr : e.wl; const bays = 2 + (rnd(id, 24) * 3 | 0);
      for (let k = 0; k < bays; k++) { yield; const q = G.along(e, s + (k - bays / 2) * 5), w = wallAt(ctx, q.x, q.z, nx, nz, half + 1.6, half + e.walk + 3); if (w < 0) continue; const x = q.x + nx * (w - .04), z = q.z + nz * (w - .04); out.put('scaffold', x, ground(x, z), z, Math.atan2(-nx, -nz), { seed: rnd(id, k + 30) }); out.solid(x - nx * 1.3 + p.dx * 1.7, z - nz * 1.3 + p.dz * 1.7, .12); out.solid(x - nx * 1.3 - p.dx * 1.7, z - nz * 1.3 - p.dz * 1.7, .12); } }
  }
}
 
const LINES = signs.LINES;
export function flagRoutes(id: number) { const n = 1 + (rnd(id, 61) * 5 | 0), start = rnd(id, 62) * LINES.length | 0, got = new Set<string>(); for (let k = 0; k < n; k++) got.add(LINES[(start + k * 5 + (rnd(id, 63 + k) * 3 | 0)) % LINES.length]); return routes([...got]); }
