import { ASHLAR, landmark, type Shape } from '../kit';
import { ionic, write } from '../parts';
import { glass } from '../paints';
import { axis, FACING } from './goma-parts';

// The seven bays of the former Royal Bank between the two exchange arches.
// Historic Environment Scotland LB32827.
const stone = { c: 0xc4af8e, s: ASHLAR, rough: .86, soot: .24, glow: .2 };
const trim = { ...stone, c: 0xddc9aa };
const shadow = { c: 0x655749, rough: .85 };
const bronze = { c: 0x393027, rough: .4, metal: .45 };
function bay(s: Shape, i: number) {
  const x = 3.05 * i;
  s.paint(trim); s.box(x, .92, .23, 2.25, 6.06, .24);
  s.paint(shadow); s.box(x, 1.04, .37, 1.89, 5.71, .15);
  s.paint(glass({ c: i ? 0x344049 : 0x211e1b, glow: .48 })); s.box(x, 1.12, .47, 1.64, 5.5, .09);
  s.paint(bronze); s.box(x, 1.08, .54, .074, 5.6, .05);
  for (const y of [2.77,4.55,5.66]) s.box(x, y, .55, 1.72, .07, .06);
  s.paint(trim); s.box(x, 6.94, .38, 2.53, .22, .48);
  s.box(x, 7.16, .43, 2.75, .105, .55);
  if (!i) {
    s.paint(bronze); s.box(0, 4.1, .75, 3.05, .65, .62);
    s.paint({ c: 0xffdfa0, glow: .65 }); write(s, 'BANCA DI ROMA', 0, 4.3, 1.08, .21, .037, .018);
  }
}
export const exchangeBank = landmark({
  name: 'Former Royal Bank', ll: axis(-69.44, -.94), facing: FACING, r: 14, h: 16.7, floor: (x,z) => Math.abs(x) < 7.4 && z >= 0 && z <= 5.14 ? Math.min(1.13, (5.14-z)*.42) : null, near: 130, mid: 700,
  build(s) {
    s.paint(stone); s.box(0, -.6, -.61, 21.85, 14.28, 1.54);
    if (s.lod < 2) for (let i = -3; i <= 3; i++) bay(s,i);
    s.paint(trim);
    for (let i = 0; i < 9; i++) s.box(0, -.32 + i * .16, 2.54 - i * .18, 14.8, .17, 5.2 - i * .36);
    for (const x of [-10.48,10.48]) s.box(x, .3, .26, .63, 10.48, .48);
    for (const x of [-6.6,-3.96,-1.32,1.32,3.96,6.6]) {
      // Keep the central doorway open along the axis of the square.
      s.at(x, 1.12, 2.9, () => ionic(s, .56, 9.34));
      s.solid(x, 2.9, .62);
    }
    s.paint(stone); s.box(0, 10.42, 1.73, 14.4, 1.67, 4.18);
    for (const [y,w,d] of [[10.5,14.9,4.5],[11.88,15.1,4.7],[12.18,15.55,4.9],[13.45,22.23,1.3]]) {
      s.paint(trim); s.box(0,y,d>2?1.73:0,w,.24,d);
    }
    s.paint(stone);s.tri([-7.75,12.42,4],[7.75,12.42,4],[0,15.5,4]);
    for(const a of [-1,1])s.at(a*3.87,13.94,1.8,()=>{s.paint(trim);s.box(0,0,0,8.61,.32,4.91,'')},0,1,0,-a*.377);
    if(s.lod<2)for(let n=-15;n<=15;n++)s.box(n*.477,11.73,3.92,.21,.19,.36);
  }
});
