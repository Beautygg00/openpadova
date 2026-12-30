import { LAMP, landmark, type P2, type Paint, type Shape, type V } from '../kit';
import { irons, lantern, on, plain, write } from '../parts';
import { brick, iron, rubble, step } from '../paints';
import { arched, archway, chimney, courses, dormer, first, gable, into, LEADED, parapet, pilaster, pipe, plate, railSign, range, ROOF, skylight, STONE, TRIM, upper, Y } from './central-station-parts';
const H: P2 = [51.5, -78], WALL = STONE(), BACK = brick({ c: 0x8a6a58 });
type Kind = 'window' | 'passage' | 'deli' | 'fan' | 'door';
interface Bay { a: P2; b: P2; g: [number, number][]; kind: Kind; k: number; top: number; pav?: boolean }
const cut = (a: P2, b: P2, n: number): P2[] => Array.from({ length: n + 1 }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
const A1 = cut([44.4, -21.4], [48.5, -45.6], 4), A2 = cut([48.5, -45.6], [50.2, -61.8], 3), M = cut([50.6, -61.8], [52.5, -76.4], 2), G = cut([52.9, -76.4], [54.25, -88.6], 2), C1 = cut([53.9, -88.6], [54.5, -94.6], 1), C2 = cut([54.8, -94.6], [55.55, -123.6], 5), E = cut([55.95, -123.6], [55.75, -134.6], 2);
const two = (w: number): [number, number][] => [[-w * .2, 2], [w * .2, 2]], len = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const BAYS: Bay[] = []; const put = (p: P2[], top: number, kinds: Kind[], pav = false) => p.slice(1).forEach((b, k) => { const w = len(p[k], b); BAYS.push({ a: p[k], b, g: pav ? [[0, 3]] : two(w), kind: kinds[k % kinds.length], k: BAYS.length + 100, top, pav }); });
put(A1, 0, ['window', 'passage', 'deli', 'window']); put(A2, 0, ['window', 'fan', 'window']); put(M, .55, ['window', 'door']); put(G, .55, ['window', 'window'], true); put(C1, .55, ['door']); put(C2, .55, ['window', 'window', 'door', 'window', 'window']); put(E, .55, ['window', 'door'], true);
const S1: P2[] = [...A1, ...A2.slice(1)], S2: P2[] = [...M, ...G, ...C1, ...C2, ...E];
const north: [number, number][] = [[.1, 24.72], [1, 24.72], [10, 34.7], [15.4, 27], [15.4, -3]], south = (d: number): [number, number][] => [[.1, 25.3], [.9, 25.5], [3, 32], [5, 35], [7, 38], [8.6, 38.9], [d, 38.9], [d, -3]];
function bay(s: Shape, b: Bay, g: (x: number, z: number) => number) {
  const w = len(b.a, b.b), h = w / 2, near = !s.lod, lo = Math.min(g(...b.a), g(...b.b)), hi = Math.max(g(...b.a), g(...b.b)), kind = b.kind === 'window' || b.kind === 'fan' ? 0 : b.kind === 'passage' ? 1 : 2, half = Math.min(1.62, h - .75), foot = kind ? lo + (kind === 2 ? .34 : .02) : hi + 1.15, spring = 4.75 - half;
  on(s, b.a, b.b, () => {
    archway(s, -h, h, lo - .6, Y.base + .3, half, foot, spring, kind, b.k); first(s, w, b.g.length === 2 ? b.g.flatMap(([x]) => [x - .62, x + .62]) : [-1.35, 0, 1.35], b.k, b.g.length === 2 ? .92 : 1.1); arched(s, w, b.g, b.k); upper(s, w, b.g, b.pav ? [-h + .3, h - .3] : [-h, 0], b.k);
    if (b.top) { s.paint(WALL); plain(s, -h, h, Y.main + .55, Y.main + 1.15); }
    if (!near) return; s.paint(TRIM); if (b.pav) for (const x of [-h + .3, h - .3]) { pilaster(s, x, Y.two, 14.75, .34, .1); s.box(x, 5.5, .05, .5, 3.1, .1, 'bu'); }
    if (kind === 2) { s.paint(step()); s.box(0, lo - .3, .2, half * 2 + .5, .47, .9, 'b'); s.box(0, lo + .1, -.05, half * 2, .24, .6, 'b'); }
    if (kind === 1) {
      const d = 14, stone: Paint = { c: 0x857c6c, rough: .85, glow: .4, ao: .8 }; s.paint(stone); s.quad([-half, lo, -.8], [-half, lo, -d], [-half, spring, -d], [-half, spring, -.8]); s.quad([half, lo, -d], [half, lo, -.8], [half, spring, -.8], [half, spring, -d]); for (let k = 0; k < 10; k++) { const p = (q: number): V => [Math.cos(q / 10 * Math.PI) * half, spring + Math.sin(q / 10 * Math.PI) * half, 0], u = p(k), v = p(k + 1); s.quad([u[0], u[1], -.8], [v[0], v[1], -.8], [v[0], v[1], -d], [u[0], u[1], -d]); } s.paint({ ...step({ c: 0x6f6b64 }), glow: .3 }); s.quad([-half, lo + .02, -.1], [half, lo + .02, -.1], [half, lo + .02, -d], [-half, lo + .02, -d]);
      s.paint({ c: 0xd9b98a, s: LAMP, glow: .4 }); s.pane(0, half, lo, spring, -d + .02, [1, 1], 10); s.paint({ c: 0x1b2450, rough: .4, glow: .5 }); s.box(0, 3.1, -5, half * 1.9, .42, .08, ''); s.paint({ c: 0xf2f1ec, rough: .4, glow: .8 }); write(s, 'TRAINS', 0, 3.2, -4.955, .22, .035); s.paint({ c: 0xffe4b8, s: LAMP, glow: .7 }); for (let k = 0; k < 4; k++) s.box(0, spring + half * .8, -2.4 - k * 3, .16, .12, 1.1, '');
      const F = iron({ c: 0x1d2422 }); for (const q of [-1, 1]) irons(s, [[q * half, -.5], [q * half * .93, -1.95]], lo, 2.7, .13, F); lantern(s, half + .72, 3.1, .62, .85, F); s.paint(F); s.bar([half + .72, 4.02, 0], [half + .72, 4.02, .66], .05, .05); s.at(-half - .72, 0, 0, () => railSign(s, 0, 2.85, .62, .82));
    }
    if (b.kind === 'deli') { s.paint({ c: 0x20382c, rough: .4 }); s.box(0, spring - .3, -.36, half * 2, .52, .16, 'blr'); s.paint({ c: 0xe6dcbc, rough: .5, glow: .4 }); write(s, 'DELI', 0, spring - .16, -.275, .28, .045); s.paint({ c: 0x20382c, rough: .4 }); s.box(0, foot, -.38, half * 2, .75, .14, 'blr'); }
    if (b.kind === 'fan') { const F = iron({ c: 0x1c2523 }), y = 3.75, R = 2.05; s.paint(F); for (let k = 0; k <= 10; k++) { const a = (k / 10 - .5) * Math.PI, p: V = [Math.sin(a) * R, y - .25, Math.cos(a) * R]; s.bar([0, y + .5, .05], p, .035, .05); if (k < 10) { const c = ((k + 1) / 10 - .5) * Math.PI, q: V = [Math.sin(c) * R, y - .25, Math.cos(c) * R]; s.paint(F); s.bar(p, q, .05, .22); s.paint({ c: 0xa9b6b3, rough: .15, glow: .3 }); s.sheet([0, y + .5, .05], p, q, [0, y + .5, .05]); s.paint(F); } } for (const q of [-1, 1]) s.rod([q * 1.3, y + 1.35, 0], [q * 1.2, y - .1, 1.5], .018, 5); }
  });
}
export const hope = landmark({
  name: 'Central Station, Hope Street side', ll: [55.8598069, -4.2588530], facing: 5.08, y: 12.22, r: 64, h: 42, land: 40, near: 120, mid: 600, look: [12, -20], takes: [],
  build(s) {
    const g = (x: number, z: number) => s.ground(x - H[0], z - H[1]); s.at(-H[0], 0, -H[1], () => {
      const lines: [P2[], number][] = [[S1, 0], [S2, .55]]; if (s.lod > 1) { for (const [p, t] of [[[S1[0], S1[4], S1[7]], 0], [[S2[0], S2[5], S2[S2.length - 1]], .6]] as [P2[], number][]) for (let k = 0; k < p.length - 1; k++) { const a = p[k], b = p[k + 1], n = Math.round(len(a, b) / 1.55); s.paint({ ...WALL, s: 3, win: [.42, .5, .1, .3], glow: .4 }); s.paint({ ...WALL, c: 0x6f695e, s: 3, win: [.42, .5, .1, .3], glow: .4 }); s.quad([a[0], -2.8, a[1]], [b[0], -2.8, b[1]], [b[0], 24.6 + t, b[1]], [a[0], 24.6 + t, a[1]], [0, 0, n, 5]); on(s, a, b, l => { s.paint(TRIM); s.box(0, 24 + t, .2, l, .7, .9, 'l'); }); } }
      else { for (const b of BAYS) bay(s, b, g); for (const [p, t] of lines) { courses(s, [[p[0][0] - 1.2, p[0][1]], ...p, [p[p.length - 1][0] - 1.2, p[p.length - 1][1]]], { bump: t }); } }
      s.paint(WALL); s.prism([[43.6, -19.9], [44.62, -20.1], [44.42, -21.5], [38, -21.6], [38, -20.4]], -2, 24.7);
      for (const [a, b, t] of [[A2[3], M[0], 0], [M[2], G[0], .6], [G[2], C1[0], .6], [C1[1], C2[0], .6], [C2[5], E[0], .6]] as [P2, P2, number][]) on(s, a, b, l => { s.paint(WALL); plain(s, -l / 2, l / 2, -3.4, 24.6 + t); });
      const paints = [LEADED, ROOF, ROOF, ROOF, ROOF, ROOF, LEADED, BACK], d1 = s.lod > 1 ? [S1[0], S1[7]] : [S1[0], S1[4], S1[7]]; range(s, d1, north, [LEADED, ROOF, ROOF, BACK], [true, true], WALL); range(s, [M[0], M[2]], south(18), paints, [true, true], WALL); range(s, [G[0], G[2]], south(25), paints, [true, true], WALL); range(s, s.lod > 1 ? [C1[0], C2[5]] : [C1[0], C2[0], C2[5]], south(18.5), paints, [true, true], WALL); range(s, [E[0], E[2]], south(16.5), paints, [true, true], WALL);
      s.paint(rubble({ c: 0x8d7f69, soot: .7 })); s.quad([E[2][0], -3.3, E[2][1]], [E[2][0] - 16.5, -3.3, E[2][1]], [E[2][0] - 16.5, 25.3, E[2][1]], [E[2][0], 25.3, E[2][1]]); s.quad([S1[0][0] - 15.4, -1.5, S1[0][1]], [S1[0][0], -1.5, S1[0][1]], [S1[0][0], 24.7, S1[0][1]], [S1[0][0] - 15.4, 24.7, S1[0][1]]);
      const spot = (p: P2[], k: number, t: number, d: number, f: () => void, y = 0) => { const [x, z, w] = into(p, k, t, d); s.at(x, y, z, f, w); };
      const stone = (p: P2[], k: number, y: number, n = 0) => spot(p, k, .5, .15, () => dormer(s, n + k, y)); for (let k = 0; k < 4; k++) stone(A1, k, Y.top, 120); for (let k = 0; k < 3; k++) stone(A2, k, Y.top, 130); for (let k = 0; k < 2; k++) stone(M, k, Y.top + .55, 140); stone(C1, 0, Y.top + .55, 145); for (let k = 0; k < 5; k++) stone(C2, k, Y.top + .55, 150);
      if (s.lod < 2) for (const [p, y] of [[A1, Y.top], [A2, Y.top], [M, Y.top + .55], [C1, Y.top + .55], [C2, Y.top + .55]] as [P2[], number][]) for (let k = 0; k < p.length - 1; k++) on(s, p[k], p[k + 1], l => { parapet(s, -l / 2, -1.35, y); parapet(s, 1.35, l / 2, y); });
      for (const [p, q] of [[G, 160], [E, 170]] as [P2[], number][]) on(s, p[0], p[2], l => gable(s, l - .3, q, Y.top + .55, 14.3));
      if (s.lod < 2) { for (const [p, n] of [[M, 2], [C2, 5]] as [P2[], number][]) for (let k = 0; k < n; k++) for (const t of [.22, .78]) spot(p, k, t, 4, () => skylight(s, k + 200), 32.8); for (let k = 0; k < 7; k++) spot(S1, k, .5, 5, () => skylight(s, k + 220), 28.9); }
      for (const [p, k, d, l, y0, y1] of [[S1, 1, 6.5, 5.2, 27, 36.6], [S1, 2, 7, 6, 27, 36.8], [S1, 4, 7, 5.6, 27, 36.6], [S1, 6, 7, 5.6, 27, 36.6], [M, 1, 6, 5, 32, 41], [C2, 0, 6.2, 5.6, 32, 41.2], [C2, 1, 6.2, 5, 32, 41], [C2, 3, 6.2, 5.6, 32, 41.2], [C2, 4, 6.2, 5, 32, 41]] as [P2[], number, number, number, number, number][]) spot(p, k, 0, d, () => chimney(s, 0, 0, l, 1.45, y0, y1));
      if (s.lod) return; s.paint(LEADED); for (const [p, d, y] of [[S1, 10, 34.76]] as [P2[], number, number][]) for (let k = 0; k < p.length - 1; k++) { const a = into(p, k, 0, d), b = into(p, k, 1, d); s.rod([a[0], y, a[1]], [b[0], y, b[1]], .13, 6); } for (let k = 0; k < 6; k++) spot(C2, Math.min(4, k), .5, 13, () => { s.paint({ c: 0x9aa0a0, rough: .6, metal: .3 }); s.box(0, 0, 0, 2.2, 1.1, 1.5, 'u'); s.paint(LEADED); }, 38.9);
      for (const [p, k, y] of [[S1, 2, 24], [S1, 4, 24], [M, 0, 24.4], [C2, 1, 24.4], [C2, 3, 24.4]] as [P2[], number, number][]) on(s, p[k], p[k + 1], l => pipe(s, -l / 2 + .32, g(...p[k]) + .1, y, .14));
      on(s, S1[0], S1[1], l => { plate(s, -l / 2 + .55, 4.4, .16, .8, .42, 0xe6e4da, 0x222222, .04); s.paint({ c: 0x1d1d1d, rough: .6 }); write(s, 'HOPE', -l / 2 + .55, 4.43, .186, .12, .022); write(s, 'STREET', -l / 2 + .55, 4.26, .186, .12, .022); });
      for (const p of [A1, A2, M, G, C1, C2, E]) for (let k = 0; k < p.length - 1; k++) { const a = into(p, k, 0, .2), b = into(p, k, 1, .2); s.fence([a[0], a[1]], [b[0], b[1]], .4); }
    });
  }
});
