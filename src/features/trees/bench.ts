import type { Ctx } from '../../core/types'; import { MODELS } from './models'; import { E, F, GRILLE, GUARD, NEST, PIT, SLABS, STAKES, BAG, type Placed } from './place';
const ROW = 24, WIDE = 8;
export function bench(ctx: Ctx): Placed {
  const q = ctx.params, STEP = Number(q.get('step') ?? 15), want = q.get('pick')?.split(','), show = MODELS.map((_, m) => m).filter(m => !want || want.some(w => MODELS[m].name.startsWith(w))), x0 = ctx.ride.x - STEP * (Math.min(WIDE, show.length) - 1) / 2, z0 = ctx.ride.z - Number(q.get('off') ?? 16), at = new Float32Array(show.length * F), extra: number[] = [], sorts = [PIT, GRILLE, SLABS, PIT, GRILLE, PIT, PIT, SLABS]; let lo = 1e9, hi = -1e9;
  show.forEach((m, k) => { const M = MODELS[m], x = x0 + k % WIDE * STEP, z = z0 - Math.floor(k / WIDE) * ROW, y = ctx.world.height(x, z) + .14; at.set([x, y, z, k * 1.7, 1, 1, m, 0, 0, 1, .3, 0], k * F); lo = Math.min(lo, y); hi = Math.max(hi, y + M.h); const s = sorts[m % 8], put = (sort: number, size: number, o = [0, 0, 0]) => { const c = Math.cos(k * 1.7), d = Math.sin(k * 1.7); extra.push(x + o[0] * c + o[2] * d, y + o[1], z + o[2] * c - o[0] * d, 0, size, sort, k * .37 % 1, M.h); };
    put(s, s === SLABS ? M.d * 1.2 + .7 : .62); if (M.d < .18) put(m & 1 ? STAKES : GUARD, 1); if (M.nest[0] && M.h > 13) put(NEST, .34, M.nest[0]); if (M.bag[0] && m % 5 === 0) put(BAG, 1, M.bag[0]); });
  if (extra.length % E) throw Error('bench'); return { n: show.length, at, fixed: show.length, lo, hi, extra: new Float32Array(extra) };
}
