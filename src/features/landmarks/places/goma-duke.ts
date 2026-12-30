import { landmark, rnd, TAU, type P2, type Paint, type Shape, type V } from '../kit';
import { ball } from '../parts';
import { axis, FACING, field, LEVEL, limb, melt, NIGHT } from './goma-parts';
import { dress, type Hat } from './goma-duke/show';
const TOP = 2.47, NAME = 'Duke of Wellington';
const HEAD: V = [0, TOP + 3.17, -.05], EARS: V = [.115, TOP + 3.04, 1.19], HATS: Hat[] = [
  ...(NIGHT === 2 || NIGHT === 0 ? [{ at: EARS, yaw: .4, pitch: .32, roll: -.12, kind: 'faded', seed: 32 }] : []),
  ...(NIGHT === 4 ? [{ at: [2.05, .03, 1.45] as V, yaw: 2.2, kind: 'filthy', seed: 47, lying: true }] : [])];
function sticker(s: Shape, w: number, h: number, c: number, round = false) {
  const shape = (k: number): P2[] => round ? Array.from({ length: 14 }, (_, i): P2 => [Math.cos(i / 14 * TAU) * w / 2 * k, Math.sin(i / 14 * TAU) * w / 2 * k]) : [[-w / 2 * k, -h / 2 * k], [w / 2 * k, -h / 2 * k], [w / 2 * k, h / 2 * k], [-w / 2 * k, h / 2 * k]], put = (p: P2[], z: number) => { const i = s.n; for (const [x, y] of p) s.vert(x, y, z, 0, 0, 1, x, y); for (let k = 1; k < p.length - 1; k++) s.face(i, i + k, i + k + 1); };
  s.paint({ c: 0xbdb9ab, rough: .5 }); put(shape(1), .003); s.paint({ c, rough: .5 }); put(shape(.84), .0045); s.paint({ c: 0xd8d4c6, rough: .5 }); for (const [y, l] of [[.12, .62], [-.14, .42]]) { const a = w * l / 2, b = h * (round ? .07 : .09), m = y * h; put([[-a, m - b], [a, m - b], [a, m + b], [-a, m + b]], .006); }
}
function gull(s: Shape) { const W: Paint = { c: 0xe4e4df, rough: .8 }, F: Paint = { c: 0x8f979c, rough: .8 }, L = (a: V, b: V, r: number, q: number, w = 1) => limb(a, b, r, q, .03, w); melt(s, field([L([0, .2, -.1], [0, .25, .08], .075, .085, .9), L([0, .25, .1], [0, .37, .15], .06, .045), L([0, .4, .165], [0, .4, .175], .05, .048), L([0, .2, -.12], [0, .17, -.28], .05, .012, 1.3)]), [-.13, .08, -.33], [.13, .48, .26], s.lod ? .05 : .014, (p, n) => p[2] < .07 && n[1] > .1 && p[1] < .33 ? p[2] < -.2 ? { c: 0x1d1e20, rough: .8 } : F : W); if (s.lod) return; s.paint({ c: 0xe0a52c, rough: .5 }); s.rod([0, .395, .21], [0, .385, .275], .017, 8, .006); s.paint({ c: 0xd59a8a, rough: .7 }); for (const q of [-1, 1]) { s.rod([q * .03, .14, .01], [q * .03, 0, .02], .007, 5); s.box(q * .03, 0, .04, .045, .006, .06); } s.paint({ c: 0x111111, rough: .3 }); for (const q of [-1, 1]) ball(s, q * .043, .41, .19, .008, [1, 1, 1], 6); }
export const duke_ = landmark({
  name: NAME, ll: axis(10.0, .15), facing: FACING, y: LEVEL - .03, r: 3.2, h: 6.55, near: 90, mid: 420, look: [0, 1.7], floor: () => null,
  build(s) {
    // The signature cone belongs to the monument even before the bronze streams in.
    s.at(HEAD[0], HEAD[1] + .045, HEAD[2], () => {
      const orange = { c: 0xff4c08, rough: .58, glow: .36 };
      const n = s.lod ? 10 : 24;
      s.paint({ c: 0x282626, rough: .95 });
      s.box(0, 0, 0, .49, .055, .49, '');
      s.paint(orange);
      s.lathe([[.227,.051],[.206,.085],[.143,.354]], n);
      s.paint({ c: 0xfff5df, rough: .33, glow: .27 });
      s.lathe([[.143,.354],[.092,.578]], n);
      s.paint(orange);
      s.lathe([[.092,.578],[.048,.77],[.039,.78],[.026,.78],[.024,.73]], n);
    }, .48, 1, -.11, -.18);
    if (s.lod > 1) { s.paint({ c: 0x6f6c64, rough: .9 }); s.box(0, .3, 0, 1.8, 1.7, 3.2); return; }
    if (NIGHT === 3 || NIGHT === 5) s.at(-.04, TOP + 2.24, -.72, () => gull(s), -.6);
    s.paint({ c: 0x6f6c64, rough: .9 }); s.box(0, .3, 0, 1.5, .5, 3); if (s.lod) return;
    for (const x of [-.75, .75]) for (const z of [-1.35, 0, 1.35]) s.solid(x, z, .85);
    for (const [x, y, w, h, c, a, round] of [[-.98, .93, .1, .062, 0x8d2f2a, .12, 0], [1.02, .45, .075, .075, 0xb98a2c, .4, 1]]) s.at(x, y, 1.897, () => sticker(s, w, h, c, !!round), 0, 1, 0, a); s.at(0, 0, 0, () => s.at(.6, .8, 1.897, () => sticker(s, .09, .055, 0x26292b), 0, 1, 0, .2), Math.PI);
    s.paint({ c: 0xc4c2b6, rough: .95 }); for (let k = 0; k < 14; k++) { const e = k % 2 ? 1 : -1, z = (rnd(k, 22) - .5) * 3.8, r = .012 + rnd(k, 23) * .024; s.at(e * (1.27 + rnd(k, 21) * .18), .193, z, () => s.lathe([[r, 0], [0, .002]], 9), 0, [1, 1, .7 + rnd(k, 24)]); }
  }
});
if (typeof document !== 'undefined') dress(NAME, HATS);
