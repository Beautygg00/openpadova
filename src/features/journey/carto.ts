import { place, quarters } from '../../../places/here.ts'; import type { Ctx } from '../../core/types';
import type { Edge } from '../../core/graph';
import { bitmap } from '../../core/image';
import { loadPacked } from '../../core/pack';
export interface View { x: number; z: number;   k: number; w: number; h: number; dpr: number }
interface Box { path: Path2D; x0: number; z0: number; x1: number; z1: number }
 
export interface Chain { name: string; tier: number; pts: number[]; at: number[]; len: number }
interface Hood { name: string; x: number; z: number; r: number }

export const INK = '#101316', PAPER = '#ffffff', ORANGE = '#e8590c', FONT = "'Archivo', 'Helvetica Neue', Arial, sans-serif";
const LAND = '#e8eaeb', RIVER = '#a9bac4';
const FILL: Record<string, string> = { works: '#dfe2e3', park: '#cfdac8', wood: '#bccbb4', pitch: '#c5d3bd', square: '#f4f5f5', water: RIVER, house: '#c9cdd0' };
 
const TIER: Record<string, number> = { cycleway: 0, path: 0, pedestrian: 1, service: 1, busway: 1, living_street: 2, unclassified: 2, residential: 2, tertiary: 3, secondary: 3, primary: 4, trunk: 4, motorway_link: 5, motorway: 5 };
export const tierOf = (cls: string) => TIER[cls] ?? 2;
const WIDE = [2.4, 4.5, 9, 12, 15, 13], THIN = [0, .4, .75, 1.25, 1.9, 1.7], CELL = 1024;

const SHORT: [RegExp, string][] = [[/^Piazzale /, 'P.le '], [/^Piazzetta /, 'P.tta '], [/^Piazza /, 'P.za '], [/^Corso /, 'C.so '], [/^Viale /, 'V.le '], [/^Vicolo /, 'Vic. '], [/^Galleria /, 'Gall. '], [/^Riviera /, 'Riv. '], [/^Largo /, 'L.go ']];
export const short = (s: string) => SHORT.reduce((t, [a, b]) => t.replace(a, b), s);
 
export const street = (s: string) => s;
export const hoodName = (s: string) => s.split(' / ')[0];
 
const CENTRE = quarters.DISTRICTS;
 
export function district(ctx: Ctx, x: number, z: number): string {
  let best = '', d = 1; if (!elsewhere(ctx)) for (const [n, cx, cz, r] of CENTRE) { const q = Math.hypot(cx - x, cz - z) / (r * 1.15); if (q < d) { d = q; best = n; } }
  return best || hoodName(ctx.graph.hoodAt(x, z));
}
 
export const stands = (ctx: Ctx, x: number, z: number, m = 80) => [[-m, -m], [m, -m], [-m, m], [m, m]].every(([a, b]) => ctx.world.have.has(`${Math.floor((x + a) / 256)}_${Math.floor((z + b) / 256)}`));
 
export const elsewhere = (ctx: Ctx) => Math.abs(ctx.index.origin[0] - place.origin.lon) > .5;

