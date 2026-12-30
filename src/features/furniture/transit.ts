import { Kit } from './kit'; import { CELL } from './atlas'; import { arc, panel, foot, sticker, GALV, GREY, WHITE, RED, type P3 } from './parts';
export function shelter(k: Kit) {
  const s = (h = GREY) => k.paint(h, { rough: .4, metal: .55 }); s(); for (const x of [-1.9, -.62, .66, 1.9]) k.box(x, 1.2, -.68, .06, 2.4, .08, .008); for (const x of [-1.9, 1.9]) k.box(x, 1.2, .55, .05, 2.4, .05, .006);
  k.paint(0x3f4447, { rough: .5, metal: .4 }); k.at(0, 2.46, -.05, () => { k.box(0, 0, 0, 4.0, .08, 1.62, .025); k.paint(0x777d80, { rough: .35, metal: .6 }).box(0, .055, 0, 3.9, .03, 1.52, .012); }, 0, .035);
  s(); if (k.q < 2) { for (const y of [.28, 2.2]) k.box(-.02, y, -.68, 3.82, .045, .05, .006); for (const x of [-1.9, 1.9]) k.box(x, 2.2, -.06, .045, .05, 1.22, .006); k.box(-1.9, .28, -.06, .045, .045, 1.22, .006); }
  s(); for (const x of [-1.3, .2]) k.box(x, .3, -.52, .045, .6, .05, .006); k.paint(0x8a2231, { rough: .4 }); k.box(-.55, .62, -.5, 1.9, .045, .17, .015);
  s(0x2e3336); k.box(1.93, 1.22, -.04, .14, 1.98, 1.28, .02); for (const r of [1, -1]) panel(k, CELL.advert, 1.93 + r * .073, 1.22, -.04, 1.12, 1.76, r * Math.PI / 2, { rough: .12, glow: 32, vary: true }, 2);
  if (!k.q) { panel(k, CELL.timetable, -1.3, 1.45, -.635, .5, .66); k.paint(0x6c7275, { metal: .7, rough: .4 }).box(-1.3, 1.45, -.652, .56, .72, .025, .006); k.paint(0xd8dde0, { rough: .2, glow: 32 }).box(0, 2.405, -.1, 1.2, .025, .14, .004); k.paint(0x101214, { rough: .3 }).box(.62, 2.06, .42, .5, .17, .09, .012); k.paint(0x8a5a10, { rough: .3, glow: 33 }).box(.62, 2.06, .467, .44, .11, .003, 0); }
}
export function shelterGlass(k: Kit) {
  k.paint(0xa7bdb8, { rough: .08 }); const pane = (x0: number, x1: number) => k.quad([x0, .33, -.68], [x1, .33, -.68], [x1, 2.16, -.68], [x0, 2.16, -.68]); pane(-1.86, -.66); pane(-.58, .62); pane(.7, 1.86); k.quad([-1.9, .33, .5], [-1.9, .33, -.62], [-1.9, 2.16, -.62], [-1.9, 2.16, .5]);
}
export function busFlag(k: Kit) {
  k.paint(GALV, { metal: .7, rough: .45 }); foot(k, .04, .06); k.lathe([[.038, .04], [.038, 3.0], [0, 3.02]], 10);
  k.at(.26, 2.62, 0, () => { k.paint(0x2c1140, { rough: .5 }).box(0, 0, 0, .46, .68, .022, .006); for (const r of [1, -1]) panel(k, CELL.busHead, 0, .255, r * .012, .44, .15, r > 0 ? 0 : Math.PI); });
  if (!k.q) { k.paint(0x3c4144, { rough: .5, metal: .4 }).box(0, 1.45, .055, .34, .5, .05, .008); panel(k, CELL.timetable, 0, 1.45, .0815, .3, .46); sticker(k, 1.0, .038, GALV, 2.1); }
}
export function pillarBox(k: Kit) {
  const red = (h = RED) => k.paint(h, { rough: .32, metal: .1 }); if (k.q > 1) { red(); k.lathe([[.26, 0], [.26, 1.3], [.29, 1.35], [0, 1.45]], 8); return; }
  k.paint(0x121314, { rough: .45 }); k.lathe([[0, 0], [.29, 0], [.29, .05], [.265, .09], [.265, .22]], 24); red(); k.lathe([[.265, .22], [.262, .25], [.255, 1.26], [.268, 1.27], [.3, 1.3], [.31, 1.33], [.3, 1.36], [.29, 1.365], [.24, 1.41], [.15, 1.45], [.06, 1.47], [0, 1.475]], 28);
  if (!k.q) for (const y of [.35, 1.2]) k.lathe([[.264, y], [.272, y + .008], [.263, y + .018]], 28);
  red(0x8d1218); k.at(0, 1.14, .245, () => { k.box(0, .035, .022, .26, .03, .07, .012); k.paint(0x0a0a0a, { rough: .9 }).box(0, 0, .012, .2, .028, .012, .002); });
  k.paint(WHITE, { rough: .4 }); panel(k, CELL.collect, 0, .88, .264, .19, .24); k.paint(0x101112).box(0, .53, .262, .03, .06, .012, .004); if (!k.q) sticker(k, .68, .262, RED, 1.9);
}
export function phoneK6(k: Kit) {
  const red = () => k.paint(RED, { rough: .35, metal: .1 }); red(); if (k.q > 1) { k.box(0, 1.2, 0, .9, 2.4, .9, 0); k.box(0, 2.5, 0, .7, .14, .7, 0); return; }
  k.box(0, .06, 0, .97, .12, .97, .015); for (const x of [-.405, .405]) for (const z of [-.405, .405]) k.box(x, 1.14, z, .1, 2.06, .1, .012);
  for (const ry of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) k.at(0, 0, 0, () => {
    red(); k.box(0, 2.14, .43, .72, .09, .045, .004); k.box(0, .23, .43, .72, .22, .045, .004);
    if (ry === Math.PI) k.box(0, 1.22, .415, .72, 1.8, .03, .004);
    else if (!k.q) { for (let i = 1; i < 8; i++) k.box(0, .34 + i * .2175, .43, .72, .022, .03, .003); for (const x of [-.17, .17]) k.box(x, 1.22, .43, .022, 1.76, .03, .003); for (const x of [-.345, .345]) k.box(x, 1.22, .43, .035, 1.76, .04, .003); }
    red(); k.box(0, 2.28, .43, .92, .2, .06, .008); k.slab([...arc(10, t => [.45 - .9 * t, 2.405 + .09 * Math.sin(t * Math.PI), 0] as P3).map(p => [p[0], p[1]]), [-.45, 2.38], [.45, 2.38]], .36, .458); panel(k, CELL.telephone, 0, 2.29, .4615, .62, .09, 0, { glow: 32 });
  }, ry);
  red(); k.sheet((u, v) => { const a = u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), m = Math.max(Math.abs(c), Math.abs(s)), r = (1 - v) * .45; return [c / m * r, 2.42 + .15 * Math.sin(v * Math.PI / 2), s / m * r]; }, k.q ? 16 : 32, k.q ? 3 : 7);
  if (!k.q) k.paint(0x8c9092, { metal: .8, rough: .35 }).box(-.31, 1.12, .455, .03, .14, .03, .006);
}
export function phoneK6Glass(k: Kit) { k.paint(0xa7bdb8, { rough: .06 }); for (const ry of [0, Math.PI / 2, -Math.PI / 2]) k.at(0, 0, 0, () => k.quad([-.36, .34, .418], [.36, .34, .418], [.36, 2.1, .418], [-.36, 2.1, .418]), ry); }
export function phoneModern(k: Kit) {
  const s = () => k.paint(0x72787b, { rough: .35, metal: .8 }); s(); for (const x of [-.45, .45]) for (const z of [-.45, .45]) k.box(x, 1.12, z, .06, 2.24, .06, .008); k.paint(0x24282b, { rough: .5 }).box(0, 2.33, 0, 1.02, .2, 1.02, .02); if (k.q > 1) { s(); k.box(0, 1.2, -.45, .9, 1.8, .03, 0); return; }
  for (const ry of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) panel(k, CELL.telephone, Math.sin(ry) * .515, 2.33, Math.cos(ry) * .515, .7, .11, ry, { glow: 32 });
  s(); k.box(0, .35, -.45, .9, .05, .04, .006); for (const x of [-.45, .45]) k.box(x, .35, 0, .04, .05, .9, .006); k.paint(0x33383b, { rough: .4, metal: .5 }).box(0, 1.35, -.36, .34, .56, .14, .02); if (!k.q) { k.paint(0x0c0d0e).box(-.09, 1.34, -.28, .06, .24, .05, .015); k.tube([[-.09, 1.24, -.27], [-.12, .95, -.25], [0, 1.1, -.29]], .006, 4); k.paint(0x2d4a3c, { glow: 33 }).box(.05, 1.5, -.288, .16, .09, .003, 0); }
}
export function phoneModernGlass(k: Kit) { k.paint(0xa7bdb8, { rough: .06 }); for (const ry of [Math.PI / 2, -Math.PI / 2, Math.PI]) k.at(0, 0, 0, () => k.quad([-.42, .4, .452], [.42, .4, .452], [.42, 2.2, .452], [-.42, 2.2, .452]), ry); }
export function dock(k: Kit) {
  k.paint(0x9fc6e6, { rough: .8 }).box(-.2, .004, 0, 3.7, .008, 2.0, 0); k.paint(0xeef2f4, { rough: .7 }); for (const z of [-1.0, 1.0]) k.box(-.2, .009, z, 3.7, .004, .07, 0);
  k.paint(GALV, { metal: .85, rough: .35 }); for (let i = 0; i < 3; i++) k.at(-1.6 + i * 1.15, 0, -.45, () => { k.tube([[-.001, 0, -.3], [0, .62, -.3], [0, .74, -.18], [0, .74, .18], [0, .62, .3], [0, 0, .3]], .025, 8); });
  k.paint(0x2b3033, { rough: .45, metal: .5 }); k.box(1.75, .57, -.75, .08, 1.14, .08, .015); k.box(1.75, 1.35, -.75, .4, .46, .04, .012); for (const r of [1, -1]) panel(k, CELL.bay, 1.75, 1.35, -.75 + r * .022, .37, .43, r > 0 ? 0 : Math.PI);
}
