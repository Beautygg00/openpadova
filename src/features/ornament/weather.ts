import { rnd } from '../../core/shapes'; import type { Front } from './front'; import type { Stain } from './set';
export type Mark = (s: Stain, u: number, y: number, W: number, H: number, k: number) => void;
export function below(m: Mark, u: number, y: number, w: number, free: number, k: number, r: number) { if (free > .25) m('sill', u, y, w + .34, Math.min(free, 1 + r * 1.4), k * (.65 + r * .6)); }
export function under(m: Mark, u0: number, u1: number, y: number, free: number, k: number) { const L = u1 - u0; if (L < .3 || free < .12) return; const n = Math.max(1, Math.round(L / 9)); for (let i = 0; i < n; i++) m('ledge', u0 + (i + .5) * L / n, y, L / n, free, k); }
export const AGES = [
  { ledge: .55, sill: .55, veil: .25, wash: .35, run: .12 },
  { ledge: 1, sill: .8, veil: .6, wash: 1, run: .3 },
  { ledge: 1.15, sill: 1, veil: 1.15, wash: .25, run: .45 },
  { ledge: .8, sill: 1.15, veil: .4, wash: .7, run: .6 },
];
export function weather(f: Front, k: number, m: Mark) {
  const R = (i: number) => rnd(f.seed, 900 + i), n = f.bays.length, last = f.floors.length - 1, busy = f.busy ?? (() => false), on = (i: number) => f.openings.filter(o => o.floor === i), all = .55 + k * .75, g = AGES[Math.min(3, (R(1) * .8 + k * .3) * 4 | 0)], low = f.shop ? f.y0 : f.G + 1;
  for (let u = -R(2) * 3, i = 0; u < f.L && i < 12; i++) { const W = 3 + R(10 + i) * 5, a = Math.max(.02, u), z = Math.min(f.L - .02, u + W), H = Math.min(f.yc - low, 2 + R(30 + i) * 4.5); if (z - a > 1.2 && R(50 + i) < .35 + g.veil * .5) m('veil', (a + z) / 2, f.yc - .03, z - a, H, all * g.veil * (.6 + R(70 + i) * .5)); u += W * (.8 + R(90 + i) * .5); }
  if (f.L > 4) for (const e of [0, 1]) if (R(3 + e) < g.veil + .2) { const W = Math.min(f.L * .3, 1.1 + R(5 + e) * 1.4), H = (f.yc - low) * (.4 + R(7 + e) * .55); m('veil', e ? f.L - W / 2 - .02 : W / 2 + .02, f.yc - .05, W, H, all * (.35 + g.veil * .6)); }
  let runs = 0;
  for (let i = -1; i <= last; i++) {
    const os = on(i), y1 = i < 0 ? f.y0 : i === last ? f.yc : f.floors[i].y1, y0 = i < 0 ? f.G : f.floors[i].y0, lower = i > 0 ? on(i - 1) : i === 0 && !f.shop ? on(-1) : [], crown = i === last;
    if (i < 0 && f.shop) continue; const head = os.reduce((v, o) => Math.max(v, o.y + o.h), y0 + .4), wet = R(110 + i);
    under(m, .02, f.L - .02, y1 - (crown ? .04 : .02), Math.min(crown ? 1.7 : .55 + wet * .7, Math.max(.16, y1 - head - .02 + (crown ? .6 : .1))), all * g.ledge * (crown ? 1.05 : .45 + wet * .5));
    if (os.length > 1) for (let b = 0; b <= n; b++) {
      const l = os.find(o => o.bay === b - 1), r = os.find(o => o.bay === b), a = l ? l.u + l.w / 2 + .12 : r ? Math.max(.03, r.u - 1.6) : -1, z = r ? r.u - r.w / 2 - .12 : l ? Math.min(f.L - .03, l.u + 1.6) : -1; if (a < 0 || z - a < .4 || busy((a + z) / 2, .3)) continue; const q = R(b * 7 + i * 31 + 200), H = (y1 - y0) * (.55 + q * .45);
      if (q < g.wash * .55) m('wash', (a + z) / 2, y1 - .3, Math.min(z - a, 2.4), H, .5 + g.wash * .45); else if (q > .9) m('pier', (a + z) / 2, y1 - .05, Math.min(z - a, 2.2), H, all * .8);
      if (runs < 2 && R(b * 5 + i * 13 + 400) < g.run * .06) { runs++; m('leak', a + (z - a) * R(b + i * 9 + 500), y1 - .05, 1.1, Math.min(7, y1 - low), all); }
    }
    if (i < 2) for (const o of os) if (!o.door && R(o.bay * 3 + i * 23 + 700) < .1) { const e = R(o.bay + 720) < .5 ? -1 : 1; m('birds', o.u + e * o.w * .22, o.y - .08, .35 + o.w * .4, .7 + R(o.bay + 740) * .9, .75); }
    for (const o of os) { const q = R(o.bay * 5 + i * 17 + 3); if (o.door || q > .35 + g.sill * .5) continue; const under1 = lower.filter(p => Math.abs(p.u - o.u) < p.w).reduce((v, p) => Math.max(v, p.y + p.h + .3), i > 0 ? f.floors[i].y0 : y0); below(m, o.u, o.y - .06, o.w, o.y - under1 - .1, all * g.sill, q); }
  }
  if (f.band !== undefined && f.y0 - f.band > .25) under(m, .02, f.L - .02, f.y0 - .04, f.y0 - f.band - .02, all);
  if (!f.shop) foot(m, 0, f.L, f.G - .05, f.openings.filter(o => o.door).map(o => [o.u - o.w / 2 - .2, o.u + o.w / 2 + .2]), all);
}
export function foot(m: Mark, u0: number, u1: number, y: number, doors: number[][], k: number, H = 1.25) { let a = u0; for (const [p, q] of [...doors.sort((x, z) => x[0] - z[0]), [u1, u1]]) { const L = Math.min(p, u1) - a; if (L > .15) { const n = Math.max(1, Math.round(L / 7)); for (let i = 0; i < n; i++) m('foot', a + (i + .5) * L / n, y, L / n, H, k); } a = Math.max(a, q); } }