export class Carto {
  ready: Promise<void>; hoods: Hood[] = [];   whole = false;
  private relief: ImageBitmap | null = null; private box = [0, 0, 0, 0]; private shapes = new Map<string, Box[]>(); private order: string[] = [];
  private tiers: Map<string, Box>[] = WIDE.map(() => new Map()); private houses = new Map<string, Path2D>(); private runs = new Map<string, [number, number]>();
  private chains: Chain[] | null = null;   get streets(): Chain[] { return this.chains ??= this.join(); }   subway: number[][] = [];   river: { rings: number[][]; parts: number[] } | null = null; private drawn = new Set<string>();
  constructor(private ctx: Ctx) {
    const run = ctx.far.a.run; for (let k = 0; k < run.length; k += 4) this.runs.set(`${run[k]}_${run[k + 1]}`, [run[k + 2], run[k + 3]]);
    for (const e of ctx.graph.edges) if (!e.tunnel) this.street(this.tiers[TIER[e.cls] ?? 2], e);
    this.districts(); this.ready = elsewhere(ctx) ? Promise.resolve() : this.load().catch(e => console.error('journey: no map', e));
  }
  private async load() {
    const [picture, { meta, a }] = await Promise.all([bitmap(new URL('journey/relief.webp', document.baseURI).href), loadPacked(new URL('journey/map.bin', document.baseURI).href)]);
    this.relief = picture; this.box = meta.box; this.order = meta.order;
    for (const name of [...meta.order, 'rail', 'burn', 'subway']) this.shapes.set(name, this.unfold(a[name], a[`${name}_n`], a[`${name}_p`]));
    { let o = 0, x = 0, z = 0; for (const n of a.subway_n) { const l: number[] = []; for (let k = 0; k < n; k++, o += 2) { x += a.subway[o]; z += a.subway[o + 1]; l.push(x / 2, z / 2); } this.subway.push(l); } }
    { let o = 0, x = 0, z = 0; const rings: number[][] = []; for (const n of a.water_n) { const l: number[] = []; for (let k = 0; k < n; k++, o += 2) { x += a.water[o]; z += a.water[o + 1]; l.push(x / 2, z / 2); } rings.push(l); } this.river = { rings, parts: Array.from(a.water_p as Uint16Array) }; }
    for (const [i, j] of meta.built) this.drawn.add(`${i}_${j}`); this.whole = true;
  }
   
