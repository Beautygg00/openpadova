import type { Edge, Graph } from '../../core/graph'; import type { TileData } from '../../core/tile'; import { STRIDE, SIDE, type Parked } from './build';
export interface Stop {
  id: number;   x: number; z: number;   fx: number; fz: number;
    arc: number; p: number; kerb: number;   back: number;
    last: number; busy: any;
}
const BEHIND = 21, AHEAD = 6.5, SPACING = 30, { abs, atan2, cos, floor, hypot, max, min, sin, PI } = Math, key = (x: number, z: number) => (floor(x / 256) + 2048) * 4096 + floor(z / 256) + 2048;
const ROADS = new Set(['trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street']);
export class Stops {
    private at = new Map<number, Stop[]>(); private tiles = new Map<number, Stop[]>(); count = 0;
    line: Uint8Array;
  constructor(private g: Graph) { const n = g.edges.length; this.line = new Uint8Array(n); }
  on(arc: number): Stop[] | undefined { return this.at.get(arc); }
  tile(t: TileData, kind: number): Stop[] {
    const k = key(t.x0 + 1, t.z0 + 1), had = this.tiles.get(k); if (had) return had; const out: Stop[] = [], a = t.a; this.tiles.set(k, out); if (!a.p_kind) return out;
    for (let i = 0; i < a.p_kind.length; i++) if (a.p_kind[i] === kind) {
      const x = t.x0 + a.p_pos[i * 2] / 50, z = t.z0 + a.p_pos[i * 2 + 1] / 50, yaw = a.p_yaw[i] / 65536 * PI * 2, fx = sin(yaw), fz = cos(yaw); let best: Stop | null = null, d = 9;
      for (const q of this.g.around(x, z)) { const e = this.g.edges[q]; if (!e.ride || e.tunnel || !ROADS.has(e.cls)) continue; const s = this.g.on(e, x, z), w = s.side > 0 ? e.wr : e.wl, back = s.dist - w; if (back > d || back < -1 || abs(s.dist - abs(s.side)) > .5) continue; const right = s.side > 0; if (right && e.oneway || (fx * s.dz - fz * s.dx) * (right ? 1 : -1) < .8) continue; d = back; best = { id: k * 64 + i, x, z, fx, fz, arc: e.id * 2 + (right ? 1 : 0), p: right ? e.len - s.s : s.s, kerb: w, back, last: -1e9, busy: null }; }
      if (!best) continue; let l = this.at.get(best.arc); if (!l) this.at.set(best.arc, l = []); if (l.some(o => abs(o.p - best!.p) < SPACING)) continue; l.push(best); l.sort((p, q) => p.p - q.p); out.push(best); this.count++; this.mark(this.g.edges[best.arc >> 1]);
    } return out;
  }
  private mark(e: Edge) { this.line[e.id] = 2; for (const n0 of [e.a, e.b]) { let n = n0, at = e, left = 520; while (left > 0) { let next: Edge | null = null; for (const q of this.g.out[n]) { const o = this.g.edges[q]; if (o !== at && o.name === e.name && o.name && o.ride && !o.tunnel) { next = o; break; } } if (!next || next === e) break; if (!this.line[next.id]) this.line[next.id] = 1; left -= next.len; n = next.a === n ? next.b : next.a; at = next; } } }
}
export function inZone(s: Stop, x: number, z: number) { const dx = x - s.x, dz = z - s.z, out = dx * s.fx + dz * s.fz, along = dx * s.fz - dz * s.fx; return out > -.5 && out < s.back + 3.4 && along > -BEHIND && along < AHEAD; }
export function clearKerb(x0: number, z0: number, p: Parked, stops: Stop[]): boolean {
  let near = false; for (const s of stops) if (s.x > x0 - 25 && s.x < x0 + 281 && s.z > z0 - 25 && s.z < z0 + 281) near = true; if (!near) return false; const c = p.cars; let to = 0, gone = 0;
  for (let q = 0; q < SIDE * SIDE; q++) { const from = p.runs[q * 2], n = p.runs[q * 2 + 1]; p.runs[q * 2] = to; for (let i = from; i < from + n; i++) { const o = i * STRIDE, x = x0 + c[o], z = z0 + c[o + 2]; if (stops.some(s => inZone(s, x, z))) { gone++; continue; } if (i !== to) c.copyWithin(to * STRIDE, o, o + STRIDE); to++; } p.runs[q * 2 + 1] = to - p.runs[q * 2]; }
  p.n = to; return gone > 0;
}
