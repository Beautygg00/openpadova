import type { Ctx } from '../../core/types'; import { GRASS, PATH, PITCH, WOOD } from '../../core/tile'; import { clamp, ramp } from './mix'; import type { Now, Water } from './now'; import { Walls } from './paths';
export interface Places { pubs: [number, number][]; stations: [number, number][]; weirs: [number, number][]; water: [number, number][]; towers: [number, number, number, number?][]; markets?: [number, number][] }
const BIG: Record<string, number> = { motorway: 1, trunk: 1, primary: .9, secondary: .7, tertiary: .5, unclassified: .25, residential: .2 };
const GREEN = [GRASS, WOOD, PITCH, PATH];
export const umbrella = (x: number, z: number) => clamp(1 - (Math.hypot(Math.max(0, Math.abs(x + 1616) - 47), z + 331 - (x + 1616) * .139) - 9) / 6);
export function surround(n: Now, W: Walls, k: number) {
  const e = n.ear, r = W.room(), l = W.wall(e.fz, -e.fx), q = W.wall(-e.fz, e.fx); n.left += (l - n.left) * k; n.right += (q - n.right) * k; n.width += (r.width - n.width) * k;
  n.close += (ramp(36, 13, r.width) * ramp(.3, .62, r.walled) - n.close) * k; n.open += (clamp((r.sight - 25) / 24) - n.open) * k;
}
export function nearest(w: Water, l: [number, number][] | undefined, x: number, z: number) { w.d = 1e4; if (!l) return; for (const [a, b] of l) { const d = Math.hypot(a - x, b - z); if (d < w.d) { w.d = d; w.x = (a - x) / (d || 1); w.z = (b - z) / (d || 1); } } }
export class Space {
  private tick = 0; private aim = { under: 0, green: 0, road: .3 }; walls: Walls;
  constructor(private ctx: Ctx, private places: () => Places | null) { this.walls = new Walls((x, z) => ctx.world.inside(x, z)); }
  look(n: Now, dt: number) {
    const ctx = this.ctx, W = ctx.world, x = n.ear.x, z = n.ear.z, A = this.aim; n.ear.walls = this.walls; this.walls.frame(x, z);
    if (this.tick++ % 8 === 0) {
      let green = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, sa = Math.sin(a), ca = Math.cos(a); for (const s of [8, 22]) if (W.slot(x + sa * s, z + ca * s)?.data && GREEN.includes(W.surface(x + sa * s, z + ca * s))) green++; } A.green = clamp(green / 7);
      let road = 0, over = 0; const g = ctx.graph, y = n.ear.y - 1.6;
      for (const i of g.around(x, z)) { const e = g.edges[i]; if (e.tunnel) continue; const s = g.on(e, x, z);
        if (e.bridge) { const h = g.level(e, s.s) - y; if (h > 2.5 && h < 30) over = Math.max(over, clamp(1 - (s.dist - Math.max(e.wl, e.wr)) / 6) * Math.min(1, 12 / h)); if (h > 1.6) continue; }
        road = Math.max(road, (BIG[e.cls] ?? 0) * clamp(1 - s.dist / 90)); }
      const decks = (ctx as any).rail?.decks as Float32Array | undefined; if (decks) for (let k = 0; k < decks.length; k += 6) { const ax = decks[k], az = decks[k + 1], dx = decks[k + 2] - ax, dz = decks[k + 3] - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)), d = Math.hypot(x - ax - dx * u, z - az - dz * u); if (decks[k + 4] > y + 2) over = Math.max(over, clamp(1 - (d - decks[k + 5]) / 5)); }
      over = Math.max(over, umbrella(x, z));
      A.under = over; A.road = .12 + .88 * road;
      const p = this.places(); nearest(n.river, p?.water, x, z); nearest(n.weir, p?.weirs, x, z); n.shop = 1e3; for (const [a, b] of p?.pubs ?? []) n.shop = Math.min(n.shop, Math.hypot(a - x, b - z));
    }
    if (this.tick % 90 === 5) this.roads(n);
    const k = Math.min(1, dt * 2.5); surround(n, this.walls, k); n.green += (A.green - n.green) * k; n.road += (A.road - n.road) * k; n.under += (A.under - n.under) * Math.min(1, dt * 6);
  }
  private roads(n: Now) {
    const g = this.ctx.graph, x = n.ear.x, z = n.ear.z, l = n.roads, seen = new Set<number>(); l.length = 0;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const k of g.around(x + i * 64, z + j * 64)) { if (seen.has(k) || l.length > 40) continue; seen.add(k); const e = g.edges[k], w = BIG[e.cls] ?? 0; if (w < .25 || e.tunnel) continue; const p = g.along(e, e.len / 2), d = Math.hypot(p.x - x, p.z - z); if (d > 40 && d < 135) l.push([p.x, p.z, w]); }
  }
}
