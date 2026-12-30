/** EXAMPLE, never shown in the game (only with ?lm=example): a small banking hall of about 1870 that does not exist, to show how a landmark is made. 12 x 9 m, blond stone, four columns, slate roof, a clock in the gable.
 *  A real file says here what the place is, its size, and where outline, heights and looks come from (OpenStreetMap, laser survey, which open photographs), and what is guessed. */
import { landmark, rect, RUSTIC, type P2, type Shape } from '../kit';
import { column, cornice, dentils, dial, finial, flight, hood, irons, lampPost, lid, offset, punched, quoins, roof, sash, stack, trim, write, type Hole } from '../parts';
import { black, blond, bronze, iron, lead, paintwork, plainStone, slate, step, wood } from '../paints';
const W = 12, D = 9, FLOOR = .75, EAVE = 7.2, WALL = blond(), TRIM = plainStone(blond()), BASE = blond({ work: RUSTIC, win: [1, .4], soot: .35 }), ring = rect(W, D), F = D / 2;
const lit = (s: Shape, h: Hole, z: number, k: number) => sash(s, h.x, h.w, h.a, h.b, z, k, 3, { frame: paintwork(), lit: .6, mirror: .2, glow: .6 });
/** One side, l metres long, drawn in its own plane: windows on the long axis, plain at the back. */
function side(s: Shape, l: number, k: number) {
  const n = k === 0 ? [] : k === 2 ? [-3, 3] : [-2.4, 0, 2.4], H: Hole[] = n.map(x => ({ x, w: 1.15, a: FLOOR + 1, b: FLOOR + 3.6, d: .28 })), door: Hole[] = k ? [] : [{ x: 0, w: 1.7, a: FLOOR, b: FLOOR + 3.3, d: .5, p: wood({ c: 0x20372c }) }, ...[-3.9, 3.9].map(x => ({ x, w: 1.2, a: FLOOR + 1, b: FLOOR + 3.6, d: .28 }))];
  const all = [...H, ...door].sort((a, b) => a.x - b.x); s.paint(BASE); punched(s, -l / 2, l / 2, -.6, FLOOR, []); s.paint(k === 2 ? black() : WALL); punched(s, -l / 2, l / 2, FLOOR, EAVE, all);
  if (s.lod > 1) return; all.forEach((h, q) => { if (h.p) return; lit(s, h, s.lod ? .02 : -.26, q + k * 7); s.paint(TRIM); trim(s, h, .18, .07); if (k !== 2) hood(s, h.x, h.b + .32, h.w + .5, .3, .3, q % 2 === 0); });
  s.paint(TRIM); for (const q of [-1, 1]) quoins(s, q * l / 2, FLOOR, EAVE, -q, .4, .55);
}
export const example = landmark({
  name: 'Example', ll: [55.8612, -4.25], facing: 180, r: 10, h: 12.5, near: 120, takes: [{ ll: [55.8612, -4.25], r: 8, note: 'the stock building that stood here' }],
  clocks: [{ x: 0, y: 8.75, z: F + .5, out: .15, yaw: [0], r: .5 }], look: [0, F],
  build(s) {
    // the shape on the skyline: a box, a roof
    if (s.lod > 1) { s.paint(WALL); s.prism(ring, -.6, EAVE, { top: false }); s.paint(slate()); roof(s, -W / 2, W / 2, -F, F + .5, EAVE, 2.6); s.paint(WALL); s.tri([-W / 2, EAVE, F + .5], [W / 2, EAVE, F + .5], [0, EAVE + 2.6, F + .5]); return; }
    // walls: along() would start at the left corner, here each side is drawn from its middle
    ring.forEach((a, k) => { const b = ring[(k + 1) % 4], m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; s.at(m[0], 0, m[1], () => side(s, Math.hypot(b[0] - a[0], b[1] - a[1]), k), Math.atan2(a[1] - b[1], b[0] - a[0])); });
    // string course, cornice with dentils, lead gutter behind it
    s.paint(TRIM); cornice(s, ring, FLOOR - .1, .16, .1); cornice(s, ring, EAVE - .5, .62, .5); if (!s.lod) dentils(s, offset(ring, .02), EAVE - .5, .13, .15, .2, .3); lid(s, offset(ring, .3), EAVE + .02, EAVE + .125, .3, lead(), lead());
    s.paint(slate()); roof(s, -W / 2, W / 2, -F, F, EAVE + .1, 2.7); s.paint(WALL); s.tri([W / 2, EAVE + .1, -F], [-W / 2, EAVE + .1, -F], [0, EAVE + 2.8, -F]); s.paint(lead()); s.rod([0, EAVE + 2.82, -F], [0, EAVE + 2.82, F], .09, 6); s.paint(TRIM); for (const q of [-3.4, 3.4]) stack(s, q, EAVE + .9, -2, .8, 1.7, 2.4, 1);
    // the gable with its clock, on four columns
    s.at(0, 0, F, () => {
      s.paint(TRIM); s.tri([-W / 2 - .3, EAVE + .1, .5], [W / 2 + .3, EAVE + .1, .5], [0, EAVE + 2.95, .5]); for (const q of [-1, 1]) s.bar([q * (W / 2 + .45), EAVE + .16, .3], [0, EAVE + 3.02, .3], .8, .22, [0, 1, 0], true); dial(s, 0, 8.75, .52, .5); s.paint(TRIM); finial(s, 0, EAVE + 3.05, .4, 1.6, 'ball');
      s.paint(TRIM); s.box(0, EAVE - .95, .35, 7.4, .46, .9, ''); for (const x of [-3.1, -1.35, 1.35, 3.1]) column(s, x, FLOOR, .5, .24, EAVE - .95 - FLOOR); s.paint(bronze()); write(s, 'EXAMPLE', 0, EAVE - .85, .8, .26, .045, .02);
      s.paint(BASE); s.box(0, -.6, .55, 7.6, .6 + FLOOR, 1.1); for (const x of [-3.1, -1.35, 1.35, 3.1]) if (!s.lod) s.solid(x, F + .5, .3);
    });
    // what follows the ground: steps, a railing, two lamps
    flight(s, [0, F + 3], [0, F + 1.1], 1.5, 5, { rise: FLOOR - s.ground(0, F + 3), step: step(), side: TRIM }); for (const q of [-1, 1]) { irons(s, [[q * 2.2, F + 1.7], [q * 5.8, F + 1.7]], s.ground(q * 4, F + 1.7), 1.05, .13, iron()); lampPost(s, q * 6.4, s.ground(q * 6.4, F + 2.4), F + 2.4, 3.6, iron({ c: 0x1f3a2e })); }
    if (!s.lod) s.fence([-W / 2, F], [W / 2, F], .3);
  }
});
