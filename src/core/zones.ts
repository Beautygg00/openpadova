import { place } from '../../places/here.ts'; import type { Arr, Packed } from './unpack.ts';
export interface Zone { name: string;   base: string;   number: number; tiles: number[][]; own: Set<string>;   more: Set<string>; files: Set<string> }
type Load = (url: string) => Promise<Packed>; type A = Record<string, any>;
const NAMES = Object.keys((place as any).zones ?? {}), T = 256, FILE = /^(.*\/)(?:world\/(?:tiles\/(-?\d+_-?\d+)\.bin|graph\.bin)|shops\/shops\.bin|bridges\/bridges\.bin|wear\/wear\.bin|light\/lamps\.bin|journey\/map\.bin)$/;
const roots = new Map<string, Promise<Zone[]>>(); let last: Zone[] = [];
 
export function zones(root: string): Promise<Zone[]> {
  let p = roots.get(root); if (!p) roots.set(root, p = Promise.all(NAMES.map(async name => { const base = `${root}world-${name}/`; try { const r = await fetch(base + 'index.json'); if (!r.ok) return null; const m = await r.json(); return { name, base, number: m.number, tiles: m.tiles, own: new Set<string>(m.tiles.map((t: number[]) => t.join('_'))), more: new Set<string>(m.more.map((t: number[]) => t.join('_'))), files: new Set<string>(m.files) } as Zone; } catch { return null; } })).then(l => last = l.filter(z => z) as Zone[])); return p;
}
  export const known = () => last;
 
export const shared = (url: string): ((load: Load) => Promise<Packed>) | null => {
  const m = NAMES.length ? FILE.exec(url) : null; if (!m) return null; const [, root, tile] = m, file = url.slice(root.length);
  return async load => {
    const Z = await zones(root); if (tile) { const home = Z.find(z => z.own.has(tile)); if (home) return load(`${home.base}tiles/${tile}.bin`); const more = Z.filter(z => z.more.has(tile)); let p = await load(url); for (const z of more) p = houses(p, await load(`${z.base}more/${tile}.bin`)); return p; }
    const p = await load(url); if (file === 'journey/map.bin') { p.meta.built = [...p.meta.built ?? [], ...Z.flatMap(z => z.tiles)]; return p; }
    const add = file === 'world/graph.bin' ? streets : file === 'shops/shops.bin' ? fronts : file === 'bridges/bridges.bin' ? decks : file === 'wear/wear.bin' ? wear : lamps, name = file === 'world/graph.bin' ? 'graph.bin' : file;
    for (const z of Z) if (name === 'graph.bin' || z.files.has(name)) try { add(p, await load(z.base + name), z); } catch (e) { console.error(`zone ${z.name}: ${name}`, e); } return p;
  };
};
const join = (a: Arr | undefined, b: Arr, wide?: any): any => { const K = wide ?? (a ?? b).constructor, o = new K((a?.length ?? 0) + b.length); if (a) o.set(a); o.set(b, a?.length ?? 0); return o; };
 
const picked = (v: Arr, n: Arr, w: number, keep: (k: number) => boolean): any => { const parts: Arr[] = []; let o = 0, all = 0; for (let k = 0; k < n.length; k++) { const l = n[k] * w; if (keep(k)) { parts.push(v.subarray(o, o + l)); all += l; } o += l; } const r = new (v.constructor as any)(all); o = 0; for (const p of parts) { r.set(p, o); o += p.length; } return r; };
 
function houses(p: Packed, q: Packed): Packed {
  const a: A = p.a, b: A = q.a, k = a.b_h?.length ?? 0; if (b.h_at) { const N = 67, h = a.h.slice(), g = new Int32Array(N * N); for (let r = 0, s = 0; r < N; r++) { s += h[r * N]; g[r * N] = s; for (let c = 1; c < N; c++) g[r * N + c] = g[r * N + c - 1] + h[r * N + c]; } b.h_at.forEach((k: number, i: number) => { g[k] = b.h_to[i]; });
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) h[r * N + c] = g[r * N + c] - (c ? g[r * N + c - 1] : r ? g[(r - 1) * N] : 0); a.h = h; }
  for (const n in b) if (n.startsWith('b_')) a[n] = join(a[n], b[n]); for (const n of ['b_names', 'b_colours', 'b_roofs']) { const to = p.meta[n] ??= {}; for (const [i, v] of Object.entries(q.meta[n] ?? {})) to[+i + k] = v; }
  for (const s of ['t', 'p', 'c']) { const out: Arr | undefined = b[s + '_out'], n = a[s + '_pos'] ? a[s + '_pos'].length / 2 : 0; if (!out?.length || !n) continue; const off = new Set<number>(out as any); if (s === 'c' && p.meta.lot) p.meta.lot -= [...off].filter(k => k >= n - p.meta.lot).length; for (const c in a) if (c.startsWith(s + '_')) { const w = a[c].length / n; a[c] = (a[c] as Uint8Array).filter((_, k) => !off.has(Math.floor(k / w))); } } return p;
}
 
