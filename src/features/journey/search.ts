import type { Ctx } from '../../core/types';
import type { Carto } from './carto';
import { district, stands, street } from './carto';
import type { Pick } from './map';
import type { Places } from './places';
 
const LONG: Record<string, string> = { v: 'via', pza: 'piazza', pzza: 'piazza', ple: 'piazzale', cso: 'corso', vle: 'viale', vic: 'vicolo', riv: 'riviera', lgo: 'largo', s: 'san', sta: 'santa', sto: 'santo' };
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f.]/g, '').toLowerCase().split(/[^a-z0-9&]+/).filter(Boolean).map(w => LONG[w] ?? w).join(' ');
interface Entry { key: string; pick: Pick; weight: number }

export class Search {
  private list: Entry[] | null = null; private roads = new Map<string, Set<number>>();
  constructor(private ctx: Ctx, private carto: Carto, private places: Places) {}
   
  private build() {
    const l: Entry[] = [], G = this.ctx.graph, best = new Map<string, { e: number; len: number; all: number }>();
    for (const p of this.places.all) l.push({ key: plain(p.n), weight: 3, pick: { kind: 'place', x: p.x, z: p.z, title: p.n, line: p.kind === 'subway' ? 'Fermata' : p.area, place: p } });
    for (const h of this.carto.hoods) l.push({ key: plain(h.name), weight: 1, pick: { kind: 'district', x: h.x, z: h.z, title: h.name, line: 'Quartiere' } });
    for (const e of G.edges) {
      if (!e.name || e.tunnel || !e.ride) continue; { const m = G.along(e, e.len / 2); if (!stands(this.ctx, m.x, m.z)) continue; } const o = best.get(e.name); if (!o) best.set(e.name, { e: e.id, len: e.len, all: e.len }); else { o.all += e.len; if (e.len > o.len) { o.len = e.len; o.e = e.id; } }
      const key = plain(street(e.name)), nodes = this.roads.get(key) ?? new Set<number>(); nodes.add(e.a).add(e.b); this.roads.set(key, nodes);
    }
     
    for (const [name, { e, all }] of best) { const edge = G.edges[e], p = G.along(edge, edge.len / 2), far = Math.hypot(p.x - 60, p.z + 60) / 2500; l.push({ key: plain(street(name)), weight: 2 - far + Math.min(1, all / 3000), pick: { kind: 'street', x: p.x, z: p.z, title: street(name), line: district(this.ctx, p.x, p.z) } }); }
    this.list = l.filter(e => stands(this.ctx, e.pick.x, e.pick.z));       
  }
  find(text: string): Pick[] {
    if (!this.list) this.build(); const q = plain(text); if (!q) return [];
    const corner = this.corner(text), hits = this.list!.map(e => ({ e, s: this.score(e.key, q) + e.weight })).filter(h => h.s > 9).sort((a, b) => b.s - a.s).slice(0, corner ? 7 : 8).map(h => h.e.pick);
    return corner ? [corner, ...hits] : hits;
  }
  private score(key: string, q: string) {
    if (key === q) return 40; if (key.startsWith(q)) return 30; if (key.includes(` ${q}`)) return 24;
    const words = key.split(' '); if (q.split(' ').every(w => words.some(k => k.startsWith(w)))) return 18;
    return q.length > 3 && Math.min(...words.map(w => slips(w.slice(0, q.length + 1), q)), slips(key.slice(0, q.length + 1), q)) <= (q.length > 6 ? 2 : 1) ? 10 : 0;
  }
   
  private corner(text: string): Pick | null {
    const two = text.split(/\s+(?:angolo|ang\.?|con|&|x)\s+|\s*[&,/]\s*/i).map(plain); if (two.length !== 2 || two.some(t => t.length < 3)) return null;
    const of = (t: string) => [...this.roads].filter(([k]) => k.startsWith(t)), G = this.ctx.graph;
    for (const [a, one] of of(two[0])) for (const [b, other] of of(two[1])) for (const n of one) if (a !== b && other.has(n) && stands(this.ctx, G.nx[n], G.nz[n])) {
      const name = (k: string) => street(G.edges[G.out[n].find(e => plain(street(G.edges[e].name)) === k)!].name);
      return { kind: 'corner', x: G.nx[n], z: G.nz[n], title: `${name(a)} angolo ${name(b)}`, line: district(this.ctx, G.nx[n], G.nz[n]) };
    }
    return null;
  }
}
 
function slips(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + Number(a[i - 1] !== b[j - 1]))); row = next; }
  return Math.min(row[b.length], ...(a.length > b.length ? [slips(a.slice(0, b.length), b)] : []));
}