  private unfold(step: ArrayLike<number>, sizes: ArrayLike<number>, parts?: ArrayLike<number>): Box[] {
    const boxes = new Map<string, Box>(); let o = 0, x = 0, z = 0, left = 0, shape = 0, into: Box | null = null;
    for (let l = 0; l < sizes.length; l++) {
      if (!left) { left = parts ? parts[shape++] : 1; into = null; } left--;
      for (let k = 0; k < sizes[l]; k++, o += 2) {
        x += step[o]; z += step[o + 1]; const X = x / 2, Z = z / 2;
        if (!into) { const key = `${Math.floor(X / CELL)}_${Math.floor(Z / CELL)}`; into = boxes.get(key) ?? { path: new Path2D(), x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 }; boxes.set(key, into); }
        k ? into.path.lineTo(X, Z) : into.path.moveTo(X, Z); this.grow(into, X, Z);
      }
      if (parts) into!.path.closePath();
    }
    return [...boxes.values()];
  }
  private grow(b: Box, x: number, z: number) { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); }
  private street(m: Map<string, Box>, e: Edge) {
    const p = e.pts, n = p.length / 2, mid = (n >> 1) * 2, key = `${Math.floor(p[mid] / CELL)}_${Math.floor(p[mid + 1] / CELL)}`;
    let b = m.get(key); if (!b) m.set(key, b = { path: new Path2D(), x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 });
    for (let k = 0; k < n; k++) { const x = p[k * 2], z = p[k * 2 + 1]; k ? b.path.lineTo(x, z) : b.path.moveTo(x, z); this.grow(b, x, z); }
  }
   
  private districts() {
    const g = this.ctx.graph as any, [w, d, s, x0, z0] = g.hm as number[], sum = new Map<number, number[]>(), ours = elsewhere(this.ctx) ? [] : CENTRE;
    for (let r = 0; r < d; r++) for (let c = 0; c < w; c++) { const v = g.hood[r * w + c]; if (!v) continue; let q = sum.get(v); if (!q) sum.set(v, q = [0, 0, 0]); q[0]++; q[1] += c; q[2] += r; }
    for (const [v, [n, c, r]] of sum) { const x = x0 + (c / n + .5) * s, z = z0 + (r / n + .5) * s; if (!ours.some(o => Math.hypot(o[1] - x, o[2] - z) < o[3] * 1.5)) this.hoods.push({ name: hoodName(g.hn[v]), x, z, r: Math.min(700, Math.sqrt(n) * s / 2) }); }
    this.hoods.sort((a, b) => b.r - a.r); this.hoods.unshift(...ours.map(([name, x, z, r]) => ({ name, x, z, r })));
  }
   
  private boxes(key: string): Path2D | null {
    let p = this.houses.get(key); if (p) return p; const r = this.runs.get(key); if (!r) return null; p = new Path2D(); const a = this.ctx.far.a;
    for (let n = r[0]; n < r[0] + r[1]; n++) {
      const x = a.x[n], z = a.z[n], w = a.w[n] / 20, d = a.d[n] / 20, t = a.yaw[n] / 255 * Math.PI, c = Math.cos(t), s = Math.sin(t);
      p.moveTo(x - w * c + d * s, z - w * s - d * c); p.lineTo(x + w * c + d * s, z + w * s - d * c); p.lineTo(x + w * c - d * s, z + w * s + d * c); p.lineTo(x - w * c - d * s, z - w * s + d * c); p.closePath();
    }
    this.houses.set(key, p); if (this.houses.size > 900) this.houses.delete(this.houses.keys().next().value!); return p;
  }
   
  land(g: CanvasRenderingContext2D, v: View) {
    const { k, dpr } = v, x0 = v.x - v.w / 2 / k, x1 = v.x + v.w / 2 / k, z0 = v.z - v.h / 2 / k, z1 = v.z + v.h / 2 / k, q = k * dpr;
    const seen = (b: Box) => b.x1 > x0 - 20 && b.x0 < x1 + 20 && b.z1 > z0 - 20 && b.z0 < z1 + 20, lines = (l: Iterable<Box>) => { for (const b of l) if (seen(b)) g.stroke(b.path); }, get = (n: string) => this.shapes.get(n) ?? [];
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = LAND; g.fillRect(0, 0, v.w * dpr, v.h * dpr); g.setTransform(q, 0, 0, q, (v.w / 2 - v.x * k) * dpr, (v.h / 2 - v.z * k) * dpr); g.lineCap = g.lineJoin = 'round';
    const near = Math.min(1, Math.max(0, (k - .1) / .14));
    for (const n of this.order) if (n !== 'house' && n !== 'water') { g.fillStyle = FILL[n]; for (const b of get(n)) if (seen(b)) g.fill(b.path, 'evenodd'); }
    if (this.relief) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .62; g.imageSmoothingQuality = 'high'; g.drawImage(this.relief, this.box[0], this.box[1], this.box[2], this.box[3]); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    g.strokeStyle = RIVER; g.lineWidth = Math.max(3, .7 / k); if (k > .05) lines(get('burn')); g.fillStyle = RIVER; for (const b of get('water')) if (seen(b)) g.fill(b.path, 'evenodd');
    if (near) {
      g.fillStyle = FILL.house; g.globalAlpha = near; for (const b of get('house')) if (seen(b)) g.fill(b.path, 'evenodd');
      if (k > .3) { g.strokeStyle = 'rgba(60,68,76,.3)'; g.lineWidth = .7 / k; lines(get('house')); }
      for (let i = Math.floor(x0 / 256); i <= Math.floor(x1 / 256); i++) for (let j = Math.floor(z0 / 256); j <= Math.floor(z1 / 256); j++) { const key = `${i}_${j}`, p = this.drawn.has(key) ? null : this.boxes(key); if (p) g.fill(p); }
      g.globalAlpha = 1;
    }
    this.roads(g, v, lines);
    if (k > .04) { g.strokeStyle = 'rgba(70,74,80,.55)'; g.lineWidth = Math.max(1.6, 1.1 / k); lines(get('rail')); if (k > .16) { g.strokeStyle = LAND; g.lineWidth = Math.max(.8, .55 / k); g.setLineDash([5 / k, 5 / k]); lines(get('rail')); g.setLineDash([]); } }
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.min(12, 5.2 / k); lines(get('subway')); g.strokeStyle = ORANGE; g.globalAlpha = .8; g.lineWidth = Math.min(7, 2.8 / k); lines(get('subway')); g.globalAlpha = 1;
  }
  private roads(g: CanvasRenderingContext2D, { k }: View, lines: (l: Iterable<Box>) => void) {
    const wide = (t: number) => Math.max(WIDE[t], THIN[t] / k), from = k > .55 ? 0 : k > .22 ? 1 : k > .035 ? 2 : 3;
    if (k > .1) for (let t = Math.max(2, from); t < 6; t++) { g.strokeStyle = t === 5 ? 'rgba(110,118,126,.7)' : `rgba(70,78,86,${Math.min(.42, k * 1.1).toFixed(3)})`; g.lineWidth = wide(t) + 1.7 / k; lines(this.tiers[t].values()); }
    for (let t = from; t < 6; t++) { g.lineWidth = wide(t); g.strokeStyle = t === 5 ? '#c3c9ce' : t < 2 ? 'rgba(255,255,255,.8)' : '#fff'; lines(this.tiers[t].values()); }
  }
   
  private join(): Chain[] {
    const G = this.ctx.graph, used = new Uint8Array(G.edges.length), out: Chain[] = [];
    const dir = (e: Edge, at: number) => { const p = e.pts, n = p.length; return e.a === at ? Math.atan2(p[3] - p[1], p[2] - p[0]) : Math.atan2(p[n - 3] - p[n - 1], p[n - 4] - p[n - 2]); };
     
    const onward = (first: Edge, at: number) => {
      const pts: number[] = []; let last = first;
      for (let n = 0; n < 200; n++) {
        const back = dir(last, at); let best: Edge | null = null, off = .5;
        for (const k of G.out[at]) { const o = G.edges[k]; if (used[k] || o.name !== first.name || o.tunnel) continue; const d = Math.abs(Math.PI - Math.abs(((dir(o, at) - back + Math.PI * 3) % (Math.PI * 2)) - Math.PI)); if (d < off) { off = d; best = o; } }
        if (!best) break; used[best.id] = 1; const p = best.pts;
        if (best.a === at) for (let k = 2; k < p.length; k++) pts.push(p[k]); else for (let k = p.length - 4; k >= 0; k -= 2) pts.push(p[k], p[k + 1]);
        at = best.a === at ? best.b : best.a; last = best;
      }
      return pts;
    };
    for (const e of G.edges) {
      if (used[e.id] || !e.name || e.tunnel) continue; used[e.id] = 1; const after = onward(e, e.b), before = onward(e, e.a), pts: number[] = [];
      for (let k = before.length - 2; k >= 0; k -= 2) pts.push(before[k], before[k + 1]); pts.push(...e.pts, ...after);
      const at = [0]; for (let k = 2; k < pts.length; k += 2) at.push(at[at.length - 1] + Math.hypot(pts[k] - pts[k - 2], pts[k + 1] - pts[k - 1]));
      out.push({ name: short(street(e.name)), tier: TIER[e.cls] ?? 2, pts, at, len: at[at.length - 1] });
    }
    return out.filter(c => c.len > 60).sort((a, b) => b.tier - a.tier || b.len - a.len);
  }
}
 
