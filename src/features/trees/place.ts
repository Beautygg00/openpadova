import { PLAZA, SERVICE, WOOD, WALK, lift, type TileData } from '../../core/tile'; import { rnd, buildings } from '../../core/shapes'; import { KINDS, MODELS } from './models';
export const F = 12;
export const WOODY = 12.56637;
export const E = 8; export const PIT = 0, GRILLE = 1, STAKES = 2, GUARD = 3, SLABS = 4, NEST = 5, BAG = 6;
const kind = (n: string) => KINDS.indexOf(n);
export const BARE = KINDS.map(k => k === 'beech' ? [.1, .95] : k === 'scots_pine' ? [0, .2] : [0, .1]);
const GROW: Record<string, [number, number, number]> = { cherry: [3.2, .30, 8.5], rowan: [3.4, .42, 9], birch: [4, .80, 17], holly: [2, .6, 9], yew: [2.5, .25, 10], hawthorn: [2.4, .3, 6], laurel: [2.2, .1, 4], rhododendron: [2, .1, 4], poplar: [6, .75, 26] };
const HUE = .35, LIGHT = .15;
const OLD = [['lime', 'sycamore', 'london_plane', 'horse_chestnut'], ['holly', 'yew', 'lime', 'sycamore', 'beech'], ['cherry', 'rowan', 'birch', 'hawthorn'], ['ash', 'birch'], ['beech'], ['oak'], ['sycamore', 'ash', 'oak'], ['beech', 'yew', 'poplar'], ['scots_pine'], ['willow', 'rowan'], ['rowan'], ['scots_pine', 'lime'], ['lime']].map(l => l.map(kind));
const KIN = KINDS.map((_, k) => MODELS.flatMap((m, i) => m.kind === k ? [i] : []));
const SELDOM: Record<string, number> = { sycamore_ivy: .25, ash_ivy: .3, yew_irish: .3, willow_weep: .55, poplar_lombardy: .5 };
const fit = (k: number, h: number, r: number, street: boolean, dice: (q: number) => number) => { let best = KIN[k][0], least = 1e9; for (const m of KIN[k]) { const M = MODELS[m], s = SELDOM[M.name]; if (s && dice(40 + m) > s) continue; if (street && M.name.endsWith('_ivy')) continue; const e = Math.log(h / M.h), d = Math.abs(e) + .55 * Math.abs(Math.log(r / M.r) - e * .6) + .3 * dice(20 + m); if (d < least) { least = d; best = m; } } return best; };
export interface Placed { n: number; at: Float32Array;   fixed: number; lo: number; hi: number; extra: Float32Array }
function walls(t: TileData) { const l: { p: Float32Array; x0: number; z0: number; x1: number; z1: number }[] = []; for (const b of buildings(t)) { const p = b.rings[0].pts; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < p.length; k += 2) { x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); z0 = Math.min(z0, p[k + 1]); z1 = Math.max(z1, p[k + 1]); } l.push({ p, x0, z0, x1, z1 }); } return l; }
function inside(l: ReturnType<typeof walls>, x: number, z: number) { for (const b of l) { if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue; let s = false; const p = b.p, n = p.length; for (let k = 0, q = n - 2; k < n; q = k, k += 2) if (p[k + 1] > z !== p[q + 1] > z && x < (p[q] - p[k]) * (z - p[k + 1]) / (p[q + 1] - p[k + 1]) + p[k]) s = !s; if (s) return true; } return false; }
export function place(t: TileData, lod: 0 | 1): Placed | null {
  const a = t.a as any; if (!a.t_kind && !a.t_sp) return null; const n = a.t_pos.length / 2, rows: number[][] = [], extra: number[] = [], homes = walls(t); let lo = 1e9, hi = -1e9, fixed = 0;
  for (let k = 0; k < n; k++) {
    const x = t.x0 + a.t_pos[k * 2] / 50, z = t.z0 + a.t_pos[k * 2 + 1] / 50, id = Math.imul(Math.round(x * 50) & 0xffff, 40503) ^ Math.imul(Math.round(z * 50) & 0xffff, 30011), r = (q: number) => rnd(id, q), old = OLD[a.t_kind?.[k] ?? 0] ?? OLD[0], sp = a.t_sp ? a.t_sp[k] : 255, K = sp < KINDS.length ? sp : old[r(0) * old.length | 0], name = KINDS[K], d = a.t_size[k], cls = t.surface(x, z), y = t.height(x, z) + lift(cls), street = cls === WALK || cls === PLAZA || cls === SERVICE;
    if (cls !== WALK && inside(homes, x - t.x0, z - t.z0)) continue;
    const g = GROW[name] ?? [4.6, .62, 24], H = a.t_high?.[k] ? a.t_high[k] / 10 : Math.min(g[2], g[0] + g[1] * d) * (.86 + .28 * r(3)), R = a.t_wide?.[k] ? a.t_wide[k] / 10 : 0, m = fit(K, H, R || MODELS[KIN[K][0]].r / MODELS[KIN[K][0]].h * H * 1.1, street, r), M = MODELS[m], sy = Math.min(H / M.h, 1.9), sxz = R ? Math.min(Math.max(R / M.r, sy * .78), sy * 1.4) : sy * (.92 + .18 * r(4)), wood = cls === WOOD;
    const yaw = r(5) * 6.2832 + (wood ? WOODY : 0), lean = (r(6) - .5) * (wood ? .10 : .05), bare = BARE[K][0] + (BARE[K][1] - BARE[K][0]) * r(9), rank = wood ? .05 + .95 * r(10) : 0;
    if (!wood) fixed++; if (y < lo) lo = y; if (y + H > hi) hi = y + H; rows.push([x, y, z, yaw, sy, sxz, m, lean, (r(7) + r(8) - 1) * 2 * HUE, 1 + (r(11) - .5) * 2 * LIGHT, bare, rank]);
    if (lod) continue;
    const put = (sort: number, size: number, o = [0, 0, 0], q = 12) => { const c = Math.cos(yaw), s = Math.sin(yaw), u = o[0] * sxz + lean * o[1] * sy, w = o[2] * sxz; extra.push(x + u * c + w * s, y + o[1] * sy, z + w * c - u * s, sort === NEST || sort === BAG ? r(q) * 6.28 : 0, size, sort, r(q + 1), H); }, trunk = M.d * sxz;
    if (street && H > 2) { const young = H < 6.5 || trunk < .17, q = r(13); if (young) { put(PIT, .55); put(q < .7 ? STAKES : GUARD, 1); } else if (q < .30 && trunk < .5) { put(GRILLE, .6); if (r(14) < .3) put(GUARD, 1); } else if (q < .72 || trunk < .4) put(PIT, Math.max(.5, trunk * .9 + .22)); else put(SLABS, Math.max(.8, trunk * 1.2 + .5)); }
    if (H > 13 && !['scots_pine', 'yew', 'holly'].includes(name)) { const many = r(16) < .03 ? 3 : r(16) < .08 ? 1 : 0; for (let q = 0; q < Math.min(many, M.nest.length); q++) put(NEST, .28 + .10 * r(17 + q), M.nest[q], 20 + q); }
    if (r(18) < (street ? .06 : .02) && M.bag.length) put(BAG, 1, M.bag[r(19) * M.bag.length | 0], 30);
  }
  rows.sort((p, q) => p[11] - q[11]); const out = new Float32Array(rows.length * F); rows.forEach((v, k) => out.set(v, k * F)); return !rows.length ? null : { n: rows.length, at: out, fixed, lo, hi, extra: new Float32Array(extra) };
}
