import { rnd } from '../../core/shapes'; import { LOOK } from '../../core/yards'; import { BAR, KIND, shade, type C3, type High, type Pen } from './pen';
export const STONES: C3[] = [[.37, .295, .195], [.3, .135, .088], [.2, .195, .185], [.12, .1, .082]];
export const GREENS: C3[] = [[.062, .098, .03], [.045, .075, .028], [.07, .115, .035], [.05, .085, .035]];
const BEECH: C3[] = [[.19, .105, .055], [.15, .085, .045]], LEYLAND: C3[] = [[.055, .085, .035], [.07, .1, .035]];
const BLACK: C3 = [.012, .012, .013], IRONS: C3[] = [BLACK, BLACK, [.012, .032, .02], [.03, .028, .026]], GALV: C3 = [.3, .31, .32], GREENPAINT: C3 = [.015, .07, .035];
export const TIMBER: C3[] = [[.09, .055, .033], [.19, .085, .045], [.17, .155, .135], [.2, .18, .155], [.25, .185, .12], [.07, .085, .05]];
export const BRICKS: C3[] = [[.25, .115, .08], [.3, .15, .105], [.2, .125, .095], [.33, .23, .15]];
const DASH: C3[] = [[.42, .39, .34], [.5, .48, .44], [.33, .32, .3], [.46, .4, .3], [.27, .25, .23]];
const PLY: C3[] = [[.03, .09, .22], [.03, .14, .09], [.42, .42, .4], [.3, .2, .11], [.06, .062, .068]];
const CAST: C3 = [.33, .32, .29];
export interface Piece { x0: number; z0: number; x1: number; z1: number; look: number; high: number; stone: number; id: number; e0: number; e1: number; street: boolean }
type Span = [number, number, number, number, number, number, number];
function spans(p: Piece, high: High, longest: number): Span[] {
  const out: Span[] = [], L = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), at = (o: number) => [p.x0 + (p.x1 - p.x0) * o / L, p.z0 + (p.z1 - p.z0) * o / L];
  const go = (a: number, ha: number, b: number, hb: number) => {
    const m = (a + b) / 2, [x, z] = at(m), hm = high(x, z); if (b - a > longest || b - a > 2.4 && Math.abs(hm - (ha + hb) / 2) > .04) { go(a, ha, m, hm); go(m, hm, b, hb); return; }
    const [u, v] = at(a), [s, t] = at(b); out.push([u, v, s, t, ha, hb, a]);
  };
  go(0, high(p.x0, p.z0), L, high(p.x1, p.z1)); return out;
}
export function pier(s: Pen, x: number, z: number, ux: number, uz: number, y: number, w: number, h: number, kind: number, col: C3, cap: C3, up = .1) {
  s.use(kind, col).box(x, z, ux, uz, w, w, y - .25, y + h, 3, x + z); const e = w / 2 + .04; s.use(KIND.COPE, cap).cope(x - ux * e, z - uz * e, x + ux * e, z + uz * e, w + .08, y + h, y + h, .09, up, x);
}
export function drawLine(s: Pen, h: Pen, p: Piece, near: boolean, high: High) {
  const L = Math.hypot(p.x1 - p.x0, p.z1 - p.z0); if (L < .15) return;
  const ux = (p.x1 - p.x0) / L, uz = (p.z1 - p.z0) / L, r = (k: number) => rnd(p.id, k), H = p.high, stone = shade(STONES[p.stone], .82 + .36 * r(1)), iron = IRONS[r(2) * 4 | 0], u0 = r(3) * 40;
  const along = (gap: number, f: (x: number, z: number, y: number, k: number) => void) => { const n = Math.max(1, Math.round(L / gap)); for (let k = 0; k <= n; k++) { const x = p.x0 + (p.x1 - p.x0) * k / n, z = p.z0 + (p.z1 - p.z0) * k / n; f(x, z, high(x, z), k); } };
  const railing = (way: number, col: C3, base: number, tall: number, rails: number[], standard: number, thick = .04) => {
    for (const [x0, z0, x1, z1, a, b, o] of spans(p, high, 14)) {
      h.use(KIND.BARS, col, way).pane(x0, z0, x1, z1, a + base + tall, b + base + tall, tall, u0 + o); if (!near) continue;
      s.use(KIND.IRON, col); for (const v of rails) s.beam(x0, z0, x1, z1, .012, a + base + v - thick / 2, a + base + v + thick / 2, b + base + v - thick / 2, b + base + v + thick / 2, 14, o);
    }
    if (near && standard) along(standard, (x, z, g, k) => { const y = g + base; s.use(KIND.IRON, col).box(x, z, ux, uz, .032, .032, y - .05, y + tall - .02, 3); if (way === BAR.SPEAR && k % 2) s.beam(x, z, x + uz * .3, z - ux * .3, .012, y + tall - .3, y + tall - .27, y, y + .03, 6); });
  };
  const wall = (kind: number, col: C3, thick: number, foot: number, top: number, capKind: number, cap: C3, capHigh: number, ridge: number, over: number) => {
    const S = spans(p, high, 16), body = top - capHigh - ridge; S.forEach(([x0, z0, x1, z1, a, b, o], k) => {
      const first = k === 0, last = k === S.length - 1; s.use(kind, col).beam(x0, z0, x1, z1, thick, a - foot, a + body, b - foot, b + body, capHigh ? 2 : 6, u0 + o);
      if (first) s.box(x0, z0, ux, uz, .004, thick, a - foot, a + body, 1, u0); if (last) s.box(x1, z1, ux, uz, .004, thick, b - foot, b + body, 1, u0); if (!capHigh) return;
      s.use(capKind, cap); if (near) s.cope(x0, z0, x1, z1, thick + over * 2, a + body, b + body, capHigh, ridge, u0 + o, first || last); else s.beam(x0, z0, x1, z1, thick + over, a + body, a + top, b + body, b + top, 6, u0 + o);
    });
  };
  const hedge = (col: C3, wide: number) => { if (L < .5) return; s.use(KIND.LEAF, col); if (near) s.hedge(p.x0, p.z0, p.x1, p.z1, wide, H, high, p.id, p.street ? .6 : 1.1, p.street ? h : undefined); else for (const [x0, z0, x1, z1, a, b, o] of spans(p, high, 16)) s.beam(x0, z0, x1, z1, wide * .95, a - .1, a + H, b - .1, b + H, 7, u0 + o); };
  const piers = (w: number, tall: number, kind: number, col: C3, cap: C3, walk = true) => { for (const [e, x, z, d] of [[p.e0, p.x0, p.z0, 1], [p.e1, p.x1, p.z1, -1]]) if (e === 2 || e === 1 && walk) pier(s, x + ux * d * w * .4, z + uz * d * w * .4, ux, uz, high(x, z), w, tall, kind, col, cap, near ? .1 : 0); };
  const panels = (long: number, f: (x0: number, z0: number, x1: number, z1: number, y: number, lo: number, o: number, k: number, n: number) => void) => { const n = Math.max(1, Math.round(L / long)), at = (k: number) => [p.x0 + (p.x1 - p.x0) * k / n, p.z0 + (p.z1 - p.z0) * k / n]; for (let k = 0; k < n; k++) { const [x0, z0] = at(k), [x1, z1] = at(k + 1), a = high(x0, z0), b = high(x1, z1); f(x0, z0, x1, z1, Math.max(a, b) * .6 + Math.min(a, b) * .4, Math.min(a, b), L * k / n, k, n); } };
  switch (p.look) {
    case LOOK.DWARF: case LOOK.STUMPS: case LOOK.RAILED: {
      const tall = p.look === LOOK.RAILED ? Math.max(.35, H - .95) : H, thick = .28 + .06 * r(4); wall(r(5) < .3 ? KIND.RUBBLE : KIND.STONE, stone, thick, .3, tall, KIND.COPE, shade(stone, .92), .11, r(6) < .6 ? .05 : 0, .035);
      if (p.look === LOOK.STUMPS && near) for (const [x0, z0, x1, z1, a, b, o] of spans(p, high, 14)) h.use(KIND.BARS, [.06, .03, .018], BAR.STUMP).pane(x0, z0, x1, z1, a + tall + .03, b + tall + .03, .06, u0 + o);
      if (p.look === LOOK.RAILED) railing(BAR.SPEAR, iron, tall - .03, H - tall, [.1, H - tall - .17], 2.4);
      if (p.street) piers(.4 + .1 * r(7), Math.max(.95, tall + .3 + .35 * r(8)), KIND.COPE, stone, shade(stone, .9)); return;
    }
    case LOOK.AREA: {
      wall(KIND.COPE, stone, .26, .3, .16, KIND.COPE, stone, 0, 0, 0); railing(BAR.SPEAR, iron, .14, H - .14, [.1, H - .31], 2.4); if (!near) return;
      for (const [e, x, z] of [[p.e0, p.x0, p.z0], [p.e1, p.x1, p.z1]]) if (e) { const y = high(x, z); s.use(KIND.IRON, iron).pipe([x, y, z], [x, y + H + .08, z], .035, .035, 6); s.pipe([x, y + H + .08, z], [x, y + H + .24, z], .055, .008, 6); } return;
    }
    case LOOK.PRIVET: return hedge(shade(GREENS[r(4) * 4 | 0], .85 + .3 * r(5)), .55 + .4 * r(6));
    case LOOK.BEECH: return hedge(BEECH[r(4) * 2 | 0], .55 + .35 * r(6));
    case LOOK.LEYLANDII: return hedge(LEYLAND[r(4) * 2 | 0], 1.1 + .6 * r(6));
    case LOOK.BRICK: { const c = shade(BRICKS[r(4) * 4 | 0], .85 + .3 * r(5)), plain = r(6) < .5; wall(KIND.NEWBRICK, c, .22, .2, H, plain ? KIND.CONCRETE : KIND.NEWBRICK, plain ? CAST : shade(c, .85), .075, 0, plain ? .03 : 0); if (p.street) piers(.34, H + .3, KIND.NEWBRICK, c, CAST, r(7) < .6); return; }
    case LOOK.ROUGHCAST: { const c = shade(DASH[r(4) * 5 | 0], .85 + .25 * r(5)); wall(KIND.ROUGHCAST, c, .2, .2, H, KIND.CONCRETE, CAST, .07, 0, .035); if (p.street) piers(.34, H + .28, KIND.ROUGHCAST, c, CAST, r(7) < .6); return; }
    case LOOK.COURTBRICK: {
      const patched = r(4) < .45, kind = patched ? KIND.SHABBY : KIND.BRICK, col: C3 = patched ? [.27, .25, .22] : shade(BRICKS[r(5) * 3 | 0], .7 + .3 * r(6)); if (!near) return wall(kind, col, .24, .3, H, 0, col, 0, 0, 0);
      panels(3.2, (x0, z0, x1, z1, y, lo, o) => { s.use(kind, col).beam(x0, z0, x1, z1, .24, lo - .3, y + H - .08, lo - .3, y + H - .08, 3, u0 + o); s.use(KIND.CONCRETE, shade(CAST, .75)).beam(x0, z0, x1, z1, .31, y + H - .08, y + H, y + H - .08, y + H, 15, o); }); if (p.street) piers(.45, H + .35, KIND.BRICK, col, shade(CAST, .8)); return;
    }
    case LOOK.RUBBLE: wall(KIND.RUBBLE, shade(stone, .78), .42, .3, H, KIND.COPE, shade(stone, .72), .1, near ? .08 : 0, .02); if (p.street) piers(.6, H + .35, KIND.COPE, stone, shade(stone, .85)); return;
    case LOOK.RETAIN: { const cast = p.stone === 2; wall(cast ? KIND.CONCRETE : r(4) < .6 ? KIND.STONE : KIND.RUBBLE, cast ? shade(CAST, .9) : shade(stone, .75), .5, .5, H, cast ? KIND.CONCRETE : KIND.COPE, cast ? shade(CAST, .9) : shade(stone, .8), .15, cast || !near ? 0 : .05, .05); return; }
    case LOOK.BOARDS: {
      const wood = shade(TIMBER[r(4) * 6 | 0], .8 + .4 * r(5)), lying = r(6) < .25, kind = lying ? KIND.SLATS : KIND.BOARDS, side = (r(7) < .5 ? 1 : -1) * .035; if (!near) return wall(kind, wood, .05, .1, H, 0, wood, 0, 0, 0);
      panels(1.83, (x0, z0, x1, z1, y, lo, o, k, n) => { const top = y + H - .04 * rnd(p.id, 30 + k); s.use(kind, wood).beam(x0, z0, x1, z1, .03, lo - .02, top, lo - .02, top, 6, u0 + o); s.use(KIND.PLAIN, shade(wood, .8)).box(x0, z0, ux, uz, .09, .09, lo - .1, top + .04); if (k === n - 1) s.box(x1, z1, ux, uz, .09, .09, lo - .1, top + .04); if (!lying) for (const v of [.3, H - .3]) s.beam(x0 - uz * side, z0 + ux * side, x1 - uz * side, z1 + ux * side, .04, lo + v, lo + v + .08, lo + v, lo + v + .08, 6); }); return;
    }
    case LOOK.RANCH: case LOOK.KNEE: {
      const knee = p.look === LOOK.KNEE, wood = shade(knee ? TIMBER[2] : TIMBER[r(4) * 6 | 0], .85 + .3 * r(5)); s.use(KIND.SLATS, wood); if (near) along(1.8, (x, z, y) => s.box(x, z, ux, uz, .1, .1, y - .1, y + H - (knee ? .06 : 0)));
      for (const [x0, z0, x1, z1, a, b, o] of spans(p, high, 12)) for (const v of knee ? [H - .08] : [H * .25, H * .58, H * .9]) s.beam(x0, z0, x1, z1, knee ? .1 : .03, a + v - .05, a + v + .055, b + v - .05, b + v + .055, near ? 15 : 6, u0 + o); return;
    }
    case LOOK.PALISADE: { const c: C3 = r(4) < .6 ? GALV : r(4) < .85 ? GREENPAINT : [.02, .04, .09]; railing(BAR.PALE, c, 0, H, [.3, H - .35], 0, .06); if (near) posts(2.75, c, .1, H - .1); return; }
    case LOOK.CHAIN: railing(BAR.CHAIN, r(4) < .5 ? [.05, .11, .07] : [.22, .225, .23], 0, H, [H - .02], 0, .01); if (near) along(3, (x, z, y) => { s.use(KIND.CONCRETE, CAST).box(x, z, ux, uz, .11, .11, y - .1, y + H + .06); s.beam(x, z, x + uz * .28, z - ux * .28, .07, y + H, y + H + .08, y + H + .25, y + H + .33, 7); }); return;
    case LOOK.MESH: { const c = r(4) < .7 ? GREENPAINT : BLACK; railing(BAR.MESH, c, 0, H, [], 0); if (near) posts(2.5, c, .06, H + .04); return; }
    case LOOK.PARK: return railing(BAR.BOW, IRONS[r(4) * 3 | 0], .04, H - .04, [.1, H - .24], 2.7);
    case LOOK.FLATBAR: { const c = r(4) < .55 ? BLACK : r(4) < .8 ? GREENPAINT : GALV; railing(BAR.FLAT, c, .04, H - .04, [.1, H - .08], 0, .045); if (near) posts(1.9, c, .05, H + .03); return; }
    case LOOK.WIRE: railing(BAR.WIRE, [.2, .2, .2], 0, H, [], 0); if (near) posts(2.6, TIMBER[2], .08, H + .05, KIND.SLATS); return;
    case LOOK.HOARDING: {
      const c = shade(PLY[r(4) * 5 | 0], .85 + .3 * r(5)); if (!near) return wall(KIND.PLAIN, c, .05, .1, H, 0, c, 0, 0, 0);
      panels(1.22, (x0, z0, x1, z1, y, lo, o, k) => {
        const top = y + H + .03 * rnd(p.id, 120 + k), bx = uz * .06, bz = -ux * .06; s.use(KIND.PLAIN, rnd(p.id, 60 + k) > .93 ? PLY[3] : shade(c, .9 + .2 * rnd(p.id, 90 + k))).beam(x0 + ux * .004, z0 + uz * .004, x1 - ux * .004, z1 - uz * .004, .03, lo - .02, top, lo - .02, top, 7, u0 + o);
        s.use(KIND.SLATS, TIMBER[4]); for (const v of [.5, H - .5]) s.beam(x0 + bx, z0 + bz, x1 + bx, z1 + bz, .06, y + v, y + v + .1, y + v, y + v + .1, 6); if (k % 2) return; s.box(x0 + bx * 1.7, z0 + bz * 1.7, ux, uz, .08, .08, lo, y + H - .1); s.beam(x0 + bx * 1.7, z0 + bz * 1.7, x0 + bx * 20, z0 + bz * 20, .06, y + 1.5, y + 1.58, lo - .05, lo + .03, 6);
      }); return;
    }
  }
  function posts(gap: number, col: C3, w: number, tall: number, kind: number = KIND.IRON) { along(gap, (x, z, y) => s.use(kind, col).box(x + uz * .03, z - ux * .03, ux, uz, w, w * .7, y - .1, y + tall)); }
}
export function gate(s: Pen, h: Pen, x: number, z: number, ux: number, uz: number, w: number, tall: number, open: number, id: number, high: High) {
  const c = Math.cos(open), q = Math.sin(open), vx = ux * c - uz * q, vz = uz * c + ux * q, X = x + vx * w, Z = z + vz * w, y = Math.max(high(x, z), high(X, Z)) + .06, col = IRONS[rnd(id, 2) * 4 | 0];
  h.use(KIND.BARS, col, rnd(id, 3) < .5 ? BAR.SPEAR : BAR.BOW).pane(x, z, X, Z, y + tall, y + tall, tall, id % 9); s.use(KIND.IRON, col); for (const v of [.04, tall - .2]) s.beam(x, z, X, Z, .03, y + v, y + v + .035, y + v, y + v + .035, 14); for (const e of [0, 1]) s.box(x + vx * w * e, z + vz * w * e, vx, vz, .03, .03, y, y + tall - .05);
}