export function mark(g: CanvasRenderingContext2D, x: number, y: number, size: number, look: 'full' | 'hollow' | 'station' | 'hot') {
  const s = Math.round(size), l = Math.round(x) - s / 2, t = Math.round(y) - s / 2; g.fillStyle = PAPER; g.fillRect(l - 1.5, t - 1.5, s + 3, s + 3);
  g.fillStyle = look === 'station' || look === 'hollow' ? INK : ORANGE; g.fillRect(l, t, s, s);
  if (look === 'hollow') { g.fillStyle = PAPER; g.fillRect(l + 2, t + 2, s - 4, s - 4); } if (look === 'station') { g.fillStyle = ORANGE; g.fillRect(l + 2.5, t + 2.5, s - 5, s - 5); }
}
 
export function arrow(g: CanvasRenderingContext2D, x: number, y: number, yaw: number, size: number) {
  g.save(); g.translate(x, y); g.rotate(yaw); g.beginPath(); g.moveTo(0, -size); g.lineTo(size * .74, size * .78); g.lineTo(0, size * .4); g.lineTo(-size * .74, size * .78); g.closePath();
  g.lineJoin = 'round'; g.strokeStyle = PAPER; g.lineWidth = size * .4; g.stroke(); g.fillStyle = INK; g.fill(); g.restore();
}
