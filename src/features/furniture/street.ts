import { Kit } from './kit'; import { CELL } from './atlas'; import { arc, rect, shape, panel, GALV, BLACK, IRON, WHITE, RED, TELECOM, STONE, CONCRETE, SOIL, LEAF, YELLOW, type P3 } from './parts';
export const plateBack = (k: Kit) => { k.paint(0x55595b, { rough: .6, metal: .4 }).box(0, 0, -.012, 1.03, .26, .02, 0); if (!k.q) { k.paint(0x8c9092, { metal: .9, rough: .4 }); for (const x of [-.47, .47]) k.box(x, 0, .001, .012, .012, .004, 0); } };
export const platePosts = (k: Kit) => { k.paint(0x2b2f31, { rough: .5, metal: .4 }); for (const x of [-.44, .44]) k.box(x, .5, -.05, .06, 1.0, .05, .006); k.paint(0x55595b, { rough: .6, metal: .4 }).box(0, .86, -.03, 1.03, .26, .02, 0); };
export const boardBack = (k: Kit) => { k.paint(0x84898b, { rough: .55, metal: .5 }).box(0, 0, -.018, .99, .3, .03, 0); };
/** The round litter basket of the Italian squares: dark green sheet steel on a foot, with a hood. */
export function bin(k: Kit) {
  k.paint(0x1f3a2c, { rough: .5, metal: .3 }); const n = k.q > 1 ? 8 : k.q ? 12 : 20; k.lathe([[.14, 0], [.14, .03], [.05, .05], [.05, .16], [.19, .18], [.215, .22], [.225, .78], [.24, .8], [.235, .83], [.2, .83]], n); if (k.q > 1) return;
  k.paint(0x0a0b0a, { rough: .9 }).lathe([[.2, .8], [0, .79]], n); k.paint(0x1f3a2c, { rough: .5, metal: .3 }); for (const x of [-.19, .19]) k.box(x, .92, 0, .03, .22, .05, 0); k.lathe([[.24, 1.02], [.235, 1.05], [.15, 1.1], [0, 1.12]], n);
}
const wheel = (k: Kit, x: number, y: number, z: number, r = .1) => k.paint(0x101112, { rough: .85 }).at(x, y, z, () => { k.lathe([[0, -.035], [r * .9, -.035], [r, -.02], [r, .02], [r * .9, .035], [0, .035]], 14); k.paint(0x3a3e41, { rough: .5 }).lathe([[r * .4, -.04], [r * .4, .04], [0, .042]], 10); }, 0, 0, Math.PI / 2);
export function wheelie(k: Kit) {
  const c = () => k.paint(WHITE, { rough: .55, tint: 1 }); c();
  const p = (y: number, w: number, d: number, z: number, s: number[]): P3 => [s[0] * w / 2, y, z + s[1] * d / 2]; for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) k.quad(p(.07, .44, .52, -.02, a), p(.07, .44, .52, -.02, b), p(.97, .56, .68, 0, b), p(.97, .56, .68, 0, a));
  if (k.q > 1) { k.box(0, 1.0, 0, .58, .07, .72, 0); return; }
  k.box(0, .075, -.02, .44, .02, .52, .004); k.box(0, .955, 0, .6, .045, .72, .012); k.box(0, 1.0, -.005, .59, .05, .73, .03); k.box(0, 1.03, -.02, .48, .025, .58, .012); if (!k.q) { k.box(0, 1.02, -.385, .5, .035, .05, .014); for (const x of [-.24, .24]) k.box(x, .995, -.37, .05, .09, .06, .01); k.box(0, .93, .362, .34, .05, .03, .01); for (const x of [-.14, .14]) k.box(x, .5, .325, .03, .7, .012, .004); }
  wheel(k, -.24, .1, -.3); wheel(k, .24, .1, -.3); if (!k.q) panel(k, CELL.sticker, .05, .62, .346, .2, .2, 0, { vary: true, rough: .6 });
}
export function wheelieDown(k: Kit) { k.at(0, .36, -.45, () => wheelie(k), 0, Math.PI / 2); if (!k.q) { k.paint(0xcfccc0, { rough: .7 }).at(.3, .012, .75, () => k.box(0, 0, 0, .3, .02, .21, .004), .5); k.paint(0x6f4a2c, { rough: .85 }).at(-.2, .05, .9, () => k.box(0, 0, 0, .28, .1, .2, .02), -.7, 0, .12); k.paint(0x6f9a83, { rough: .15 }).at(.05, .035, .72, () => k.lathe([[0, 0], [.035, 0], [.035, .15], [.014, .2], [.014, .24], [0, .24]], 9), 1.2, Math.PI / 2); } }
export function bigBin(k: Kit) {
  const c = () => k.paint(WHITE, { rough: .55, tint: 1 }); c(); k.box(0, .72, 0, 1.3, 1.02, .92, .05); if (k.q > 1) { k.box(0, 1.28, 0, 1.36, .12, 1.0, 0); return; }
  k.box(0, 1.2, 0, 1.38, .08, 1.02, .02); k.at(0, 1.24, 0, () => k.sheet((u, v) => { const a = u * Math.PI; return [-.67 + 1.34 * v, Math.sin(a) * .17, Math.cos(a) * .5]; }, k.q ? 6 : 12, 1));
  c(); for (const s of [-1, 1]) { k.at(s * .67, 1.24, 0, () => k.face(arc(8, t => [Math.cos(t * Math.PI) * .5, Math.sin(t * Math.PI) * .17, 0] as P3).map(p => [p[0], p[1]]), 0), s * Math.PI / 2); k.box(s * .68, .9, 0, .06, .12, .3, .012); }
  if (!k.q) { for (const x of [-.45, 0, .45]) k.box(x, .72, .468, .06, .9, .016, .006); k.paint(0x9b9e9a, { metal: .7, rough: .5 }).box(0, 1.14, .485, 1.0, .035, .05, .012); panel(k, CELL.sticker, -.28, .82, .482, .34, .34, 0, { vary: true, rough: .55 }); }
  for (const x of [-.54, .54]) for (const z of [-.34, .34]) { k.paint(IRON).box(x, .19, z, .07, .08, .09, .01); wheel(k, x, .1, z + .03, .1); }
}
export function bollardIron(k: Kit) { k.paint(BLACK, { rough: .5, metal: .35 }); k.lathe(k.q > 1 ? [[.085, 0], [.06, .9], [0, 1.0]] : [[0, 0], [.11, 0], [.11, .06], [.09, .1], [.082, .2], [.062, .82], [.085, .85], [.085, .89], [.06, .91], [.072, .96], [.05, 1.01], [0, 1.02]], 14); if (!k.q) { k.paint(WHITE, { rough: .35 }).lathe([[.069, .68], [.0668, .74]], 14); } }
export function bollardSteel(k: Kit) { k.paint(0xb9bec0, { rough: .3, metal: .95 }); k.lathe(k.q > 1 ? [[.055, 0], [.055, 1], [0, 1]] : [[0, 0], [.075, 0], [.075, .012], [.055, .016], [.055, .98], [.045, 1.0], [0, 1.012]], 16); if (!k.q) k.paint(0x2a2d30).lathe([[.057, .86], [.057, .9]], 16); }
export function bollardPlastic(k: Kit) { k.paint(0x15171a, { rough: .7 }); k.lathe(k.q > 1 ? [[.07, 0], [.055, 1]] : [[0, 0], [.14, 0], [.13, .04], [.072, .08], [.056, .96], [.045, 1.0], [0, 1.0]], 12); k.paint(0xe9edef, { rough: .15, metal: .5 }); if (k.q < 2) for (const y of [.74, .86]) k.lathe([[.061, y], [.059, y + .07]], 12); }
export function guardrail(k: Kit) {
  k.paint(IRON, { rough: .5, metal: .55 }); for (const x of [-.97, .97]) { k.box(x, .56, 0, .06, 1.12, .06, .008); if (!k.q) k.ball(x, 1.15, 0, .034, 8); } for (const y of [1.04, .9, .16]) k.box(0, y, 0, 1.9, .045, .03, .006); if (k.q > 1) return;
  const n = k.q ? 9 : 17; for (let i = 0; i < n; i++) { const x = -.86 + 1.72 * i / (n - 1), bend = i === 5 && !k.q ? .045 : 0; k.tube([[x, .16, 0], [x + bend * .3, .5, bend], [x, .9, 0]], .009, 4); }
}
function bush(k: Kit, x: number, y: number, z: number, rx: number, ry: number, n: number, seed = 7) {
  let h = seed; const r = () => { h = Math.imul(h ^ h >>> 13, 1274126177) + 12345 | 0; return (h >>> 0) / 4294967296; }; const count = k.q ? Math.ceil(n / 4) : n, s = k.q ? .11 : .05;
  for (let i = 0; i < count; i++) { const a = r() * 6.283, b = Math.acos(1 - 2 * r()), q = .55 + .45 * r(); k.paint([LEAF, 0x3b5a2a, 0x263d1e, 0x556327][i & 3], { rough: .7 }); k.at(x + Math.sin(b) * Math.cos(a) * rx * q, y + Math.cos(b) * ry * q, z + Math.sin(b) * Math.sin(a) * rx * q, () => { k.quad([-s, 0, 0], [0, -s * .55, .008], [s, 0, 0], [0, s * .55, .008]); k.quad([s, 0, -.002], [0, -s * .55, .006], [-s, 0, -.002], [0, s * .55, .006]); }, a, r() * 2 - 1, r() * 2 - 1); }
}
export function planterStone(k: Kit) {
  k.paint(STONE, { rough: .92 }); if (k.q > 1) { k.box(0, .3, 0, 1.6, .6, .6, 0); k.paint(LEAF).box(0, .72, 0, 1.4, .3, .45, 0); return; }
  k.box(0, .05, 0, 1.64, .1, .64, .012); k.box(0, .29, 0, 1.54, .4, .54, .015); k.box(0, .53, 0, 1.64, .1, .64, .02); if (!k.q) for (const x of [-.52, 0, .52]) k.paint(0x9a7c56, { rough: .95 }).box(x, .29, .272, .4, .26, .006, .002);
  k.paint(SOIL, { rough: .98 }).box(0, .575, 0, 1.46, .02, .46, 0); for (let i = 0; i < 4; i++) bush(k, -.55 + i * .37, .72 + (i & 1) * .04, 0, .22, .2, 90, i * 77 + 3);
}
export function planterRound(k: Kit) { k.paint(CONCRETE, { rough: .9 }); k.lathe(k.q > 1 ? [[.4, 0], [.52, .55], [0, .55]] : [[0, 0], [.42, 0], [.43, .04], [.53, .48], [.56, .5], [.56, .57], [.5, .58], [.47, .5]], 22); k.paint(SOIL, { rough: .98 }).lathe([[.49, .52], [0, .54]], 22); if (k.q < 2) { bush(k, 0, .76, 0, .42, .3, 240, 41); bush(k, .1, 1.02, -.05, .2, .2, 70, 9); } else k.paint(LEAF).ball(0, .75, 0, .38, 8, .7); }
export function bench(k: Kit) {
  const iron = () => k.paint(BLACK, { rough: .5, metal: .3 }), wood = () => k.paint(0x6d4e33, { rough: .78 });
  for (const x of k.q ? [-.8, .8] : [-.8, 0, .8]) { iron(); k.tube([[x, 0, .24], [x, .22, .2], [x, .41, .22], [x, .43, 0], [x, .41, -.18], [x, .62, -.25], [x, .86, -.31]], .022, 6); k.tube([[x, .41, -.18], [x, .2, -.2], [x, 0, -.27]], .022, 6); if (x) k.tube(arc(k.q ? 3 : 6, t => [x, .43 + .22 * Math.sin(t * Math.PI * .75), .22 - t * .44]), .018, 6); }
  wood(); for (let i = 0; i < (k.q ? 2 : 5); i++) k.box(0, .445, k.q ? .12 - i * .2 : .2 - i * .088, 1.82, .034, k.q ? .18 : .072, .008); for (let i = 0; i < (k.q ? 1 : 3); i++) k.at(0, (k.q ? .7 : .58) + i * .11, (k.q ? -.25 : -.215) - i * .034, () => k.box(0, 0, 0, 1.82, k.q ? .26 : .085, .03, .008), 0, -.3);
  if (!k.q) k.paint(0x9d8146, { rough: .4, metal: .7 }).at(0, .8, -.268, () => k.box(0, 0, .016, .16, .05, .004, 0), 0, -.3);
}
export function cabinet(k: Kit) {
  k.paint(CONCRETE, { rough: .95 }).box(0, .05, 0, 1.34, .1, .58, .01); k.paint(TELECOM, { rough: .55, metal: .2 }); k.box(0, .7, 0, 1.2, 1.2, .44, .03); k.box(0, 1.33, 0, 1.25, .08, .5, .025); if (k.q) return;
  k.paint(0x14261c, { rough: .7 }); k.box(0, .7, .221, .008, 1.12, .004, 0); for (const x of [-.3, .3]) for (let i = 0; i < 6; i++) k.box(x, .2 + i * .03, .224, .4, .011, .008, 0); k.paint(GALV, { metal: .8, rough: .4 }).box(.08, .78, .24, .03, .14, .035, .006); for (const y of [.25, 1.15]) for (const s of [-1, 1]) k.box(s * .59, y, .225, .025, .08, .016, .003);
  k.paint(TELECOM, { rough: .55, metal: .2 }); panel(k, CELL.sticker, -.34, .92, .2222, .28, .28, 0, { vary: true }); k.paint(WHITE, { rough: .5 }).box(.34, 1.07, .222, .13, .09, .003, 0);
}
export function feeder(k: Kit) { k.paint(CONCRETE, { rough: .95 }).box(0, .03, 0, .62, .06, .4, .008); k.paint(0x70767a, { rough: .55, metal: .35 }); k.box(0, .6, 0, .5, 1.08, .28, .03); k.box(0, 1.17, 0, .55, .07, .33, .02); if (k.q) return; k.paint(0x3a3f42).box(0, .6, .141, .42, .96, .004, 0); k.paint(0x70767a, { rough: .55, metal: .35 }).box(0, .6, .145, .408, .94, .004, 0); panel(k, CELL.volts, 0, .88, .1482, .14, .14); k.paint(GALV, { metal: .8, rough: .4 }).box(.15, .6, .16, .025, .08, .02, .004); }
export function gully(k: Kit) { k.paint(IRON, { rough: .6, metal: .6 }).box(0, .006, 0, .48, .012, .4, .003); if (!k.q) { k.paint(0x050606, { rough: 1 }); for (let i = 0; i < 6; i++) k.box(-.165 + i * .066, .0128, 0, .03, .002, .32, 0); } }
export function cover(k: Kit) { k.paint(0x2d2c2a, { rough: .55, metal: .65 }); k.lathe([[0, .012], [.3, .012], [.31, .007], [.36, .007], [.37, 0]], 24); if (!k.q) { k.paint(0x77736b, { rough: .35, metal: .9 }).lathe([[.262, .0122], [.268, .0145], [.292, .0145], [.298, .0122]], 24); k.lathe([[.324, .0072], [.33, .009], [.352, .009], [.358, .0072]], 24); k.paint(0x1c1c1b, { rough: .7, metal: .5 }); for (let i = -3; i <= 3; i++) k.box(i * .07, .0128, 0, .024, .002, Math.sqrt(.078 - (i * .07) ** 2) * 2 - .04, 0); } }
export function barrier(k: Kit) {
  k.paint(0x16181a, { rough: .85 }); for (const x of [-.8, .8]) k.box(x, .04, 0, .18, .08, .7, .02); for (const [y, h, o] of [[.82, .25, 0], [.36, .2, 1]]) for (let i = 0; i < 8; i++) { k.paint((i + o) % 2 ? WHITE : RED, { rough: .45 }); k.box(-.875 + i * .25, y, 0, .25, h, .06, 0); }
  k.paint(RED, { rough: .5 }); for (const x of [-.96, -.6, .6, .96]) k.box(x, .52, 0, .07, .94, .07, .014);
}
export function scaffold(k: Kit) {
  const tube = (p: P3[]) => k.tube(p, .0242, 6), X = k.q > 1 ? [-2.5, 2.5] : [-2.5, -.83, .83, 2.5]; k.paint(GALV, { rough: .42, metal: .85 });
  for (const x of X) for (const z of [.12, 1.3]) { tube([[x, 0, z], [x, 7.1, z]]); if (!k.q) k.box(x, .015, z, .15, .03, .15, .005); }
  for (const y of [2, 4, 6]) { k.paint(GALV, { rough: .42, metal: .85 }); for (const z of [.12, 1.3]) tube([[-2.6, y, z], [2.6, y, z]]); if (k.q > 1) { k.paint(0x6a5a41, { rough: .9 }).box(0, y + .05, .71, 5.1, .06, 1.15, 0); continue; } for (const x of X) tube([[x, y - .05, .05], [x, y - .05, 1.38]]); for (const z of [.1, 1.32]) for (const dy of [.55, 1.05]) tube([[-2.5, y + dy, z], [2.5, y + dy, z]]);
    k.paint(0x7a6647, { rough: .92 }); for (let i = 0; i < 5; i++) k.box(0, y + .045, .24 + i * .235, 5.1, .038, .225, .004); k.box(0, y + .14, 1.33, 5.1, .15, .035, .004); }
  k.paint(GALV, { rough: .42, metal: .85 }); if (k.q < 2) { tube([[-2.5, .1, 1.34], [-.83, 2, 1.34]]); tube([[.83, 2, 1.34], [-.83, 4, 1.34]]); tube([[.83, 4, 1.34], [2.5, 6, 1.34]]); }
  if (!k.q) for (const x of X) { k.at(x, .9, 1.3, () => { k.paint(YELLOW, { rough: .7 }).lathe([[.048, 0], [.048, .9]], 10); k.paint(BLACK, { rough: .7 }); for (const y of [.1, .4, .7]) k.lathe([[.049, y], [.049, y + .12]], 10); }); }
}
export function estate(k: Kit) {
  k.paint(0x5d4a35, { rough: .9 }).box(0, 1.55, -.02, .07, 3.1, .05, .008);
  for (const s of [-1, 1]) k.at(s * .275, 2.7, .03, () => { k.paint(0x2a2c2e, { rough: .7 }).box(0, 0, -.012, .56, .48, .012, .002); if (k.q < 2) panel(k, CELL.estate, 0, 0, -.0045, .55, .47, 0, { vary: true }); }, s * .28);
}
export function rack(k: Kit) { k.paint(0x8d9396, { metal: .85, rough: .35 }); const w = .36, R = .16, H = .8, p: P3[] = [[0, 0, -w], [0, H - R, -w], ...arc(k.q ? 2 : 6, t => [0, H - R + R * Math.sin(t * Math.PI / 2), -w + R - R * Math.cos(t * Math.PI / 2)] as P3), ...arc(k.q ? 2 : 6, t => [0, H - R + R * Math.cos(t * Math.PI / 2), w - R + R * Math.sin(t * Math.PI / 2)] as P3), [0, 0, w]]; k.tube(p, .025, 9); if (!k.q) for (const z of [-w, w]) k.at(0, 0, z, () => k.lathe([[0, 0], [.065, 0], [.065, .008], [.028, .014]], 12)); }
