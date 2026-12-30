import type { Ctx } from '../../core/types';
import type { Edge, Spot } from '../../core/graph';
import { ROAD, WATER } from '../../core/tile';
export interface Stand { x: number; z: number; yaw: number; edge?: Edge;   s: number; dir: 1 | -1;   clear?: boolean;   back?: number }
const open = (e: Edge) => e.ride && !e.tunnel && !/motorway/.test(e.cls), street = (e: Edge) => open(e) && !/path|cycleway|pedestrian/.test(e.cls);
const inLane = (ctx: Ctx, e: Edge, s: number, dir: 1 | -1): Stand => ({ ...ctx.graph.lane(e, s, dir), edge: e, s, dir });
function nearest(ctx: Ctx, x: number, z: number, all = false): Spot | null {
  for (const ok of all ? [open] : [street, open]) for (const reach of [0, 60, 130, 260]) {
    let best: Spot | null = null; const n = Math.ceil(reach / 60);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const s = ctx.graph.nearest(x + i * 60, z + j * 60, 60, ok); if (!s) continue;
      s.dist = Math.hypot(s.x - x, s.z - z); if (!best || s.dist < best.dist) best = s;
    }
    if (best) return best;
  }
  return null;
}
export function stand(ctx: Ctx, x: number, z: number, look?: number, all = false): Stand {
  const best = nearest(ctx, x, z, all); if (!best) return { x, z, yaw: look ?? ctx.ride.yaw, s: 0, dir: 1 };
  const e = best.edge, s = e.len > e.sa + e.sb + 14 ? Math.min(Math.max(best.s, e.sa + 7), e.len - e.sb - 7) : e.len / 2;
  const p = ctx.graph.along(e, s), way = Math.atan2(p.dx, -p.dz), right = (z - best.z) * p.dx - (x - best.x) * p.dz;
  const dir: 1 | -1 = e.oneway ? 1 : look !== undefined ? (Math.cos(way - look) >= 0 ? 1 : -1) : right > 0 ? -1 : 1;
  return inLane(ctx, e, s, dir);
}
export function behind(ctx: Ctx, at: Stand, d: number): { x: number; z: number; yaw: number; past?: number } {
  const G = ctx.graph; let e = at.edge, { s, dir } = at;
  if (!e) return { x: at.x - Math.sin(at.yaw) * d, z: at.z + Math.cos(at.yaw) * d, yaw: at.yaw, past: at.clear ? 0 : d };
  for (let hop = 0; hop < 12; hop++) {
    const room = dir > 0 ? s : e.len - s;
    if (room >= d) { const p = G.along(e, dir > 0 ? s - d : s + d); return { x: p.x, z: p.z, yaw: Math.atan2(p.dx * dir, -p.dz * dir) }; }
    d -= room;
    const node: number = dir > 0 ? e.a : e.b, p = G.along(e, dir > 0 ? 0 : e.len), yaw = Math.atan2(p.dx * dir, -p.dz * dir);
    let next: Edge | null = null, way: 1 | -1 = 1, straight = .75;
    for (const k of G.out[node]) {
      const o = G.edges[k]; if (o === e || o.tunnel) continue;
      const w: 1 | -1 = o.b === node ? 1 : -1, q = G.along(o, w > 0 ? o.len : 0), c = Math.cos(Math.atan2(q.dx * w, -q.dz * w) - yaw);
      if (c > straight) { straight = c; next = o; way = w; }
    }
    if (!next) return { x: p.x - Math.sin(yaw) * d, z: p.z + Math.cos(yaw) * d, yaw, past: d };
    e = next; dir = way; s = way > 0 ? e.len : 0;
  }
  return { x: at.x, z: at.z, yaw: at.yaw };
}
export function settle(ctx: Ctx, at: Stand): Stand {
  const W = ctx.world, f = Math.sin(at.yaw), g = -Math.cos(at.yaw), e = at.edge;
  const good = (x: number, z: number, road: boolean) => {
    for (const o of [-.7, 0, .8, 1.8, 3.2, 5]) if (W.collide(x + f * o, z + g * o, .55).hit) return false;
    const s = W.ground(x, z); return s.cls === ROAD || s.deck || !road && s.cls !== WATER;
  };
  if (!e || at.clear || good(at.x, at.z, true)) return at;
  for (const road of [true, false]) for (const along of [0, 3, -3, 6, -6, 10, -10, 15, -15, 22, -22, 30, -30]) {
    const s = at.s + along * at.dir; if (s < 2 || s > e.len - 2) continue;
    for (const out of [1, .75, .5, .25, 0]) { const p = ctx.graph.lane(e, s, at.dir, out); if (good(p.x, p.z, road)) return { ...p, edge: e, s, dir: at.dir }; }
  }
  return at;
}
