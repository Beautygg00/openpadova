import type { Building } from '../../core/shapes'; import { HOME, MATS, NEW, OLD, looks, type Fact, type Look, type Way } from './words'; export type { Fact, Look } from './words';
const files = import.meta.glob('./facts/*.json', { eager: true, import: 'default' }) as Record<string, Record<string, Fact>>;
export const FACTS: Record<string, Fact> = {}; for (const f of Object.keys(files).sort()) for (const [id, v] of Object.entries(files[f])) if (/^\d+$/.test(id)) FACTS[id] = { ...FACTS[id], loose: undefined, ...v };
type Known = Building & { whole?: number }; const LOT = 1000003;
  export const lotOf = (b: Known) => b.whole === undefined ? 0 : Math.round((b.id - b.whole) / LOT);
const joined = new Map<number, Fact>();
export function fact(b: Known): Fact | undefined { const f = FACTS[b.whole ?? b.id]; if (!f?.fronts || b.whole === undefined) return f; let j = joined.get(b.id); if (!j) joined.set(b.id, j = { ...f, ...f.fronts[lotOf(b)], fronts: undefined }); return j; }
export const told = (b: Known): string | undefined => { const f = fact(b)?.family; return Array.isArray(f) ? f[lotOf(b) % f.length] : f; };
export const matOf = (m: Look['mat']): number | undefined => typeof m === 'string' ? Math.max(0, (MATS as readonly string[]).indexOf(m)) : m;
export function lookOf(b: Known, nx?: number, nz = 0): Look { const f = fact(b); if (!f) return {}; const { family, sides, ...rest } = f, base: Look = { ...rest, family: told(b) }; if (nx === undefined || !sides) return base; for (const [w, l] of Object.entries(sides) as [Way, Look][]) if (looks(w, nx, nz)) return { ...base, ...l }; return base; }
  export const single = (f?: Fact) => !!f && !f.loose && !f.fronts && !Array.isArray(f.family) && [f.bays, f.crown, f.corner, f.heights, f.storeys, f.window, f.ground, f.sides].some(v => v !== undefined);
const has = (l: readonly string[], n?: string) => !!n && l.includes(n);
export function correct<B extends Building>(b: B): B {
  const f = fact(b); if (!f) return b; const m = matOf(f.mat), n = told(b), g = f.ground; if (m !== undefined) b.mat = m; if (f.year !== undefined) b.year = f.year; if (f.colour) b.colour = f.colour; if (g) b.trade = g === 'shop' ? Math.max(1, b.trade) : 0;
  if (f.kind !== undefined) b.kind = f.kind; else if (has(OLD, n) && !(b.kind < 2 && has(HOME, n))) b.kind = 4; else if (has(NEW, n)) b.kind = 5; else if (m !== undefined && (b.kind === 4 || b.kind === 5 || b.kind < 2 && m > 6)) {   if (m > 9 && m < 13) b.kind = 4; else if (m === 7 || m === 14 || (m === 8 || m === 13) && (b.year >= 1950 || b.kind === 5)) b.kind = 5; else if (b.kind < 2) b.kind = 4; }
  if (f.kind === undefined && b.kind === 5 && !has(NEW, n) && b.mat !== 7 && b.mat !== 14 && (f.crown && has(['balustrade', 'attic', 'stepped', 'dome', 'turret'], f.crown) || f.window && has(['pair', 'arch', 'segment', 'three'], f.window))) b.kind = 4;   return b;
}
