import { Kit } from './kit'; import { CELL } from './atlas'; import { arc, ngon, shape, rect, foot, sticker, panel, GALV, GREY, BLACK, IRON, WHITE, RED, AMBER, type P3 } from './parts';
function led(k: Kit, y: number, z: number) {
  k.paint(0x767d80, { rough: .5, metal: .35 }); if (k.q > 1) { k.box(0, y, z, .3, .1, .62, 0); } else k.at(0, y, z, () => { k.box(0, .01, 0, .34, .07, .6, .03); k.box(0, .05, -.1, .22, .05, .34, .02); if (!k.q) k.paint(0x555c5f).cyl(0, .06, -.14, .04, .06, 9); }, 0, -.07);
  k.paint(0xdfe4e2, { rough: .2, glow: 30 }).quad([-.13, y - .03, z + .24], [-.13, y - .03, z - .16], [.13, y - .03, z - .16], [.13, y - .03, z + .24]);
}
export function lampLed(k: Kit) {
  k.paint(GALV, { rough: .48, metal: .72 }); if (k.q > 1) { k.lathe([[.1, 0], [.05, 9.9]], 7); k.tube([[0, 9.9, 0], [0, 10.05, .9]], .035, 5); led(k, 10.05, 1.15); return; }
  foot(k, .095, .08); k.lathe([[.097, .06], [.095, 1.25], [.084, 1.3], [.048, 9.85], [.052, 9.87], [0, 9.9]], 14); k.tube(arc(k.q ? 2 : 6, t => [0, 9.62 + .46 * Math.sin(t * 1.5), t * .95]), .03, 8);
  if (!k.q) { k.paint(0x70767a, { rough: .55, metal: .72 }).box(0, .75, .09, .1, .5, .016, .006); k.paint(0x2c3033).box(0, .52, .1, .016, .016, .006, 0); k.box(0, .98, .1, .016, .016, .006, 0); k.paint(WHITE, { rough: .5 }).box(0, 2.05, .083, .075, .11, .004, 0); }
  sticker(k, 1.55, .083, GALV, .3); sticker(k, 2.6, .078, GALV, 3.6); led(k, 10.06, 1.2);
}
export function lampSodium(k: Kit) {
  k.paint(0x7b8082, { rough: .6, metal: .4 }); if (k.q > 1) { k.lathe([[.085, 0], [.045, 5.9]], 7); k.tube([[0, 5.9, 0], [0, 6.2, .5]], .035, 5); k.paint(0xd58a34, { rough: .2, glow: 31 }).box(0, 6.14, .75, .26, .14, .5, 0); return; }
  foot(k, .085, .08); k.lathe([[.088, .06], [.084, 1.1], [.062, 1.16], [.045, 5.7], [0, 5.72]], 12); k.tube(arc(k.q ? 3 : 8, t => [0, 5.6 + .66 * Math.sin(t * 1.75), t * .62]), .03, 8);
  k.paint(0x6b7173, { rough: .55, metal: .35 }).at(0, 6.22, .84, () => { k.box(0, .02, 0, .3, .1, .52, .045); k.paint(0x3c4143).cyl(0, .06, -.14, .045, .06, 8); }, 0, .1);
  k.paint(0xc98b46, { rough: .18, glow: 31 }).at(0, 6.14, .88, () => k.sheet((u, v) => { const a = u * Math.PI * 2, r = 1 - v * v * .75; return [Math.cos(a) * .12 * r, -v * .1, Math.sin(a) * .2 * r]; }, k.q ? 8 : 16, 3, false));
  if (!k.q) { k.paint(0x6b7173).box(0, .68, .085, .095, .42, .015, .005); } sticker(k, 1.5, .06, 0x7b8082, 2.4);
}
function lantern(k: Kit, x: number, y: number, z: number) {
  k.at(x, y, z, () => {
    const iron = () => k.paint(BLACK, { rough: .45, metal: .3 }); k.paint(0xd9b478, { rough: .15, glow: 31 }); k.lathe([[.11, .04], [.2, .5]], 4, { sides: 4 }); iron(); k.lathe([[.04, -.06], [.09, -.02], [.125, .02], [.115, .05], [0, .05]], 4, { sides: 4 }); k.lathe([[.235, .49], [.245, .53], [.14, .66], [.07, .7], [.075, .75], [.03, .77], [0, .77]], 4, { sides: 4 }); k.cyl(0, .76, 0, .018, .09, 8, .004); if (!k.q) k.ball(0, .86, 0, .022, 8);
    if (!k.q) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.tube([[Math.cos(a) * .113, .045, Math.sin(a) * .113], [Math.cos(a) * .203, .5, Math.sin(a) * .203]], .011, 4); }
  }, 0, 0, 0, 1.15);
}
export function lampHeritage(k: Kit) {
  const c = () => k.paint(BLACK, { rough: .42, metal: .3 }); c(); if (k.q > 1) { k.lathe([[.18, 0], [.08, 1], [.05, 4.2]], 7); k.paint(0xd9b478, { glow: 31 }).box(0, 4.6, 0, .34, .55, .34, 0); return; }
  k.lathe([[0, 0], [.2, 0], [.2, .08], [.17, .11]], 8, { sides: 8 }); k.lathe([[.17, .11], [.155, .45], [.17, .5], [.13, .6], [.1, .9], [.095, 1.05], [.115, 1.1], [.075, 1.18]], 16); k.lathe([[.072, 1.18], [.046, 3.9]], 18, { flute: k.q ? 0 : .1 }); k.lathe([[.048, 3.9], [.085, 3.95], [.06, 4.0], [.04, 4.1], [.055, 4.18], [0, 4.2]], 12);
  k.tube([[-.42, 3.82, 0], [.42, 3.82, 0]], .018, 6); for (const s of [-1, 1]) { k.ball(s * .43, 3.82, 0, .035, 8); if (!k.q) k.tube(arc(8, t => [s * (.05 + .26 * t), 3.82 - .3 * (1 - t) ** 2 - .02, 0]), .01, 5); }
  if (!k.q) { k.paint(0x9d8146, { rough: .4, metal: .7 }); for (const y of [1.1, 3.93]) k.lathe([[.1, y], [.118, y + .02], [.1, y + .04]], 16); } c(); lantern(k, 0, 4.22, 0); sticker(k, 1.6, .07, BLACK, 1.1);
}
export function lampWall(k: Kit) {
  k.paint(BLACK, { rough: .5, metal: .3 }); k.box(0, 3.55, .012, .12, .42, .024, .006); k.tube([[0, 3.7, .02], [0, 3.78, .2], [0, 3.72, .42]], .016, 6); if (k.q < 2) k.tube(arc(6, t => [0, 3.4 + .34 * t, .02 + .34 * Math.sin(t * 1.57)]), .01, 5); lantern(k, 0, 3.08, .42);
  if (!k.q) { k.paint(IRON); k.tube([[0, 3.4, .012], [0, 2.5, .012], [.05, 2.4, .012], [.05, .2, .012]], .012, 5); }
}
function head(k: Kit, y: number) {
  k.at(0, y, 0, () => {
    const board = (w: number, h: number, r: number) => [[-w / 2 + r, -h / 2], [w / 2 - r, -h / 2], [w / 2, -h / 2 + r], [w / 2, h / 2 - r], [w / 2 - r, h / 2], [-w / 2 + r, h / 2], [-w / 2, h / 2 - r], [-w / 2, -h / 2 + r]];
    k.paint(BLACK, { rough: .6 }).slab(board(.6, 1.22, .07), .07, .095); k.paint(WHITE, { rough: .45 }).face(board(.55, 1.17, .06), .096); k.paint(BLACK, { rough: .65 }).face(board(.47, 1.09, .04), .0975);
    k.paint(0x14171a, { rough: .45 }).box(0, 0, .13, .3, .96, .1, .03);
    for (const [dy, ch, tone] of [[.3, 1, 0x3d0b0a], [0, 2, 0x3b2a06], [-.3, 3, 0x07301f]]) {
      k.paint(tone, { rough: .2, glow: ch }); const r = .1; if (k.q > 1) k.at(0, dy, 0, () => k.face(ngon(8, r), .182)); else k.at(0, dy, .178, () => k.lathe([[r, 0], [r * .82, .012], [r * .45, .02], [0, .024]], 20), 0, Math.PI / 2);
      if (k.q > 1) continue; k.paint(0x101315, { rough: .7 }).at(0, dy, .178, () => k.sheet((u, v) => { const a = -.75 + 4.64 * u, l = .2 * (.3 + .7 * Math.max(0, Math.sin(a))); return [Math.cos(a) * (r + .016), Math.sin(a) * (r + .016), v * l]; }, k.q ? 6 : 14, 1));
    }
  });
}
export function signal(k: Kit) {
  k.paint(GREY, { rough: .45, metal: .35 }); if (k.q > 1) k.lathe([[.06, 0], [.06, 3.4]], 6); else { foot(k, .058, .09); k.lathe([[.06, .08], [.057, 3.62], [.066, 3.63], [.066, 3.66], [0, 3.69]], 12); for (const y of [2.62, 3.3]) k.box(0, y, .05, .09, .05, .09, .006); sticker(k, 1.6, .058, GREY, 2.9); sticker(k, 1.95, .058, GREY, .4); }
  head(k, 2.98);
}
export function pedLight(k: Kit) {
  k.paint(0x14171a, { rough: .5 }); k.box(0, 2.45, .12, .28, .52, .12, .02); if (k.q > 1) { k.paint(0x3d0b0a, { glow: 4 }).at(0, 2.57, 0, () => k.face(rect(.14, .2), .185)); k.paint(0x07301f, { glow: 5 }).at(0, 2.33, 0, () => k.face(rect(.14, .2), .185)); return; }
  k.paint(GREY).box(0, 2.45, .045, .09, .08, .06, .006); const man = (y: number, ch: number, tone: number, walk: boolean) => {
    k.paint(0x080909, { rough: .35 }).quad([-.11, y - .11, .1805], [.11, y - .11, .1805], [.11, y + .11, .1805], [-.11, y + .11, .1805]); k.paint(tone, { rough: .3, glow: ch }); const z = .182;
    const bar = (ax: number, ay: number, bx: number, by: number, w: number) => { const l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l * w, ny = (bx - ax) / l * w; k.face([[ax + nx, y + ay + ny], [ax - nx, y + ay - ny], [bx - nx, y + by - ny], [bx + nx, y + by + ny]], z); };
    k.at(walk ? .006 : 0, y + .068, 0, () => k.face(ngon(10, .022), z));
    if (walk) { bar(.0, .042, -.014, -.022, .022); bar(-.012, -.018, .032, -.052, .012); bar(.032, -.052, .042, -.092, .011); bar(-.016, -.018, -.038, -.058, .012); bar(-.038, -.058, -.064, -.088, .011); bar(.0, .032, .042, .004, .009); bar(-.002, .032, -.042, .0, .009); }
    else { bar(0, .044, 0, -.024, .028); bar(-.013, -.022, -.016, -.092, .012); bar(.013, -.022, .016, -.092, .012); bar(-.036, .034, -.04, -.026, .0095); bar(.036, .034, .04, -.026, .0095); }
    k.paint(0x101315, { rough: .7 }).at(0, y, .181, () => k.sheet((u, v) => [-.12 + .24 * u, .112 - .008 * Math.sin(u * Math.PI), v * .085], 6, 1));
  }; man(2.57, 4, 0x2c0c0a, false); man(2.33, 5, 0x08261a, true);
}
export function button(k: Kit) {
  if (k.q > 1) return; k.paint(GREY, { rough: .5 }).box(0, 1.06, .075, .1, .2, .05, .006); k.paint(0x2b2f31, { rough: .55 }).box(0, 1.08, .13, .16, .28, .07, .02); panel(k, CELL.button, 0, 1.06, .1662, .135, .2);
  k.paint(0x2c0c0a, { glow: 4 }).at(-.03, 1.19, 0, () => k.face(ngon(8, .016), .167)); k.paint(0x08261a, { glow: 5 }).at(.03, 1.19, 0, () => k.face(ngon(8, .016), .167)); if (!k.q) { k.paint(0xaeb2b1, { metal: .9, rough: .3 }).at(0, 1.02, .166, () => k.lathe([[.022, 0], [.022, .01], [.012, .016], [0, .016]], 12), 0, Math.PI / 2); k.paint(0x2b2f31).box(0, .91, .13, .05, .06, .04, .01); }
}
export function pedPole(k: Kit) { k.paint(GREY, { rough: .45, metal: .35 }); foot(k, .045, .08); k.lathe([[.046, .06], [.045, 2.75], [.052, 2.76], [.052, 2.79], [0, 2.8]], 10); sticker(k, 1.5, .045, GREY, 2.9); }
export function belisha(k: Kit) {
  const n = 9, h = .3; for (let i = 0; i < n; i++) { k.paint(i % 2 ? WHITE : BLACK, { rough: .5 }); k.at(0, i * h, 0, () => k.lathe([[.051, 0], [.051, h]], 12)); }
  k.paint(BLACK, { rough: .45 }); k.at(0, 0, 0, () => k.lathe([[0, 0], [.1, 0], [.1, .02], [.062, .06], [.053, .12]], 12)); k.lathe([[.052, 2.7], [.085, 2.73], [.09, 2.76], [.06, 2.78]], 12);
  k.paint(AMBER, { rough: .25, glow: 34 }); k.ball(0, 2.94, 0, .165, 20); if (!k.q) { k.paint(BLACK).cyl(0, 3.09, 0, .03, .025, 10, .01); }
  if (!k.q) { k.paint(0x151719).box(0, 1.35, .053, .03, .03, .006, 0); } sticker(k, 1.95, .052, WHITE, .2);
}
function post(k: Kit, top: number, x = 0, r = .038) { k.paint(GALV, { rough: .45, metal: .65 }); k.at(x, 0, -.04, () => { if (!k.q) k.lathe([[.06, 0], [.06, .012], [.042, .03]], 10); k.lathe([[r, 0], [r, top], [r * 1.12, top + .005], [0, top + .02]], 10); }); }
function plate(k: Kit, cell: number, y: number, pts: number[][], w: number, h: number, vary = false) {
  k.at(0, y, 0, () => { k.paint(0x7c8183, { metal: .3, rough: .86 }).slab(pts, -.004, .006); shape(k, cell, pts, .0072, w, h, { vary });
    if (!k.q) { for (const s of [-.24, .24]) { k.paint(0x9aa0a2, { metal: .8, rough: .45 }).box(0, s * h, -.012, w * .56, .03, .016, .003);
        k.paint(GALV, { metal: .85, rough: .35 }); k.at(0, s * h - .016, -.04, () => k.lathe([[.039, 0], [.046, .003], [.046, .029], [.039, .032]], 12)); k.box(0, s * h, -.088, .03, .028, .016, .002); for (const x of [-.03, .03]) k.box(x, s * h, -.028, .012, .012, .024, .002); }
      k.paint(0xe9e6d8, { rough: .6 }).box(w * .12, 0, -.0048, .09, .055, .001, 0); } });
}
const circle = (r: number, q: number) => ngon(q ? (q > 1 ? 10 : 18) : 32, r, Math.PI / 32);
export function signRound(k: Kit) { post(k, 2.75); plate(k, CELL.noEntry, 2.4, circle(.3, k.q), .6, .6, true); if (!k.q) sticker(k, 1.45, .038, GALV, .1); }
export function signTriDown(k: Kit) { post(k, 2.8); plate(k, CELL.giveWay, 2.45, [[-.43, .36], [-.45, .38], [-.43, .4], [.43, .4], [.45, .38], [.43, .36], [.025, -.37], [-.025, -.37]].reverse(), .9, .8); }
export function signTriUp(k: Kit) { post(k, 2.75); plate(k, CELL.roundAbout, 2.4, [[-.36, -.31], [.36, -.31], [.375, -.29], [.02, .325], [-.02, .325], [-.375, -.29]], .75, .66); }
export function signOct(k: Kit) { post(k, 2.85); const r = .375 / Math.cos(Math.PI / 8); plate(k, CELL.stop, 2.48, ngon(8, r, Math.PI / 8), 2 * r * Math.cos(Math.PI / 8), 2 * r * Math.cos(Math.PI / 8)); }
export function signSquare(k: Kit) { post(k, 2.45); plate(k, CELL.parking, 2.25, rect(.3, .42), .3, .42, true); sticker(k, 1.4, .038, GALV, -.6); }
export function signLez(k: Kit) { post(k, 3.0); plate(k, CELL.lez, 2.55, rect(.6, .9), .6, .9); if (!k.q) sticker(k, 1.5, .038, GALV, .4); }
export function signLong(k: Kit) { post(k, 2.5); plate(k, CELL.oneWay, 2.3, rect(.9, .3), .9, .3); }
export function signSmall(k: Kit) { post(k, 1.9, 0, .03); plate(k, CELL.noWaiting, 1.72, rect(.3, .3), .3, .3); }
export function signPosts(k: Kit) { post(k, 3.35, -.65, .048); post(k, 3.35, .65, .048); }
