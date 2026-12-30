import { flight, place } from '../../../places/here.ts'; import { json } from '../../core/net';
export type Kind = 'landmark' | 'subway' | 'mural';
export interface Place {
  id: string; n: string; kind: Kind;
    area: string;
    x: number; z: number; r: number;
   
  at?: [x: number, z: number]; look?: number; free?: 1;   top?: number;
  fact: string;
    start?: 1;
}
const DRAWER = `${place.id}ride-places`;

export class Places {
  all: Place[] = [];
  ready: Promise<void>;
  private found = new Set<string>();
  private near: Place | null = null;
  private stays = 0;
  constructor() {
    try { this.found = new Set(JSON.parse(localStorage.getItem(DRAWER) ?? '[]')); } catch {   }
    this.ready = json(new URL('journey/places.json', document.baseURI)).then((l: Place[]) => { for (const p of l) { const s = flight.STANDS[p.id]; if (s) { p.at = [s[0], s[1]]; p.look = s[2]; p.top = s[3]; p.free = 1; } } this.all = l; }).catch(e => console.error('journey: no places', e));
  }
  get count() { return this.all.reduce((n, p) => n + Number(this.found.has(p.id)), 0); }
  has(p: Place) { return this.found.has(p.id); }
   
  starts(): [area: string, places: Place[]][] {
    const by = new Map<string, Place[]>();
    for (const p of this.all) if (p.start) (by.get(p.area) ?? by.set(p.area, []).get(p.area)!).push(p);
    return [...by];
  }
   
  private few: Place[] | null = null;
  best(): Place[] { return this.all.length ? this.few ??= flight.STARTS.map(id => this.all.find(p => p.id === id)).filter((p): p is Place => !!p) : []; }
   
  look(dt: number, x: number, z: number): Place | null {
    let best: Place | null = null, d = Infinity;
    for (const p of this.all) { if (this.found.has(p.id)) continue; const q = Math.hypot(p.x - x, p.z - z) / p.r; if (q < 1 && q < d) { d = q; best = p; } }
    if (best !== this.near) { this.near = best; this.stays = 0; }
    if (!best || (this.stays += dt) < .5) return null;
    this.found.add(best.id); this.near = null;
    try { localStorage.setItem(DRAWER, JSON.stringify([...this.found])); } catch {   }
    return best;
  }
}
