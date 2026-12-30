import { chunks } from './chunks'; import type { Mesh, TileData } from '../../core/tile'; import { rnd, type Building } from '../../core/shapes'; import { begin, colour, finish, plain, setSeed, solid, style, verts } from './pen'; import { flat, hex, setDatum, shape, start, type Shape } from './kit'; import { palace } from './palace'; import { tower } from './tower'; import { canopy, civic, shop, works } from './plain'; import { about, clear, taken } from '../ornament/set'; import { ground } from './ground'; import { lots } from './lots'; import { fact } from './facts'; import { market } from './market'; import { hand } from './houses'; import * as see from './witness'; import { back, mark } from './pen'; import { count, STRIDE } from '../ornament/set'; import { street, shopTop } from './kit';
const size = (p: Float32Array) => { let a = 0; for (let k = 0, n = p.length; k < n; k += 2) a += p[k] * p[(k + 3) % n] - p[(k + 2) % n] * p[k + 1]; return Math.abs(a) / 2; };
 
function kin(list: Building[]) {
  const mid = list.map(b => { const p = b.rings[0].pts; let x = 0, z = 0; for (let k = 0; k < p.length; k += 2) { x += p[k]; z += p[k + 1]; } return [x * 2 / p.length, z * 2 / p.length]; }), up = list.map((_, i) => i), root = (i: number): number => up[i] === i ? i : up[i] = root(up[i]), parts = list.map((b, i) => b.part ? i : -1).filter(i => i >= 0);
  for (const i of parts) for (const j of parts) if (j < i && list[i].year === list[j].year && list[i].name === list[j].name && Math.hypot(mid[i][0] - mid[j][0], mid[i][1] - mid[j][1]) < (list[i].name ? 200 : 45)) up[root(i)] = root(j); return new Map(list.map((b, i) => [b, list[root(i)].id]));
}
export interface Built {   walls: Mesh; parts: Mesh[];   plain?: Mesh[]; high: number;   dress: Float32Array | null }
export function build(tile: TileData, lod: 0 | 1): Built | null {
  const b = make(tile, lod); if (b && !lod) { const far = make(tile, 1); if (far) b.plain = far.parts; } return b;
}
 
function kept(torn: [number, number][]) { const all = taken(); if (!all || !torn.length) return all; return Float32Array.from([...all.subarray(0, torn[0][0] * STRIDE), ...torn.flatMap(([, to], i) => [...all.subarray(to * STRIDE, (torn[i + 1]?.[0] ?? all.length / STRIDE) * STRIDE)])]); }
 
function family(b: Building, s: Shape, k: number) {
  const make = b.part ? undefined : fact(b)?.make, by = make ? 'market' : ['', '', '', '', b.h > 55 ? 'tower' : 'palace', 'tower', 'shop', 'works', 'civic'][b.kind] ?? 'canopy'; see.note({ by }); if (make === 'market') market(b, s, k); else if (make === 'banded') market(b, s, k, 'banded'); else if (by === 'palace') palace(b, s, k); else if (by === 'tower') tower(b, s, k); else if (by === 'shop') shop(b, s, k); else if (by === 'works') works(b, s, k); else if (by === 'civic') civic(b, s, k); else canopy(b, s, k);
}
function make(tile: TileData, lod: 0 | 1): Built | null {
  start(tile, lod); begin(); clear(); let high = 0; const torn: [number, number][] = []; const list: Building[] = [], tops: number[] = [];
  for (const b of lots(tile)) { if (b.kind === 9) { if (b.h <= 16 || b.min > 1 || size(b.rings[0].pts) < 12) continue; b.kind = 4; b.part = true; }   tops.push(b.top); if (b.kind >= 4 && b.kind !== 11 && b.rings[0].pts.length > 5) list.push(b); } if (!tops.length) return null;
  tops.sort((a, b) => a - b); const sky = tops[Math.floor(tops.length * .62)], key = kin(list);
  for (const b of list) {
    if (!b.part && b.kind !== 10 && b.rings.every(r => r.face.every(f => f === 0))) { for (const r of b.rings) r.face.fill(1); b.trade = 0; }       
    const s = shape(b); if (!s.runs.length || s.area < 3) continue; const k = key.get(b)!, mid = (b.lo + b.hi) / 2; setDatum(b.min > 1 ? b.base : mid); high = Math.max(high, b.h); setSeed(rnd(k, 0), Math.min(sky, mid + 130)); about(rnd(k, 0), Math.min(sky, mid + 130));
    if (lod && s.area < 24 && b.h < 6) { plain(); colour(hex(0x9b8f7a)); style('brickold'); for (const r of s.runs) solid(r, 0, r.L, b.base, b.top, mid); flat(b, s, b.top, b.top, hex(0x9b8f7a)); continue; }
    see.house(b.id); const usual = (q = s) => { try { family(b, q, k); } catch (e) {   console.error(`blocks: house ${b.id} could not be drawn`, e); see.note({ error: String(e) }); } }, own = hand((b as { whole?: number }).whole ?? b.id); if (!own) usual(); else {
      const at = mark(), from = count(); try { see.note({ by: 'hand' }); own({ b, s, key: k, G: street(s, b), shop: b.trade ? Math.max(...s.runs.filter(r => r.face === 1).map(r => shopTop(r, b))) : street(s, b), usual: but => usual(but ? { ...s, runs: s.runs.filter(r => !but(r)) } : s) }); }
      catch (e) { console.warn(`blocks: the builder of house ${b.id} failed, drawn as usual`, e); back(at); torn.push([from, count()]); see.house(b.id); usual(); see.note({ error: String(e) }); } } see.over();
  }
  ground(tile, new Map([...key].map(([b, k]) => [b.id, k])), sky);
  if (!verts()) return null; const walls = finish(); return { walls, parts: chunks(walls), high, dress: kept(torn) };
}
