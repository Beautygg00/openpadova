import { Mould, Site, skin } from './kit';
export interface Lane {   v: [number, number];   code: number;   up: number }
const KERB = skin([150, 148, 142], 0, .2, .25, .8), LID = skin([64, 62, 60], .3, .35, .5, .3);
export function deck(s: Site, lanes: Lane[], a: number, b: number) {
  const us = s.steps(a, b, 4);
  lanes.forEach((l, k) => {
    const on = l.code < 256 || l.code >> 8 === 2, a0 = on ? Math.min(a, -8) : a, b0 = on ? Math.max(b, s.m.len + 8) : b; s.lay(on ? s.steps(a0, b0, 4) : us, l.v[0], l.v[1], l.up, l.code); s.floors.push([a0, b0, l.v[0], l.v[1], l.up]); const n = lanes[k + 1]; if (!n || Math.abs(n.up - l.up) < .02) return;
    const v = l.v[1], hi = Math.max(l.up, n.up), lo = Math.min(l.up, n.up), out = n.up > l.up ? 1 : -1; s.stone.use(KERB, .95); const x0 = out > 0 ? v : v - .15; for (let u = a; u < b - .01; u += 12) s.block(s.stone, u, Math.min(b, u + 12), x0, x0 + .15, q => s.Y(q) + lo - .02, q => s.Y(q) + hi + .004, 'dfb');
    const J = new Mould(); J.use(skin([70, 67, 62], 0, .2, .3), .6); J.block(out > 0 ? -.004 : .004, 0, -.0025, out > 0 ? .146 : -.146, hi - lo + .0055, .0025, 'v'); const js: number[][] = []; for (let u = a + .5; u < b; u += .915) js.push([u, v, s.Y(u) + lo]); s.crowd('kerb joint', 'stone', J.done('stone'), js, 28);
    const G = new Mould(); G.use(LID, .5); G.block(-.21, .003, -.24, .21, .006, .24, 'v'); G.use(LID, .9); for (let i = 0; i < 7; i++) { const z = -.2 + i * .066; G.block(-.2, .004, z, .2, .016, z + .03, 'v'); } G.block(-.24, .002, -.27, -.2, .016, .27, 'v'); G.block(.2, .002, -.27, .24, .016, .27, 'v'); const gs: number[][] = []; for (let u = a + 9 + k * 3; u < b - 4; u += 24) gs.push([u, v - out * .3, s.Y(u) + lo]); if (l.code < 256 || n.code < 256) s.crowd('gully', 'iron', G.done('iron'), gs, 60);
    const C = new Mould(); C.use(LID, .9); C.block(-.17, .002, -.2, .17, .009, .2, 'v'); for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) C.block(-.14 + i * .06, .009, -.17 + j * .06, -.11 + i * .06, .013, -.14 + j * .06, 'v'); const cs: number[][] = []; for (let u = a + 13 + k * 5; u < b - 4; u += 31) cs.push([u, v + out * 1.1, s.Y(u) + hi]); if (n.code >= 256 && n.code < 512 || l.code >= 256 && l.code < 512) s.crowd('cover', 'iron', C.done('iron'), cs, 40);
  });
}
