import { DROVED, landmark, LAMP, type P2, type Shape } from '../kit';
import { along, far, lid, mould, offset, pierced, plain, roof, stack, write } from '../parts';
import { blond, brick, glass, iron, lead, paintwork, plainStone, slate, steel } from '../paints';
import { arc, band, BLACK, casement, DARK, doors, four, gable, LEAF, ledge, louvres, mood, scissors, screen, shouldered, sill, slab, star, STONE, stepped, steps, surround, TRIM, type Mood } from './garment-factory-parts';
import { folded, inner, letters, lobby, room } from './garment-factory-rooms';
const R: P2[] = [[-22.8, 14.1], [28.4, 14.1], [27.2, -8.5], [-5.2, -9.5], [-15.2, -8.7], [-23.4, -7.2]];
const L = 51.2, W = 22.63, PAV = 10.4, PAV2 = 5.2, BAY = (L - PAV) / 10;
const S = [{ a: 1.75, b: 4.5, r: .2, y0: 1.5, y1: 5.3 }, { a: 5.98, b: 8.2, r: .17, y0: 5.3, y1: 9.28 }, { a: 9.88, b: 12.25, r: 0, y0: 9.28, y1: 13.3 }, { a: 13.75, b: 16.12, r: 0, y0: 13.3, y1: 17.2 }, { a: 17.55, b: 20.05, r: 0, y0: 17.2, y1: 21 }, { a: 21.72, b: 24.05, r: 0, y0: 21, y1: 24.55 }];
const CORN = 24.55, PARA = 28.1, PTOP = 27.5, DEEP = .3, ROOF = 27.35;
interface Win { x: number; w: number; j: number; a?: number; b?: number; r?: number; m?: Mood;   kind?: number; plain?: boolean }
interface Door { x: number; h: number; b: number; deep: number; f: number; draw(s: Shape, d: Door): void }
interface Face { l: number; wins: Win[]; doors: Door[]; base: number[];   foot: P2[]; ground(x: number): number }
const pair = (x: number) => [x - .76, x + .76], bay = (k: number) => L - PAV - (k + .5) * BAY, U = (u: number) => L - u;
const ROOM = [6, 0, 3, 1, 4, 0, 5, 2, 0, 1], ROOM2 = [5, 0, 4, 3], CUT2 = [5.42, 9.1, 13.1, 17.2, W - .5];
const at = (x: number, j: number, k: number, o: Partial<Win> = {}): Win => ({ x, w: 1.04, j, m: j === 1 ? 'room' : mood(k, j, j ? .3 : .45), ...o });
function entrance(s: Shape, d: Door) {
  const h = d.h, z = -d.deep, top = shouldered(d.x, h - .06, d.f + 2.5, d.b - .08);
  if (s.lod) { s.paint({ c: 0x78726a, s: LAMP, glow: .05 }); slab(s, [...shouldered(d.x, h, d.f, d.b, 0)].reverse(), .01, .02); s.paint(BLACK); for (const q of [-1, 1]) plain(s, d.x + q * h * .9 - .11, d.x + q * h * .9 + .11, d.f, 3.6, .05); plain(s, d.x - h, d.x + h, d.f + 2.48, d.f + 2.6, .05); plain(s, d.x - .06, d.x + .06, d.f, d.f + 2.5, .05); return; }
  lobby(s, d.x, d.f, 4.72, z); s.paint({ c: 0xcfc8b6, s: LAMP, glow: .06 }); scissors(s, d.x + .68, d.f + 1.42, z - 4.255, 1.05);
  s.paint(BLACK); const g = h - .04; for (const x of [-g, -.032, .032, g]) s.box(d.x + x, d.f, z, x * x < .01 ? .045 : .07, 2.5, .07, 'u'); s.box(d.x, d.f + 2.5, z, g * 2, .09, .09, ''); s.box(d.x, d.f, z, g * 2, .12, .06, 'u'); band(s, top, .06, z - .03, z + .03);
  s.paint(steel()); for (const q of [-1, 1]) { s.rod([d.x + q * .12, d.f + .85, z + .09], [d.x + q * .12, d.f + 1.45, z + .09], .014, 7); for (const y of [.9, 1.4]) s.bar([d.x + q * .12, d.f + y, z], [d.x + q * .12, d.f + y, z + .09], .014); }
  s.paint({ c: 0xd9d8d2, rough: .6 }); for (const q of [-1, 1]) for (let k = 0; k < 9; k++) plain(s, d.x + q * (.18 + k * .1) - .014, d.x + q * (.18 + k * .1) + .014, d.f + 1.52, d.f + 1.548, z + .005);
  s.at(d.x, d.b - .04, z / 2 - .05, () => { s.paint(BLACK); s.lathe([[.1, -.045], [.135, -.04], [.14, 0]], 16); s.paint({ c: 0xffe0b0, s: LAMP, glow: .24 }); s.lathe([[0, -.05], [.07, -.048], [.1, -.04]], 16); });
  for (const q of [-1, 1]) s.at(d.x + q * h, 0, -.55, () => folded(s, .74, d.f + .015, 3.58, q, LEAF), -q * Math.PI / 2);
}
const closed = (c: number, head = 3.15, glow = .45) => (s: Shape, d: Door) => { const z = -d.deep, h = d.h; if (s.lod) { s.paint(paintwork({ c, rough: .5 })); slab(s, [...shouldered(d.x, h, d.f - .1, d.b, 0)].reverse(), .01, .02); s.paint({ c: 0x3f3626, s: LAMP, glow: .05 }); plain(s, d.x - h * .62, d.x + h * .62, d.f + head - .22, d.b - .3, .045); return; } doors(s, d.x, h * 2, d.f - .02, d.f + head - .35, z, paintwork({ c, rough: .5 }),   .6); s.paint({ c: 0x3f3626, s: LAMP, glow: glow * .13, rough: .55 }); plain(s, d.x - h, d.x + h, d.f + head - .35, d.b, z - .01); s.paint(paintwork({ c, rough: .5 })); s.box(d.x, d.f + head - .38, z + .03, h * 2, .13, .1, ''); for (const e of [-.5, 0, .5]) s.box(d.x + e * h * 1.2, d.f + head - .3, z + .02, .04, d.b - d.f - head + .3, .05, 'u'); };
function little(s: Shape, d: Door) {
  const z = -d.deep, x = d.x; s.paint(STONE); plain(s, x - d.h, x + d.h, d.f - .3, d.b, z); if (s.lod) { s.paint(BLACK); plain(s, x - .72, x + .72, d.f, 3.0, z + .03); s.paint({ c: 0x1b1d20, rough: .15 }); plain(s, x - .42, x + .42, 3.35, 4.15, z + .03); return; }
  doors(s, x, 1.44, d.f - .02, 2.92, z + .01, BLACK); s.paint(TRIM); surround(s, arc(x, 1.44, d.f - .05, 3.0, .14), .1); s.at(0, 0, z + .02, () => { s.paint(TRIM); band(s, [...arc(x, 1.44, d.f - .05, 3.0, .14)], .12, 0, .09); band(s, arc(x, .84, 3.38, 4.18, 0), .1, 0, .08); s.box(x, 3.28, .07, 1.1, .1, .14, 'b'); });
  s.paint(glass({ c: 0x20262a })); plain(s, x - .42, x + .42, 3.38, 4.18, z + .025);
}
const DOORS: Door[] = [
  { x: bay(8), h: 1.22, b: 4.55, deep: 1, f: .62, draw: entrance }, { x: bay(8) - 3.65, h: 1.0, b: 4.35, deep: .2, f: .6, draw: little },
  { x: U(4.15), h: .98, b: 4.1, deep: .5, f: .14, draw: closed(0x15171a, 3.05) }];
