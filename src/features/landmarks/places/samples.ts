import { landmark, rect, type Paint, type Shape } from '../kit'; import * as P from '../parts'; import { write } from '../parts'; import * as paints from '../paints';
const own: [string, Paint][] = Object.entries(paints).filter(([k]) => k !== 'plainStone').map(([k, f]) => [k, (f as () => Paint)()]), all: [string, Paint][] = [...own, ['red rustic', paints.red({ work: 3, win: [.9, .4] })], ['blond picked', paints.blond({ work: 5 })], ['bright copper', paints.copper({ c: 0x8a5a3c, rain: 0, metal: .8, rough: .35 })], ['pink dull', paints.pinkGranite({ work: 0, rough: .75 })]], N = Math.ceil(all.length / 2);
export const samples = landmark({
  name: 'Samples', ll: [55.8614, -4.2512], facing: 180, r: N * .75, h: 6.4,
  build(s: Shape) {
    all.forEach(([name, p], k) => { const x = (k % N - (N - 1) / 2) * 1.4, up = k < N ? 0 : 3, z = k < N ? 0 : -.8; s.paint({ c: 0x55585a, rough: .9 }); if (up) s.box(x, 0, z, 1.4, up, .5); s.paint(p); s.box(x, up, z, 1.2, 2.4, .3); if (!s.lod) { s.at(x, up + 2.4, z, () => s.lathe([[.1, 0], [.21, .1], [.24, .22], [.21, .34], [.1, .44], [0, .46]], 28, { soft: 80 })); s.paint({ c: 0xf2f2ee, rough: .6 }); write(s, name, x, up + 2.12, z + .152, .085, .013); } });
  }
});
const { blond, bronze, copper, glass, gilt, iron, lead, plainStone, red, slate, stained, step } = paints, STONE = plainStone(blond()), wall = (s: Shape, H: P.Hole[] = [], h = 5) => { s.paint(blond()); P.punched(s, -1.9, 1.9, 0, h, H); };
const shelf: [string, (s: Shape) => void][] = [
  ['dome', s => { s.paint(STONE); s.box(0, 0, 0, 3.6, 2, 3.6); s.paint(copper()); P.dome(s, 2, 1.7, 1.9, 16); s.paint(gilt()); P.finial(s, 0, 3.85, 0, 1.6, 'vane'); }],
  ['spire', s => { s.paint(STONE); s.box(0, 0, 0, 2.6, 1.2, 2.6); s.paint(blond({ soot: .5 })); P.spire(s, 1.2, 1.3, 5.6, 8, 7); s.paint(iron()); P.finial(s, 0, 6.6, 0, 1.2, 'cross'); }],
  ['tracery', s => { const out: [number, number][] = [[-1.9, 0], [1.9, 0], [1.9, 6], [-1.9, 6]]; s.paint(red()); P.pierced(s, out, [P.hole(0, 1.25, .8, 2.9)], .5, stained({ glow: .8 })); s.paint(plainStone(red())); P.tracery(s, 0, 1.25, .8, 2.9, -.22, 3); }],
  ['rose', s => { s.paint(red()); P.pierced(s, [[-1.9, 0], [1.9, 0], [1.9, 6], [-1.9, 6]], [P.disc(0, 3.2, 1.6)], .5, stained({ glow: .8 })); s.paint(plainStone(red())); P.rose(s, 0, 3.2, 1.6, -.2, 12); }],
  ['sash trim hood', s => { const h = { x: 0, w: 1.3, a: 1, b: 3.6, d: .3 }; wall(s, [h]); P.sash(s, 0, 1.3, 1, 3.6, -.28, 2, 3, { frame: paints.paintwork(), lit: 1, glow: .6 }); s.paint(STONE); P.trim(s, h, .2, .08); P.hood(s, 0, 3.95, 1.9, .4, .35, true); }],
  ['dial', s => { wall(s); P.dial(s, 0, 3, .05, 1.1); }], ['saltire', s => { P.pole(s, -1.4, 0, 0, 5.6, .06); P.saltire(s, -1.34, 5.4, 0, 2.6, 1.6); }], ['column', s => { s.paint(STONE); P.column(s, 0, 0, 0, .42, 5); }],
  ['ionic', s => { s.paint(STONE); P.ionic(s, .42, 5); }], ['corinthian', s => P.corinthian(s, .42, 5, STONE, STONE)], ['statue', s => P.statue(s, 0, 0, 0, { w: 1.5, h: 2.6, fig: 2.4, stone: paints.greyGranite(), bronze: bronze() })],
  ['rider', s => { s.paint(paints.greyGranite()); s.box(0, 0, 0, 1.5, 2, 3); s.paint(bronze()); s.at(0, 2, 0, () => P.rider(s, false), .6); }], ['beast', s => { s.paint(STONE); s.box(0, 0, 0, 1.3, 1.2, 2.8); s.at(0, 1.2, 0, () => P.beast(s, false, true), .5); }], ['urn', s => { s.paint(STONE); s.box(0, 0, 0, 1, 2, 1); s.at(0, 2, 0, () => P.urn(s, 1.8)); }],
  ['stack', s => { s.paint(blond({ soot: .6 })); P.stack(s, 0, 0, 0, 2.8, .8, 2.6, 6); }], ['lamp post', s => { P.lampPost(s, -.7, 0, 0, 4.2, iron()); P.lampPost(s, .8, 0, 0, 4.6, iron({ c: 0x1f3a2e }), 3); }], ['flight handrail', s => { P.flight(s, [0, 1.6], [0, 0], 1.3, 6, { rise: 1, step: step(), side: STONE }); }],
  ['irons rail', s => { P.irons(s, [[-1.8, 1], [1.8, 1]], 0, 1.1, .12, iron()); s.paint(STONE); P.rail(s, [-1.8, -.2], [1.8, -.2], 1.6, 1); s.box(0, 0, -.2, 3.8, 1.6, .5); }], ['hip lid', s => { s.paint(blond()); s.box(0, 0, 0, 3.4, 2, 3); s.paint(slate()); P.roof(s, -1.8, 1.8, -1.6, 1.6, 2, 1.7, 1.2, 1.2); s.paint(lead()); s.rod([0, 3.7, -.4], [0, 3.7, .4], .08, 6); }], ['cornice quoins', s => { s.paint(blond()); s.box(0, 0, 0, 3, 4, 2); s.paint(STONE); P.cornice(s, rect(3, 2), 3.6, .7, .5); P.dentils(s, P.offset(rect(3, 2), .02), 3.55, .12, .14, .18, .28); s.at(0, 0, 1, () => { for (const q of [-1, 1]) P.quoins(s, q * 1.5, 0, 3.5, -q); }); }],
  ['pinnacle buttress', s => { s.paint(red()); s.box(0, 0, -.6, 3.6, 5, .6); s.paint(plainStone(red())); P.pinnacle(s, 0, 5, -.4, .7, 2.6); }], ['glass', s => { s.paint(glass({ glow: .4 })); s.box(0, 0, 0, 3, 4, .2); }]
];
export const pieces = landmark({
  name: 'Pieces', ll: [55.8606, -4.2512], facing: 180, r: 27, h: 8.5, look: [0, 7],
  build(s) { if (s.lod > 1) { s.paint(blond()); s.box(0, 0, 3.5, 46, 4, 8); return; } shelf.forEach(([name, f], k) => { const n = shelf.length / 2, x = (k % n - (n - 1) / 2) * 4.4, z = k < n ? 0 : 7, y = 0; s.at(x, y, z, () => f(s)); if (!s.lod) { s.paint({ c: 0x2c2d2f }); s.box(x, 0, z + 2.4, 2.2, .32, .1); s.paint({ c: 0xf2f2ee }); write(s, name, x, .1, z + 2.452, .13, .02); } }); }
});
