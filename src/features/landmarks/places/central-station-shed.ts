import { LAMP, LED, landmark, type Paint, type V } from '../kit';
import { brick, greyGranite, iron } from '../paints';
const GLASS: Paint = { c: 0x5b6872, s: LED, win: [.6, 2.6], rough: .28, glow: 0 }, IRON = iron({ c: 0x59605f, rough: .8 }),   UNDER: Paint = { c: 0x93a3aa, s: LAMP, glow: .01, rough: .7 };
const LOW = 20.08, RISE = 1.5, STEP = 5.45, LEAN = .125, N = 10;
export const shed = landmark({
  name: 'Central Station roof', ll: [55.8594865, -4.2578536], facing: 5.08, y: 12.22, r: 100, h: 21.5, land: 40, near: 190, mid: 700, takes: [],
  build(s) {
    s.at(14, 0, 108, () => {
      const cuts = s.lod ? [-17.6, -198] : [-17.6, -42, -75, -105, -135, -166, -198], x = (k: number, z: number) => -33.4 + k * STEP + LEAN * (z + 60);
      for (let j = 0; j < cuts.length - 1; j++) { const a = cuts[j] - (j ? .35 : 0), b = cuts[j + 1] + .35; for (let k = 0; k < N; k++) {
        const p = (u: number, z: number, h: number): V => [x(k + u, z), LOW + h, z], A = p(0, a, 0), B = p(.5, a, RISE), C = p(1, a, 0), D = p(0, b, 0), E = p(.5, b, RISE), F = p(1, b, 0); s.paint(GLASS); s.quad(E, D, A, B); s.quad(C, F, E, B); s.tri(A, C, B); s.tri(F, D, E); if (s.lod) continue; const o = (v: V): V => [v[0], v[1] - .05, v[2]]; s.paint(UNDER); s.quad(o(D), o(E), o(B), o(A)); s.quad(o(F), o(C), o(B), o(E));
        s.paint(IRON); s.bar([B[0], B[1] + .06, B[2]], [E[0], E[1] + .06, E[2]], .3, .14); s.bar([A[0], A[1] + .03, A[2]], [D[0], D[1] + .03, D[2]], .55, .12); const m = Math.round((a - b) / 3); for (let i = 1; i < m; i++) { const z = a + (b - a) * i / m, q = p(.5, z, RISE + .04), l = p(0, z, .04), r = p(1, z, .04); s.bar(l, q, .09, .08); s.bar(r, q, .09, .08); }
      } if (s.lod) continue; s.paint(IRON); const z = cuts[j + 1]; s.bar([x(0, z), LOW + .5, z], [x(N, z), LOW + .5, z], .5, 1); }
      const w = (z: number): V => [x(N, z), LOW, z], v = (z: number): V => [x(N, z) + 2, 20.05, z]; s.paint(GLASS); s.quad(w(-17.6), v(-17.6), v(-132), w(-132));
      if (s.lod) return; const Z0 = -17.7, Z1 = -198, g = (a: number, b: number) => s.ground(a + 14, b + 108) + .09; s.paint(greyGranite({ c: 0xaaa89f, win: [1.2, 1.2], rough: .5, soot: .1 })); for (let i = 0; i < 14; i++) for (let j = 0; j < 44; j++) { const p = (u: number, t: number): V => { const z = Z0 + (Z1 - Z0) * t / 44, a = x(0, z) + (x(N, z) - x(0, z)) * u / 14; return [a, g(a, z), z]; }; s.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), [i * 4, -j * 4, i * 4 + 4, -j * 4 - 4]); }
      const B = brick({ c: 0x7d6f60, soot: .3, glow: .1 }); for (let j = 0; j < 22; j++) for (const q of [0, 1]) { const a = Z0 + (Z1 - Z0) * j / 22, b = Z0 + (Z1 - Z0) * (j + 1) / 22, X = (z: number) => x(q * N, z) + (q ? -.35 : .35), p: V = [X(q ? b : a), -3, q ? b : a], r: V = [X(q ? a : b), -3, q ? a : b], y = LOW + .1; s.paint(B); s.quad(p, r, [r[0], y, r[2]], [p[0], y, p[2]]); const O = (v: V, h: number): V => [v[0] + (q ? .3 : -.3), h, v[2]]; s.quad(O(r, -3), O(p, -3), O(p, y), O(r, y)); s.paint(IRON); s.box(p[0] + (q ? -.2 : .2), -3, p[2], .35, y + 3, .35, 'tu'); } s.paint(B); s.quad([x(0, Z1), -3, Z1 + .4], [x(N, Z1), -3, Z1 + .4], [x(N, Z1), LOW + .5, Z1 + .4], [x(0, Z1), LOW + .5, Z1 + .4]); s.quad([x(N, Z1), -3, Z1 + .1], [x(0, Z1), -3, Z1 + .1], [x(0, Z1), LOW + .5, Z1 + .1], [x(N, Z1), LOW + .5, Z1 + .1]);
    });
  }
});