const M: Face = { l: L, doors: DOORS, base: [0, 1, 2, 4, 5].flatMap(k => pair(bay(k))).concat([U(9.0), U(6.75), U(1.8)]), foot: [[bay(2) - BAY / 2 - .1, U(5.5)], [bay(5) - BAY / 2, bay(4) + BAY / 2 - .1], [U(2.85), L]], ground: x => .58 * (1 - x / L),
  wins: [...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap(k => [0, 1, 2, 3, 4, 5].flatMap(j => j === 0 && k > 7 ? [] : (j === 1 && k > 7 ? k === 8 ? [bay(8) - 1.55, bay(8) + .53] : [bay(8) - 3.7] : pair(bay(k))).map((x, i) => at(x, j, k * 2 + i, j === 1 ? { kind: ROOM[9 - k] } : j === 0 && (k === 3 || k === 6 || k === 7) ? { a: .35, m: 'dark', plain: true } : {})))), ...[1.72, 4.18, 6.64, 9.05].flatMap((u, i) => [0, 1, 2, 3, 4, 5].flatMap(j => j === 0 && i < 3 ? i === 1 ? [] : [at(U(i ? 6.75 : 1.8), 0, 40 + i, { w: .78, a: 1.95, b: 4.0, r: 0 })] : [at(U(u), j, 40 + i, j === 5 ? { r: .2 } : {})]))] };