function streets(p: Packed, q: Packed, z: Zone) {
  const a: A = p.a, b: A = q.a; if (p.meta.counts.join() !== q.meta.counts.join()) return console.error(`zone ${z.name} belongs to another street graph: CITY=${z.name} tools/world.sh`);
  (b.n_id as Uint32Array).forEach((n, k) => { a.n_ctl[n] = b.n_ctl[k]; }); const id = b.e_id as Uint32Array, at = new Map<number, number>(); let o = 0; id.forEach((e, k) => { for (const c of ['e_cls', 'e_flag', 'e_give', 'e_park', 'e_lanes', 'e_wl', 'e_wr', 'e_sw', 'e_sa', 'e_sb']) if (a[c]) a[c][e] = b[c][k]; a.e_y[e * 2] = b.e_y[k * 2]; a.e_y[e * 2 + 1] = b.e_y[k * 2 + 1]; at.set(e, o); o += b.e_n[k] * 2; });
  const n = a.e_n.slice(); id.forEach((e, k) => { n[e] = b.e_n[k]; }); let all = 0; for (const v of n) all += v * 2; const P = new a.e_pts.constructor(all); let from = 0, to = 0; for (let e = 0; e < n.length; e++) { const l = a.e_n[e] * 2, m = n[e] * 2, h = at.get(e); P.set(h === undefined ? a.e_pts.subarray(from, from + l) : b.e_pts.subarray(h, h + m), to); from += l; to += m; } a.e_n = n; a.e_pts = P;
}
 
function decks(p: Packed, q: Packed) {
  const a: A = p.a, b: A = q.a, own = new Set<number>(b.own), ids = a.e_id as Uint32Array, keep = (k: number) => !own.has(ids[k]), row = new Int32Array(ids.length).fill(-1); let n = 0; for (let k = 0; k < row.length; k++) if (keep(k)) row[k] = n++;
  for (const c of ['y', 'gl', 'gr']) a[c] = join(picked(a[c], a.e_n, 1, keep), b[c]); const some = (c: string, w: number, ok: (k: number) => boolean) => a[c] = join(a[c].filter((_: number, k: number) => ok(Math.floor(k / w))), b[c]), was = a.c_e as Uint16Array, col = (k: number) => row[was[k]] >= 0;
  const e = Uint16Array.from([...was].filter((_, k) => col(k)).map(v => row[v]).concat([...b.c_e as Uint16Array].map(v => v + n))); for (const c of ['c_s', 'c_o', 'c_g', 'c_r', 'c_n']) some(c, 1, col); a.c_e = e; some('slab', 2, keep); for (const c of ['e_id', 'e_n', 'layer', 'mark']) some(c, 1, keep);
}
 
function fronts(p: Packed, q: Packed, z: Zone) {
  const a: A = p.a, b: A = q.a, N = p.meta.names.length, L = (p.meta.looks ??= []).length, n = a.x.length, kind = (q.meta.trades as string[]).map(t => { const T = p.meta.trades as string[]; let k = T.indexOf(t); if (k < 0) k = T.push(t) - 1; return k; }), run: number[] = [];
  for (let r = 0; r < a.run.length; r += 4) if (!z.own.has(`${a.run[r]}_${a.run[r + 1]}`)) run.push(...a.run.subarray(r, r + 4)); for (let r = 0; r < b.run.length; r += 4) run.push(b.run[r], b.run[r + 1], b.run[r + 2] + n, b.run[r + 3]);
  for (const c in b) if (c !== 'run') a[c] = join(a[c], c === 'kind' ? b[c].map((v: number) => kind[v]) : c === 'name' ? Uint32Array.from(b[c], (v: number) => v && v + N) : c === 'look' ? Uint32Array.from(b[c], (v: number) => v && v + L) : b[c], c === 'name' || c === 'look' ? Uint32Array : undefined);
  a.run = Int32Array.from(run); p.meta.names.push(...q.meta.names); p.meta.looks.push(...q.meta.looks ?? []);
}
 
function wear(p: Packed, q: Packed, z: Zone) { const [w, , step, x0, z0] = p.meta.grid, n = T / step; for (const [i, j] of z.tiles) { const c = (i * T - x0) / step, r = (j * T - z0) / step; for (const k of ['stain', 'litter', 'road', 'kerb']) for (let y = r; y < r + n; y++) p.a[k].set(q.a[k].subarray(y * w + c, y * w + c + n), y * w + c); } }
 
function lamps(p: Packed, q: Packed) {
  const M = p.meta, own = new Set<string>(), run = q.a.run as Int32Array; for (let k = 0; k < run.length; k += 2) own.add(run[k] + '_' + run[k + 1]); const un = (v: number) => v >>> 1 ^ -(v & 1), zig = (d: number) => { const s = d << 16 >> 16; return (s << 1 ^ s >> 15) & 65535; }, X: number[] = [], Z: number[] = [], L: number[] = [];
  { const { x, z, look } = p.a, n = look.length; let u = 0, v = 0; for (let k = 0; k < n; k++) { u = u + un(x[k] | x[k + n] << 8) & 65535; v = v + un(z[k] | z[k + n] << 8) & 65535; if (own.has(Math.floor((u / M.step - M.from) / T) + '_' + Math.floor((v / M.step - M.from) / T))) continue; X.push(u); Z.push(v); L.push(look[k]); } }
  const at = q.a.at as Float32Array; for (let k = 0; k < at.length; k += 2) { X.push(Math.round((at[k] + M.from) * M.step)); Z.push(Math.round((at[k + 1] + M.from) * M.step)); L.push(q.a.look[k / 2]); }
  const n = L.length, x = new Uint8Array(n * 2), z = new Uint8Array(n * 2); let u = 0, v = 0; for (let k = 0; k < n; k++) { const a = zig(X[k] - u), b = zig(Z[k] - v); u = X[k]; v = Z[k]; x[k] = a & 255; x[k + n] = a >> 8; z[k] = b & 255; z[k + n] = b >> 8; } p.a.x = x; p.a.z = z; p.a.look = Uint8Array.from(L);
}
