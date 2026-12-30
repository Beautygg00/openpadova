import { landmark, PICKED, ring, rnd, TAU, type P2, type Paint, type Shape, type V } from '../kit';
import { ball, mould, plain, write } from '../parts'; import { bronze, copper, iron, steel, step, wood } from '../paints';
import { block, gaps, pigeons, plate, stones, type Cut } from './tolbooth-parts';
const C = Math.cos(TAU / 16), oct = (flat: number): P2[] => ring(flat / 2 / C, 8, TAU / 16 - TAU / 8), side = (flat: number) => flat * Math.tan(TAU / 16), R = 2.71, HALF = side(5.42) / 2;
const DARK = block(0x6b6961, { soot: .38, rain: .6 }), WET = block(0x66665a, { soot: .42, rain: .7 }), GREYS = [0x7b786f, 0x74716a, 0x827f75, 0x6e6c65, 0x86827a, 0x787469, 0x7e7b73, 0x716e64], PANEL = bronze({ c: 0x3b4038, rough: .7, metal: .35, rain: .8 }), RELIEF = bronze({ c: 0x565a4c, rough: .6, metal: .4, rain: .5 }), face = (s: Shape, k: number, r: number, f: () => void) => s.at(0, 0, 0, () => s.at(0, 0, r, f), k * TAU / 8);
function arms(s: Shape, y0: number, y1: number, w: number, z: number) {
  const h = y1 - y0, Y = (v: number) => y0 + v * h; s.rod([0, Y(.3), z], [0, Y(.72), z + .01], w * .045, 6); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { s.rod([0, Y(.42 + i * .1), z], [q * w * (.24 - i * .04), Y(.55 + i * .1), z], w * .028, 5); ball(s, q * w * (.25 - i * .05), Y(.56 + i * .1), z, w * .085, [1, .9, .5], 7); } ball(s, 0, Y(.78), z, w * .12, [1, .9, .5], 8);
  s.rod([-w * .07, Y(.89), z + .01], [w * .08, Y(.92), z + .01], w * .045, 6, w * .02); ball(s, w * .1, Y(.94), z + .01, w * .04, [1, 1, .7], 6); s.at(-w * .3, Y(.36), z - .01, () => s.lathe([[w * .085, 0], [w * .06, w * .04], [w * .045, w * .13], [0, w * .16]], 8)); ball(s, 0, Y(.2), z, w * .12, [2.1, .55, .4], 9); s.tri([w * .22, Y(.2), z + .01], [w * .34, Y(.13), z + .01], [w * .34, Y(.27), z + .01]); s.at(-w * .3, Y(.19), z, () => { for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, b = (k + 1) / 8 * TAU; s.rod([Math.cos(a) * w * .05, Math.sin(a) * w * .05, 0], [Math.cos(b) * w * .05, Math.sin(b) * w * .05, 0], w * .014, 5); } });
}
function unicorn(s: Shape) {
  const n = s.lod ? 6 : 16, L = (...p: [V, number][]) => p.forEach(([a, r], i) => { ball(s, ...a, r, [1, 1, 1], n); if (i) s.rod(p[i - 1][0], a, p[i - 1][1], n, r); });
  s.paint(block(0x44463c, { soot: .42, rain: .7 })); L([[0, .26, -.12], .25], [[0, .66, .04], .185], [[0, .98, .14], .2], [[0, 1.2, .03], .165], [[0, 1.4, -.02], .125]); L([[0, 1.42, .02], .125], [[0, 1.3, .17], .095], [[0, 1.17, .28], .07]);
  if (!s.lod) {
    ball(s, 0, 1.12, .3, .07, [.9, .75, 1], 10); for (const q of [-1, 1]) {
      ball(s, q * .17, .24, -.08, .23, [.75, 1.05, 1.15], 16); L([[q * .2, .3, .1], .13], [[q * .23, .09, .24], .07], [[q * .2, .05, -.05], .055]); s.box(q * .2, 0, .02, .13, .08, .36, ''); L([[q * .15, .98, .2], .1], [[q * .24, .82, .36], .07], [[q * .2, .98, .5], .055], [[q * .16, .93, .56], .05]); ball(s, q * .09, 1.38, .1, .032, [.6, 1, 1.1], 8); ball(s, q * .045, 1.15, .34, .02, [1, 1, 1], 6); ball(s, q * .1, 1.32, .08, .08, [.4, 1, 1], 10);
      s.at(q * .07, 1.5, -.02, () => s.lathe([[.035, 0], [.045, .06], [0, .17]], 8, { soft: 60 }), 0, 1, .15, -q * .2);
    }
    const E = Array.from({ length: 25 }, (_, i): P2 => { const a = -.25 + i / 24 * 2.95, r = i % 2 ? .345 : .385; return [-Math.sin(a) * r + .01, 1.2 + Math.cos(a) * r]; }); s.at(0, 0, 0, () => plate(s, [...E, [-.02, .98], [.02, 1.2], [.03, 1.4]], .11), -Math.PI / 2); for (let i = 1; i < 24; i += 2) for (const q of [-.056, .056]) { const [z, y] = E[i], m: V = [q * 1.6, 1.2 + (y - 1.2) * .55, z * .55]; s.rod(m, [q, y, z], .02, 5, .008); }
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; ball(s, Math.sin(a) * .2, .93 + Math.cos(a) * -.05, .11 + Math.cos(a) * .2, .042, [1, 1.2, 1], 7); }
    L([[.05, .12, -.33], .05], [[.16, .3, -.38], .06], [[.1, .52, -.28], .055], [[.02, .6, -.24], .03]);
    s.rod([-.13, 1.03, -.05], [.13, 1.03, -.05], .05, 8);
  }
  s.at(0, .02, .43, () => { const W = .3, b = .1, P = (u: number, v: number): V => { const w = v < .35 ? Math.sqrt(1 - (1 - v / .35) ** 2) * .94 + .06 : 1; return [u * W * w, v * .98, b * (1 - u * u)]; }; const m = s.lod ? 2 : 8; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const u = (q: number) => q / m * 2 - 1, v = (q: number) => q / m; s.quad(P(u(i), v(j)), P(u(i + 1), v(j)), P(u(i + 1), v(j + 1)), P(u(i), v(j + 1))); s.quad([P(u(i + 1), v(j))[0], v(j) * .98, -.04], [P(u(i), v(j))[0], v(j) * .98, -.04], [P(u(i), v(j + 1))[0], v(j + 1) * .98, -.04], [P(u(i + 1), v(j + 1))[0], v(j + 1) * .98, -.04]); }
    for (const q of [-1, 1]) for (let j = 0; j < m; j++) { const a = P(q, j / m), c = P(q, (j + 1) / m), z = (p: V): V => [p[0], p[1], -.04]; q > 0 ? s.quad(a, z(a), z(c), c) : s.quad(z(a), a, c, z(c)); } s.quad(P(-1, 1), P(1, 1), [W, .98, -.04], [-W, .98, -.04]);
    if (!s.lod) { arms(s, .1, .92, .55, .1); for (const q of [-1, 1]) s.rod([q * .27, .36, .035], [q * .27, .95, .035], .022, 6); s.rod([-.27, .95, .035], [0, .95, .115], .022, 6); s.rod([0, .95, .115], [.27, .95, .035], .022, 6); } }, 0, [1.18, 1.12, 1.18], .16);
  s.paint(copper({ c: 0x6aa893, rain: .1 })); const a: V = [0, 1.46, .09], b: V = [0, 1.8, .4], at = (t: number): V => [0, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; if (s.lod) { s.rod(a, b, .035, 4, .008); return; } for (let k = 0; k < 13; k++) { const t = k / 13; s.rod(at(t), at(t + 1 / 13), .036 * (1 - t * .8), 9, .027 * (1 - t * .8)); }
}
export const mercatCross = landmark({
  name: 'Mercat Cross', ll: [55.856495, -4.243506], facing: 307.8, r: 4, h: 12.5, near: 90, mid: 700, land: 7, takes: [{ ll: [55.856495, -4.243506], r: 3, note: 'the plain box of the Mercat Cross' }], look: [0, R],
  build(s) {
    const lod = s.lod, mid = lod > 1; if (lod) { s.paint({ ...DARK, win: [.6, .27], vary: .35 }); s.prism(oct(5.42), -.8, 4.35, { top: false }); if (!mid) face(s, 0, R, () => { s.paint(PANEL); plain(s, -.43, .43, 1.5, 2.85, .02); s.paint(DARK); for (const q of [-1, 1]) s.box(q * .48, 1.5, .03, .1, 1.35, .16, 'bu'); s.box(0, 2.85, .05, 1.16, .1, .24, 'b'); s.box(0, 1.4, .04, 1.06, .1, .2, 'b'); }); if (!mid) { face(s, 4, R, () => { s.paint({ c: 0x4a2f1c, rough: .7 }); plain(s, -.56, .56, -.1, 2.15, .02); s.paint(DARK); s.box(0, 2.15, .03, 1.62, .62, .16, 'b'); for (const q of [-1, 1]) s.box(q * .7, 0, .03, .24, 2.15, .16, 'bu'); }); for (const k of [3, 5]) face(s, k, R, () => { s.paint({ c: 0x1a1916, rough: 1 }); plain(s, -.23, .23, 2.72, 3.34, .02); }); } }
    s.paint(DARK); if (mid) { s.prism(oct(6.3), 4.2, 5.7); s.box(0, 5.7, 0, .5, 4.7, .5, 'tu'); s.box(0, 10.3, 0, .8, .4, .8); s.box(0, 10.7, 0, .5, 1.3, .7); return; }
    for (let k = 0; k < 8; k++) face(s, k, R, () => {
      const door = k === 4, win = k === 3 || k === 5, cuts: Cut[] = door ? [{ x: 0, w: 1.12, a: -.1, b: 2.15 }] : win ? [{ x: 0, w: .46, a: 2.72, b: 3.34 }, { x: .28, w: .3, a: .82, b: .96 }] : []; const h = HALF + .004;
      if (!lod) {
        s.paint(block(0x67645b, { soot: .4 })); gaps(s, -h, h, -.8, 4, cuts, .32); const fat = door ? [{ x: 0, w: 1.62, a: -.3, b: 3.62 }] : win ? [{ x: 0, w: .78, a: 2.56, b: 3.5 }, cuts[1]] : k ? [] : [{ x: 0, w: 1.06, a: 1.4, b: 2.95 }, { x: 0, w: 1.1, a: 2.95, b: 3.45 }];
        stones(s, -h, h, .52, 3.98, fat, { h: .28, w: .62, seed: k * 41 + 900, out: .026, gap: .008, wear: .03, tone: (y, r) => block(GREYS[Math.floor(r * 7.99)], { soot: .22 + rnd(Math.round(r * 991), 4) * .16 + (y > 3.3 ? .14 : 0), rain: .8, work: PICKED }) });
        s.paint({ c: 0x15140f, rough: 1 }); for (const c of cuts) if (!door) plain(s, c.x - c.w / 2, c.x + c.w / 2, c.a, c.b, -.3);
        if (win) { s.paint(DARK); for (const q of [-1, 1]) s.box(q * .31, 2.58, .02, .16, .9, .12, 'bu'); s.box(0, 3.34, .02, .78, .16, .12, 'b'); s.box(0, 2.56, .04, .78, .16, .16, 'b'); s.paint(iron({ c: 0x6b4634, rain: .9 })); for (const x of [-.12, 0, .12]) s.rod([x, 2.72, -.1], [x, 3.34, -.1], .016, 6); for (const y of [2.9, 3.05, 3.2]) s.rod([-.23, y, -.09], [.23, y, -.09], .014, 6); }
        if (door) {
          s.paint(wood({ c: 0x4e2f1a, win: [.187, 0] })); plain(s, -.56, .56, -.1, 2.15, -.26); s.paint(iron({ c: 0x2c2622 })); for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) ball(s, -.46 + i * .184, .18 + j * .23, -.255, .018, [1, 1, .7], 6); s.rod([.44, .95, -.22], [.44, 1.12, -.22], .014, 6);
          s.paint(DARK); for (const q of [-1, 1]) { s.box(q * .7, 0, .03, .24, 2.42, .16, 'bu'); s.box(q * .59, .3, .06, .07, 1.9, .14, 'bu'); s.box(q * .7, 0, .07, .28, .42, .24, 'bu'); } s.box(0, 2.15, .03, 1.62, .27, .16, 'b'); s.box(0, 2.42, .08, 1.7, .08, .26, 'b'); s.box(0, 2.5, .06, 1.62, .27, .2, 'b'); s.paint(block(0x57534a)); write(s, 'GLASGOW CROSS', 0, 2.58, .163, .11, .014, .008);
          s.paint(DARK); s.box(0, 2.8, .0, 1.5, .78, .06, 'b'); s.paint(block(0x67645b, { soot: .5 })); s.at(0, 3.2, .06, () => s.lathe([[.25, 0], [.26, .05], [.18, .08], [0, .11]], 18, { soft: 50 }), 0, [1, 1, 1.25], Math.PI / 2); for (const q of [-1, 1]) for (let i = 0; i < 8; i++) ball(s, q * (.34 + i % 3 * .14), 2.92 + Math.floor(i / 3) * .2 + (i % 2) * .05, .06, .075 + rnd(i, 3) * .03, [1.2, .8, .7], 8);
        }
        if (!k) { s.paint(DARK); s.box(0, 1.4, .04, 1.06, .1, .2, 'b'); for (const q of [-1, 1]) s.box(q * .48, 1.5, .03, .1, 1.35, .16, 'bu'); s.box(0, 2.85, .05, 1.16, .1, .24, 'b'); s.paint(PANEL); plain(s, -.43, .43, 1.5, 2.85, -.0); s.paint(RELIEF); for (const q of [-1, 1]) s.box(q * .405, 1.5, .012, .05, 1.35, .03, 'bu'); for (const y of [1.5, 2.8]) s.box(0, y, .012, .76, .05, .03, 'b');
          s.at(0, 2.02, .0, () => { const o: P2[] = [[-.25, .68], [-.25, .24], [-.2, .11], [-.1, .03], [0, -.02], [.1, .03], [.2, .11], [.25, .24], [.25, .68]]; plate(s, o, .05); arms(s, .06, .66, .44, .035); }); write(s, 'LET GLASGOW', 0, 1.8, .001, .075, .012, .011); write(s, 'FLOURISH', 0, 1.67, .001, .075, .012, .011);
          s.paint(DARK); s.box(0, 2.95, .02, .96, .1, .16, 'b'); s.at(0, 3.24, .06, () => s.lathe([[.19, 0], [.2, .04], [.13, .07], [0, .09]], 16, { soft: 50 }), 0, [1, 1, 1.2], Math.PI / 2); for (const q of [-1, 1]) for (let i = 0; i < 6; i++) ball(s, q * (.26 + i * .055), 3.12 + (i % 3) * .1, .05, .075 - i * .004, [1.1, .85, .7], 8); }
        pigeons(s, -.9, .9, 3.9, .034, 6, k * 5 + 40);
      }
      s.paint(DARK); if (!lod) for (let i = 0; i < 5; i++) { const x = (i - 2) * .44; s.box(x, 3.78, .1, .22, .17, .22, 'b'); s.box(x, 3.95, .16, .24, .2, .36, 'b'); }
      const w = side(6.3) / 2; s.at(0, 0, .44, () => { s.paint(WET); for (const q of [-1, 1]) s.box(q * (w - .24), 4.62, -.16, .46, .86, .32, 'u'); if (!lod) { for (const x of [-.36, .36]) s.at(x, 4.62, -.16, () => { s.lathe([[.13, 0], [.13, .08], [.07, .14], [.1, .22], [.19, .4], [.17, .5], [.07, .66], [.13, .72], [.13, .86]], 14, { soft: 50 }); }); if (k === 4) { ball(s, 0, 5.05, -.14, .22, [1.1, 1.4, .6], 12); s.box(0, 4.62, -.16, .34, .86, .16, 'u'); } } else for (const x of [-.36, .36]) s.box(x, 4.62, -.16, .24, .86, .24, 'tu'); });
    });
    s.paint(DARK); mould(s, oct(5.42), 0, [[.0, -.8], [.14, -.8], [.14, .34], [.1, .4], [.1, .46], [.02, .56]]); s.paint(WET); mould(s, oct(5.42), 4.12, [[0, -.16], [.3, 0], [.42, .08], [.5, .14], [.5, .3], [.42, .38], [.44, .5], [.44, .52]]); s.flat(oct(6.3), 4.64);
    s.paint(WET); mould(s, oct(6.3), 5.46, [[-.36, 0], [.06, .02], [.1, .08], [.1, .18], [.04, .26], [-.36, .28], [-.4, .2], [-.36, 0]]); if (!lod) { const [x, z] = oct(5.9)[7]; s.at(x, 5.72, z, () => s.lathe([[.1, 0], [.06, .1], [.2, .26], [.24, .3], [.1, .34], [.1, .4], [0, .46]], 14, { soft: 50 })); s.at(0, 4.65, 0, () => { s.box(0, 0, -1.9, .8, .5, .6); s.box(0, .5, -1.9, .86, .06, .66, ''); }); }
    const o = { a0: TAU / 16, a1: TAU / 16 + TAU, flat: true }, k = 1 / C; s.paint(block(0x716e64, { soot: .32, rain: .7 })); s.lathe(([[.62, 4.6], [.62, 5.7], [.55, 5.78], [.46, 5.86], [.46, 6.1], [.4, 6.16], [.27, 6.34], [.245, 6.5], [.205, 10], [.26, 10.03], [.27, 10.09], [.21, 10.14], [.24, 10.24], [.36, 10.36], [.36, 10.44], [.45, 10.52], [.45, 10.62], [.32, 10.72]] as P2[]).map(p => [p[0] * k, p[1]]), 8, o); s.flat(oct(.66), 10.72); s.at(0, 10.72, 0, () => unicorn(s));
    if (lod) return; for (let q = 0; q < 8; q++) { const [a, b] = [oct(5.5)[q], oct(5.5)[(q + 1) % 8]]; s.fence(a, b, .35); }
  }
});
const TEXT = 'MERCHANT CITY';
export const merchantCity = landmark({
  name: 'Merchant City sign', ll: [55.856684, -4.243887], facing: 205.8, r: 2, h: 11.6, near: 70, mid: 400, land: 3, look: [0, .3],
  build(s) {
    s.paint(steel({ c: 0x767a7a, rough: .5, rain: .2 })); s.box(0, -.5, 0, .42, 12.1, .26); s.box(-.45, 11.05, 0, .5, .42, .26, 'r'); if (s.lod > 1) return; if (!s.lod) { s.box(0, -.3, 0, .7, .32 + s.ground(0, 0), .55); s.paint(iron({ c: 0x54595b })); for (const y of [2.4, 6.2, 9.6]) s.box(0, y, 0, .43, .012, .27, 'tu'); s.box(0, .7, .132, .24, .34, .012, 'b'); s.solid(0, 0, .35); }
    s.paint(steel({ c: 0x5d5b56, rough: .55 })); for (const q of [0, Math.PI]) s.at(-.27, 7.6, 0, () => s.at(0, 0, .03, () => s.at(0, 0, 0, () => write(s, TEXT, 0, q ? -.24 : -.24, 0, .46, .085, .02), 0, 1, 0, -Math.PI / 2)), q);
  }
});