const I2 = [1.55, 3.75], IP = [7.15, 11.12, 15.08], END = 19.9;
const I: Face = { l: W, base: [3.75, ...pair(IP[0]), ...pair(IP[2])], foot: [[0, 9.7], [12.7, 18.7], [21.1, W]], ground: x => .12 * x / W,
  doors: [{ x: IP[1], h: 1.28, b: 4.72, deep: .95, f: .5, draw: closed(0x33404a, 3.0, .6) }, { x: END, h: .8, b: 4.6, deep: .8, f: .36, draw: closed(0x33404a, 3.0, .3) }],
  wins: [...I2.flatMap((x, i) => [0, 1, 2, 3, 4, 5].map(j => at(x, j, 60 + i, j === 5 ? { r: .2 } : {}))), ...IP.flatMap((x, i) => [0, 1, 2, 3, 4, 5].flatMap(j => j === 0 && i === 1 ? [] : pair(x).map((v, q) => at(v, j, 70 + i * 2 + q, { kind: ROOM2[i] })))), ...[1, 2, 3, 4, 5].flatMap(j => (j === 2 || j === 3 ? pair(END) : [END]).map((x, q) => at(x, j, 80 + q, { kind: ROOM2[3] })))] };
const f1 = (f: Face, a: number, b: number) => f.wins.filter(w => w.j === 1 && w.x > a && w.x < b).map((w): P2 => [w.x, w.w]);
function front(s: Shape, f: Face) {
  const o = (w: Win) => { const t = S[w.j]; return { x: w.x, w: w.w, a: w.a ?? t.a, b: w.b ?? t.b, r: w.r ?? t.r }; };
  if (s.lod) { s.paint(STONE); plain(s, 0, f.l, -1.2, CORN); f.wins.forEach((w, k) => { const q = o(w); if (w.plain) { s.paint(BLACK); plain(s, w.x - w.w / 2, w.x + w.w / 2, q.a, q.b, .03); } else casement(s, q.x, q.w, q.a, q.b, q.r, 0, k * 7 + w.j, w.m!, w.kind); }); f.doors.forEach(d => d.draw(s, d)); s.paint(BLACK); for (const x of f.base) plain(s, x - .5, x + .5, f.ground(x), 1, .03); return; }
  S.forEach((t, j) => { const W_ = f.wins.filter(w => w.j === j).map(o), D = j ? [] : f.doors.map(d => shouldered(d.x, d.h, d.f - .02, d.b)); const low = W_.filter(w => w.a < t.y0), y0 = j ? t.y0 : -1.2; s.paint(STONE);
    pierced(s, [[0, y0], [f.l, y0], [f.l, t.y1], [0, t.y1]], [...W_.map(w => arc(w.x, w.w, low.includes(w) ? f.ground(w.x) + .06 : w.a, w.b, w.r)), ...(j ? [] : f.base.map(x => arc(x, .98, f.ground(x) + .08, 1.06, 0)))].concat(D), DEEP, undefined, { ao: .7 }); });
  f.wins.forEach((w, k) => {
    const q = o(w), p = arc(q.x, q.w, q.a, q.b, q.r), seed = k * 7 + w.j; if (w.plain) { doors(s, q.x, q.w, f.ground(q.x) + .06, 3.5, -DEEP, BLACK); s.paint({ c: 0x1b1d20, rough: .3 }); plain(s, q.x - q.w / 2, q.x + q.w / 2, 3.5, q.b, -DEEP); s.paint(TRIM); surround(s, arc(q.x, q.w, f.ground(q.x), q.b, q.r), .09); return; }
    casement(s, q.x, q.w, q.a, q.b, q.r, -DEEP + .02, seed, w.m!); s.paint(TRIM); w.j > 1 && w.j < 5 ? band(s, p, .1, 0, .055) : surround(s, p, w.j ? .09 : .08); sill(s, q.x, q.w, q.a, -DEEP + .04);
  });
  for (const x of f.base) { louvres(s, x, .98, f.ground(x) + .08, 1.06, -.2); }
  for (const [a, b] of f.foot) { const g = Math.min(f.ground(a), f.ground(b)) - .75, H = f.base.filter(x => x > a && x < b), z = .15; s.at(0, 0, z, () => { s.paint({ ...STONE, work: DROVED, soot: .34, c: 0x815846 }); pierced(s, [[a, g], [b, g], [b, 1.3], [a, 1.3]], H.map(x => arc(x, .98, f.ground(x) + .08, 1.06, 0)), z, undefined, { ao: .6 }); s.paint(DARK); for (const x of H) band(s, arc(x, .98, f.ground(x) + .08, 1.06, 0), .07, 0, .05); }); s.paint(DARK); s.quad([a, 1.3, z], [b, 1.3, z], [b, 1.55, 0], [a, 1.55, 0]); s.tri([a, 1.3, 0], [a, 1.3, z], [a, 1.55, 0]); s.tri([b, 1.3, z], [b, 1.3, 0], [b, 1.55, 0]); s.quad([a, g, 0], [a, g, z], [a, 1.3, z], [a, 1.3, 0]); s.quad([b, g, z], [b, g, 0], [b, 1.3, 0], [b, 1.3, z]); }
  for (const d of f.doors) {
    const p = shouldered(d.x, d.h, d.f - .02, d.b); s.paint({ ...TRIM, ao: .8, soot: .1, rain: 0 }); for (let k = 0; k < p.length - 1; k++) if (d.deep > DEEP) s.quad([...p[k], -DEEP], [...p[k], -d.deep], [...p[k + 1], -d.deep], [...p[k + 1], -DEEP]);
    s.paint(TRIM); surround(s, shouldered(d.x, d.h, f.ground(d.x) - .3, d.b), .13); d.draw(s, d); steps(s, d.x, d.h * 2, f.ground(d.x) + .03, d.f, .02, d.deep + .02);
  }
}
const token = (s: Shape, x: number, t: string) => { if (s.lod) return; s.paint(DARK); s.box(x, 18.75, .07, .72, .86, .14, 'bu'); s.paint(TRIM); s.box(x, 18.86, .1, .54, .64, .2, 'bu'); s.paint(DARK); write(s, t, x, 19, .2, .36, .05, .035); };
function rich(s: Shape, a: number, b: number, X: number[], T: number[], scr: number[], G: number[], text: string[]) {
  screen(s, scr, S[2].y0 + .32, 13.55, 17.45); if (s.lod < 2) {
    T.forEach((x, k) => token(s, x, text[k]));
    s.paint(TRIM); for (const x of X) { ledge(s, x - .8, x + .8, .1, 20.42, .34, .13); if (!s.lod) ledge(s, x - .88, x + .88, .2, 20.78, .36, .15); } if (!s.lod) for (const x of T) { ledge(s, x - .42, x + .42, .06, 20.05, .3, .1); s.box(x, 20.35, .06, .5, .9, .12, 'b'); }
  }
  s.paint(STONE); plain(s, a, b, CORN, 25.5); if (!s.lod) { s.paint(TRIM); const n = Math.round((b - a) / .56); for (let k = 0; k < n; k++) { const x = a + (k + .5) * (b - a) / n; for (const [y, h, o] of [[25.1, .34, .56], [24.8, .3, .4], [24.52, .28, .24]]) s.box(x, y, o / 2, .3, h, o, 'b'); } }
  s.paint(DARK); ledge(s, a, b, s.lod ? .4 : .5, 25.42, .48, .22); for (const g of G) gable(s, g, PTOP, 26.05);
}
function top(s: Shape, l: number, a: number, b: number, X: number[], endBay = false) {
  s.paint(TRIM); ledge(s, a, b, .06, CORN - .05, .85, .42); s.paint(STONE); const z = -.12; const H = X.flatMap(x => [x - .52, x + .52]).map(x => arc(x, .72, 26.45, 27.25, 0));
  s.at(0, 0, z, () => { if (s.lod) { s.paint(STONE); plain(s, a, b, CORN + .7, PARA); s.paint(BLACK); if (s.lod < 2) for (const h of H) plain(s, h[0][0], h[2][0], h[0][1], h[1][1], .03); } else { pierced(s, [[a, CORN + .7], [b, CORN + .7], [b, PARA], [a, PARA]], H, .35, glass({ c: 0x1d2225 })); s.paint(TRIM); for (const x of X) { s.box(x, 26.1, .06, 2.2, .16, .12, 'b'); for (const q of [-1.04, 0, 1.04]) s.box(x + q, 26.26, .05, .16, 1.15, .1, 'bu'); } } s.paint(DARK); if (s.lod < 2) ledge(s, a, b, .05, PARA - .32, .32, .15); });
  if (endBay) { const e = 17.4; s.paint(TRIM); if (!s.lod) for (let k = 0; k < 9; k++) s.box(e + .3 + k * .59, CORN - .3, .2, .28, .55, .4, 'b'); s.paint(DARK); ledge(s, e, l, .4, CORN + .24, .5, .24); }
}
function bitsM(s: Shape) {
  const pipe = (x: number, y0: number, y1: number, z = .1, r = .05, c = 0x5d4037) => { s.paint(iron({ c })); s.rod([x, y0, z], [x, y1, z], r, 7); for (let y = y0 + .6; y < y1; y += 1.9) s.box(x, y, z * .6, r * 3.4, .07, z * 1.2, 'b'); };
  pipe(U(PAV), .3, 24.5); pipe(bay(3) + BAY / 2, .4, 24.5); pipe(bay(7) + BAY / 2, .5, 24.5); s.paint(DARK); s.box(U(PAV), 24.1, .14, .34, .36, .26);
  const c0 = U(8.35), c1 = U(.45); s.paint(DARK); ledge(s, c0 + .15, c1 - .15, .62, 4.72, .36, .2); s.paint(plainStone(blond({ c: 0x6c6d47, soot: .5 }))); const y = 5.09; s.quad([c0, y, .8], [c1, y, .8], [c1 - .3, y + .3, 0], [c0 + .3, y + .3, 0]); s.tri([c0, y, 0], [c0, y, .8], [c0 + .3, y + .3, 0]); s.tri([c1, y, .8], [c1, y, 0], [c1 - .3, y + .3, 0]);
  s.paint(TRIM); for (const u of [.95, 2.78, 5.6, 7.75]) stepped(s, U(u), 4.72, 1.95, .72, .36); for (const u of [2.78, 5.6]) { const x = U(u), p = arc(x, .74, y - .16, y + .62, .36); s.paint(DARK); slab(s, [...p].reverse(), .5, .24); s.paint(TRIM); band(s, p, .09, .48, .82); star(s, x, y + .24, .745, .24); }
  const d = bay(8); const t = 'THE GARMENT FACTORY'; s.paint({ ...TRIM, c: 0x6a4537, soot: 0, rain: 0 }); letters(s, t, d + .014, 4.835, .004, .27, .05, 0); s.paint(paintwork({ c: 0x17191b, rough: .45 })); letters(s, t, d, 4.87, .035, .27, .048, .03);
  s.paint(iron({ c: 0x7c8083, rough: .5, metal: .35, rain: .12 })); four(s, d + 2.1, 6.02, .07, 1.8, .15);
  const b = d + 2.08; s.paint(BLACK); s.box(b, 1.62, .04, 1.3, 1.36, .06, 'b'); s.paint({ c: 0xeceae4, rough: .5 }); scissors(s, b, 2.62, .075, .74, true); for (const [q, y, h, t] of [['THE', 2.3, .13, .024], ['GARMENT', 2.11, .13, .024], ['FACTORY', 1.92, .13, .024], ['10 MONTROSE STREET', 1.71, .035, .006]] as const) write(s, q, b, y, .073, h, t, 0);
  const sign = (x: number, y: number, w: number, h: number, c: number, line: [string, number, number, number][]) => { s.paint(paintwork({ c })); s.box(x, y, .03, w, h, .03, 'b'); s.paint({ c: 0x24282c, rough: .5 }); for (const [q, dy, hh, tt] of line) write(s, q, x, y + dy, .047, hh, tt, 0); };
  sign(d - 1.95, 2.5, .36, .22, 0xd9c23a, [['P', .06, .1, .016]]); sign(d - 1.95, 2.2, .36, .28, 0xe4e3dd, [['NO PARKING', .16, .032, .006], ['KEEP CLEAR', .08, .032, .006]]); sign(bay(0) + BAY / 2 + .12, 2.45, .24, .24, 0xd9c23a, [['P', .1, .1, .016]]); sign(bay(0) + BAY / 2 + .12, 2.05, .24, .38, 0xd9d8d2, [['8AM - 6PM', .26, .022, .004], ['MON - SAT', .19, .022, .004], ['PAY AT METER', .11, .018, .003]]);
  sign(U(5.78), 2.14, .34, .15, 0xe4e3dd, [['NO LOADING', .085, .032, .006], ['AT ANY TIME', .035, .032, .006]]); s.paint(paintwork({ c: 0xb03028 })); s.box(bay(9) - BAY / 2 + .28, 3.7, .06, .24, .3, .12, 'b');
  sign(U(.62), 5.72, 1.02, .52, 0xdcdad2, [['MONTROSE', .335, .11, .018], ['STREET', .175, .11, .018], ['MERCHANT CITY', .06, .055, .009]]); s.paint(paintwork({ c: 0xa3a5a2 })); s.box(U(.55), 2.5, .1, .3, .26, .18, 'b'); pipe(U(.6), .1, 2.5, .05, .025, 0x8f918e); pipe(U(.48), .1, 2.5, .05, .025, 0x8f918e); pipe(U(.5), 2.76, 9, .03, .012, 0x3b3532);
  lampArm(s, U(PAV + 1), 9.9); stains(s, M, [[U(10.75), .9, .8, .36], [U(10.6), 1.6, .95, .3], [bay(4) - .2, 13.0, 1.3, .3], [bay(6) + .9, 17.0, 1.2, .3], [bay(2), 9.0, 1.4, .27]]);
}
const lampArm = (s: Shape, x: number, y: number) => { s.paint(iron({ c: 0x6e7376 })); s.box(x, y - .25, .05, .14, .5, .1, 'b'); s.rod([x, y, .08], [x, y + .35, .9], .03, 7); s.paint(iron({ c: 0x8a8f92 })); s.box(x, y + .3, 1.2, .24, .12, .62, ''); s.paint({ c: 0xfff0d6, s: LAMP, glow: .9 }); s.box(x, y + .285, 1.22, .18, .02, .44, ''); };
function stains(s: Shape, f: Face, P: [number, number, number, number][]) { P.forEach(([x, y, w, h], k) => { s.paint({ ...STONE, c: k % 2 ? 0x9f7360 : 0x865a47, soot: 0, vary: .1, win: [w, h] }); s.box(x, y, .006, w, h, .012, 'b'); }); s.paint({ c: 0xc9c5b8, rough: .95 }); for (let k = 0; k < f.l * 1.1; k++) { const x = f.l * ((k * .618 + .13) % 1), y = [9.72, 25.6][k % 2]; if (k % 3) continue; const w = .02 + (k % 5) * .008, d = .08 + (k % 4) * .05; s.quad([x - w, y - d, .17], [x + w, y - d - .02, .17], [x + w * 1.4, y, .17], [x - w * 1.3, y, .17]); } }
export const garmentFactory = landmark({
  name: 'The Garment Factory', ll: [55.859855, -4.245509], facing: 282.7, r: 34, h: 38.6, near: 130, land: 36, y: 11.17, takes: [{ ll: [55.859855, -4.245509], r: 9, note: 'the stock building of the Garment Factory' }], look: [bay(8) - 22.8, 14.1],
  build(s) {
    const [a, b, c, d, e, f] = R;
    let g = .62; for (let x = -1.4; x < 1.5; x += .7) for (let z = 13.2; z > 8.6; z -= .8) g = Math.max(g, s.ground(DOORS[0].x + a[0] + x, z) + .04); DOORS[0].f = Math.min(1.1, g);
    if (s.lod > 1) {
      far(s, [a, b, c], .2, CORN, 2, 4.05, STONE, [.5, .56], .35); s.paint(brick()); s.prism([c, d, e, f, a, b], -1, PARA, { top: false }); s.paint(STONE); s.prism(offset(R, -.02), CORN, PARA, { top: false }); s.paint(slate()); s.flat(R, PARA - .2);
      s.paint(TRIM); along(s, a, b, () => { ledge(s, 0, L, .05, CORN, .8, .4); s.box(U(PAV / 2), 25.4, 0, PAV, PTOP - 25.4 + .6, .8, 'u'); for (const u of [1.95, 8.9]) gable(s, U(u), PTOP, 26); }); along(s, b, c, () => { ledge(s, 0, W, .05, CORN, .8, .4); gable(s, 2.75, PTOP, 26); }); roofs(s); return;
    }
    along(s, a, b, () => { front(s, M); top(s, L, 0, L - PAV, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(bay)); rich(s, L - PAV, L, [1.72, 4.18, 6.64, 9.05].map(U), [.42, 2.95, 5.41, 7.85, 10.02].map(U), [7.85, 5.41, 2.95].map(U), [8.9, 1.95].map(U), ['A', 'C', '98', 'W', 'J']); parapet(s, U(PAV), L);
      s.paint(DARK); strings(s, 0, L); if (s.lod) { ledge(s, U(8.35), U(.45), .7, 4.72, .5, .15); s.paint(BLACK); s.box(bay(8) + 2.08, 1.62, .04, 1.3, 1.36, .06, 'b'); s.paint({ c: 0x6c7073, rough: .5 }); four(s, bay(8) + 2.1, 6.02, .05, 1.8, .17); return; }
      const x = U(5.42); s.paint(STONE); slab(s, [[x - 1, PTOP], [x + 1, PTOP], [x + 1, PTOP + .35], [x, PTOP + 1.25], [x - 1, PTOP + .35]], -.35, .4); s.paint(DARK); band(s, [[x - 1, PTOP + .3], [x, PTOP + 1.2], [x + 1, PTOP + .3]], .12, -.4, .14); s.paint(TRIM); star(s, x, PTOP + .5, .06, .34); bitsM(s);
      ROOM.forEach((k, i) => room(s, i * BAY + .06, (i + 1) * BAY - .04, 5.05, 8.85, -DEEP - .12, 4.9, k, i)); const c0 = U(PAV) + .1, z = -DEEP - .1; room(s, c0, L - .42, 5.05, 8.85, z, 4.9, 0, 12, true); inner(s, c0, L - .42, f1(M, c0, L), 5.05, S[1].a, S[1].b, 8.85, z); });
    along(s, b, c, () => { front(s, I); top(s, W, PAV2, W, [...IP, END], true); rich(s, 0, PAV2, I2, [.42, 2.65, 4.88], [.55, 2.65, 4.78], [2.75], ['C', '18', 'W']); parapet(s, 0, PAV2); s.paint(DARK); strings(s, 0, W); if (s.lod) return;
      ROOM2.forEach((k, i) => room(s, CUT2[i], CUT2[i + 1] - .08, 5.07, 8.83, -DEEP - .12, 4.4, k, 20 + i)); inner(s, .42, 5.4, f1(I, 0, 5.4), 5.05, S[1].a, S[1].b, 8.85, -DEEP - .1);
      for (const x of [END - .85, END + .85]) { s.paint(TRIM); stepped(s, x, 9.2, .95, .4, .3); } s.paint(iron({ c: 0x5d4037 })); for (const x of [PAV2 + .12, W - .25]) s.rod([x, .1, .1], [x, 24.4, .1], .05, 7);
      s.paint(paintwork({ c: 0xdcdad2 })); s.box(.62, 4.72, .03, .86, .4, .03, 'b'); s.paint({ c: 0x24282c, rough: .5 }); write(s, 'INGRAM', .62, 4.95, .047, .1, .016); write(s, 'STREET', .62, 4.78, .047, .1, .016); s.paint(paintwork({ c: 0xe4e2da })); s.box(17.6, 3.15, .08, .2, .28, .16, 'b'); s.paint(paintwork({ c: 0xb03028 })); s.box(17.6, 3.43, .08, .2, .06, .16, 'b'); lampArm(s, .9, 9.95); stains(s, I, [[5.0, 5.2, .7, .3], [5.35, 5.5, .8, .3], [9.4, 13, 1.1, .3], [13.2, 20.9, 1.2, .3]]); });
    const back = (p: P2, q: P2, n: number, y0 = -1) => along(s, p, q, l => { s.paint(brick({ c: 0x7a4b3e, soot: .4 })); plain(s, 0, l, y0, PARA); if (!n) return; for (let k = 0; k < n; k++) S.forEach((t, j) => { if (t.a < y0) return; const x = (k + .5) * l / n; for (const v of [x - .7, x + .7]) { casement(s, v, 1.05, t.a, t.b - .2, 0, .02, k * 11 + j, mood(k + 90, j, .25)); if (!s.lod) { s.paint(TRIM); s.box(v, t.b - .2, .05, 1.35, .26, .1, 'b'); s.box(v, t.a - .15, .06, 1.25, .15, .12, 'b'); } } }); });
    back(c, d, 7); back(d, e, 2); back(e, f, 2); back(f, a, 0); roofs(s);
    if (!s.lod) { s.fence(a, b, .35, .8); s.fence(b, c, .35, .8); }
  }
});
const strings = (s: Shape, a: number, b: number) => { mould(s, [[a, 0], [b, 0]], S[2].y0 - .18, s.lod ? [[0, 0], [.2, .2], [.2, .4], [0, .45]] : [[0, 0], [.05, .02], [.05, .1], [.12, .16], [.2, .2], [.24, .3], [.24, .38]], false); if (s.lod) return; s.paint(lead({ c: 0x8b9094 })); mould(s, [[a, 0], [b, 0]], S[2].y0 - .18, [[.24, .38], [.26, .385], [.26, .42], [0, .5]], false); };
const parapet = (s: Shape, a: number, b: number) => { s.paint(STONE); s.at(0, 0, -.04, () => plain(s, a, b, 25.3, PTOP)); s.paint(DARK); s.box((a + b) / 2, PTOP - .02, -.2, b - a, .14, .5, ''); };
function roofs(s: Shape) {
  if (s.lod < 2) lid(s, R, ROOF, PARA - .02, .35, DARK, lead({ c: 0x6d7275 })); const x0 = -22.3, n = 10;
  for (let k = 0; k < n; k++) { const x = x0 + (k + .5) * BAY, h = 1.75, z0 = -6.9, z1 = 12.6, w = BAY / 2 - .12, y = ROOF + .15; s.paint(slate()); s.quad([x + w, y, z1], [x + w, y, z0], [x, y + h, z0 + 1], [x, y + h, z1 - 1]); s.tri([x - w, y, z1], [x + w, y, z1], [x, y + h, z1 - 1]); s.tri([x + w, y, z0], [x - w, y, z0], [x, y + h, z0 + 1]); s.quad([x - w, y, z0], [x - w, y, z1], [x, y + h, z1 - 1], [x, y + h, z0 + 1]); if (s.lod > 1) continue;
    const g = (t: number, z: number): [number, number, number] => [x - w + w * t - .05, y + h * t + .06, z]; for (let q = 0, m = s.lod ? 1 : 6; q < m; q++) { const p = z0 + 2 + q * (z1 - z0 - 4) / m, r = p + (z1 - z0 - 4) / m - .12; s.paint({ ...glass({ c: 0x39444a }), glow: 0 }); s.quad(g(.14, p), g(.14, r), g(.86, r), g(.86, p)); if (!s.lod) { s.paint(lead()); s.bar(g(.12, r + .06), g(.88, r + .06), .07, .07); } } s.paint(lead()); s.rod([x, y + h, z0 + 1], [x, y + h, z1 - 1], .09, 5); if (!s.lod && k % 3 === 1) { s.paint(steel({ c: 0x9a9d9e })); s.at(x + .9, y + .7, 4 - k, () => s.lathe([[.16, 0], [.16, .8], [.32, .85], [.34, 1.05], [.1, 1.2], [0, 1.2]], 10)); } }
  const F = 13.68, P = PTOP + .1; s.paint(slate({ c: 0x43474d })); for (const u of [1.95, 8.9]) roof(s, 28.4 - u - 1.55, 28.4 - u + 1.55, F - 5.2, F, P, 2.65, 1.5); s.at(28.1, 0, 11.35, () => roof(s, -1.55, 1.55, -5, -.3, P, 2.6, 1.5), Math.PI / 2 + .053); roof(s, 18.3, 28, 5, F - .5, P - .3, 1.5, 3, 3);
  s.paint(STONE); for (const [u, z, w] of [[4.05, 13.2, .78], [6.85, 13.2, .78]] as const) { stack(s, 28.4 - u, 26.5, z, w, 1.1, 4.55, 0); if (!s.lod) { s.box(28.4 - u, 29.6, z, w + .16, .18, 1.26, ''); s.box(28.4 - u, 30.7, z, w + .12, .12, 1.22, ''); } } s.paint(STONE); stack(s, 27.35, 26.5, 7.3, 1.2, 1.3, 4.7, 0);
  s.paint(brick({ c: 0x6d4439 })); s.box(-18.6, ROOF, -3.6, 5.2, 4, 5); s.paint(lead()); s.box(-18.6, ROOF + 4, -3.6, 5.5, .16, 5.3, ''); s.paint(steel({ c: 0x8c9092 })); s.rod([-21.2, ROOF, -4.7], [-21.2, 38.3, -4.7], s.lod > 1 ? .22 : .16, 7); if (s.lod) return;
  s.box(-14, ROOF, -5.6, 2.2, 1.7, 1.4); s.paint({ c: 0x2a2d2f, rough: .8 }); s.at(-14, ROOF + 1.71, -5.6, () => s.lathe([[.5, 0], [.5, .08], [0, .05]], 14)); s.paint(steel({ c: 0x9ea2a4 })); s.box(-10.6, ROOF, -6.2, 1.5, 1.4, .9); for (let k = 0; k < 4; k++) { s.rod([-17 + k * .5, ROOF + 4.1, -2], [-17 + k * .5, ROOF + 5.6 + k % 2, -2], .025, 5); s.box(-17 + k * .5, ROOF + 5 + k % 2 * .7, -1.95, .16, .7, .08, ''); }
  s.paint(iron({ c: 0x767b7d })); for (const h of [.55, 1.05]) s.rod([-22.4, PARA + h, 13.4], [16.5, PARA + h, 13.4], .022, 5); for (let x = -22.4; x < 17; x += 2.43) s.rod([x, PARA - .1, 13.4], [x, PARA + 1.05, 13.4], .022, 5);
}
