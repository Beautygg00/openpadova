import { rnd } from '../../core/shapes'; import { METAL, PAINT, PLAIN, SLAB, mul, type Col, type Wall } from './pen';
export function stone(w: Wall, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, cut = .022, sides = 'lrtb') {
  const a = u0 + cut, b = u1 - cut, c = y0 + cut, e = y1 - cut; w.face(a, b, c, e, d1);
  for (const s of sides) if (s === 'l') w.free([u0, y0, d0], [a, c, d1], [a, e, d1], [u0, y1, d0], [u0, y0, a, c, a, e, u0, y1]); else if (s === 'r') w.free([b, c, d1], [u1, y0, d0], [u1, y1, d0], [b, e, d1], [b, c, u1, y0, u1, y1, b, e]); else if (s === 't') w.free([a, e, d1], [b, e, d1], [u1, y1, d0], [u0, y1, d0], [a, e, b, e, u1, y1, u0, y1]); else w.free([u0, y0, d0], [u1, y0, d0], [b, c, d1], [a, c, d1], [u0, y0, u1, y0, b, c, a, c], [.3, .3, .1, .1]);
}
export function over(w: Wall, u0: number, u1: number, y0: number, y1: number, col: Col, m: number, seed: number, near: boolean) {
  const p = w.pen, H = y1 - y0, W = u1 - u0; if (H < .02) return; p.set(col, m); if (!near || H < .1) { w.box(u0, u1, y0 - .01, y1, 0, .14, 'ft'); return; }
  p.set(mul(col, .62), m); w.face(u0, u1, y0 - .01, y1, .1); const slab = m === SLAB, lip = H > .3 ? .07 : 0, h = H - lip, n = Math.max(1, Math.round(h / (slab ? .9 : .34))), c = h / n, l = slab ? 1.25 : .82;
  for (let k = 0; k < n; k++) { const m2 = Math.max(1, Math.round(W / l)), s = W / m2, off = !slab && k % 2 ? s / 2 : 0; for (let i = off ? -1 : 0; i < m2; i++) { const a = Math.max(u0, u0 + i * s + off), b = Math.min(u1, u0 + (i + 1) * s + off); if (b - a < .04) continue; p.set(mul(col, .93 + rnd(seed, i * 7 + k * 31 + 5) * .13), m); stone(w, a, b, y0 + k * c, y0 + (k + 1) * c, .1, slab ? .135 : .15, slab ? .007 : .018); } }
  if (lip) { p.set(mul(col, 1.04), m); w.free([u0, y1 - lip, .14], [u1, y1 - lip, .14], [u1, y1 - lip + .03, .21], [u0, y1 - lip + .03, .21], [u0, 0, u1, 0, u1, .1, u0, .1], [.4, .4, .15, .15]); w.box(u0, u1, y1 - lip + .03, y1, .1, .21, 'ft'); }
}
export function pier(w: Wall, a: number, b: number, lo: number, foot: number, y1: number, d: number, side: string, col: Col, m: number, seed: number, near: boolean) {
  const p = w.pen; p.set(col, m); if (!near || y1 - foot < .8) { w.box(a, b, lo, y1, 0, d, 'f' + side, .55); w.box(a, b, lo, foot, .2, d + .04, 'f' + side + 't', .8); return; }
  p.set(mul(col, .6), m); w.box(a, b, lo, y1, 0, d - .03, 'f' + side, .5); p.set(mul(col, .8), m); w.box(a, b, lo, foot, 0, d + .04, 'f' + side, .75); w.free([a, foot, d + .04], [b, foot, d + .04], [b, foot + .05, d - .01], [a, foot + .05, d - .01], [a, 0, b, 0, b, .07, a, .07]);
  const y0 = foot + .05, top = y1 - .1, n = Math.max(1, Math.round((top - y0) / (m === SLAB ? .95 : .36))), c = (top - y0) / n; for (let k = 0; k < n; k++) { p.set(mul(col, .92 + rnd(seed, k + Math.round(a * 9)) * .14), m); stone(w, a, b, y0 + k * c, y0 + (k + 1) * c, d - .03, d, m === SLAB ? .006 : .016, side + 'tb'); }
  p.set(mul(col, 1.03), m); w.free([a, top, d - .01], [b, top, d - .01], [b, top + .04, d + .035], [a, top + .04, d + .035], [a, 0, b, 0, b, .06, a, .06], [.35, .35, .1, .1]); w.box(a, b, top + .04, y1, 0, d + .035, 'f' + side + 't');
}
export function pilaster(w: Wall, a: number, b: number, lo: number, foot: number, y1: number, d: number, side: string, col: Col, m: number, near: boolean) {
  const p = w.pen, r = .032; p.set(col, m); w.box(a, b, lo, foot, 0, d + .035, 'f' + side + 't', .7); if (!near || y1 - foot < .8 || b - a < .1) { w.box(a, b, foot, y1, 0, d, 'f' + side, .3); return; }
  w.box(a, b, foot, y1, 0, d - .022, side); const t = Math.min(.045, (b - a) * .24), Y0 = foot + .12, Y1 = y1 - .1; w.free([a, foot, d + .035], [b, foot, d + .035], [b, foot + .05, d], [a, foot + .05, d], [a, 0, b, 0, b, .06, a, .06]);
  w.face(a, a + t, foot + .05, y1, d); w.face(b - t, b, foot + .05, y1, d); w.face(a + t, b - t, foot + .05, Y0, d); w.face(a + t, b - t, Y1, y1, d); w.box(a, b, foot, y1, d - .03, d, side);
  p.set(mul(col, .8), m); w.face(a + t, b - t, Y0, Y1, d - .022, .25); w.free([a + t, Y0, d], [a + t, Y0, d - .022], [a + t, Y1, d - .022], [a + t, Y1, d], [0, 0, 1, 0, 1, 1, 0, 1], [.4, .4, .4, .4]); w.free([b - t, Y0, d - .022], [b - t, Y0, d], [b - t, Y1, d], [b - t, Y1, d - .022], [0, 0, 1, 0, 1, 1, 0, 1]); w.free([a + t, Y1, d - .022], [b - t, Y1, d - .022], [b - t, Y1, d], [a + t, Y1, d], [0, 0, 1, 0, 1, 1, 0, 1], [.5, .5, .5, .5]); w.free([a + t, Y0, d], [b - t, Y0, d], [b - t, Y0, d - .022], [a + t, Y0, d - .022], [0, 0, 1, 0, 1, 1, 0, 1]);
  p.set(mul(col, 1.1), m); w.box(a, b, Y1 + .03, Y1 + .03 + r, d - .005, d + .014, 'ftb' + side);
}
export function folded(w: Wall, a: number, b: number, y0: number, y1: number, d: number, col: Col, m: number, near: boolean) {
  const p = w.pen; p.set(col, m); w.box(a, b, y0, y1, .06, d, 'flrtb'); if (!near) return; const n = Math.max(1, Math.round((b - a) / 2.9)), s = (b - a) / n;
  p.set(mul(col, .42), PLAIN); for (let k = 1; k < n; k++) w.face(a + k * s - .003, a + k * s + .003, y0 + .012, y1 - .012, d + .0012); p.set(mul(col, .8), m === PAINT ? PAINT : METAL); w.box(a, b, y0 - .014, y0 + .004, .1, d + .012, 'flrtb'); p.set([118, 121, 124], METAL); w.box(a - .01, b + .01, y1, y1 + .012, 0, d + .026, 'flrtb');
}
export function ashlar(w: Wall, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, col: Col, m: number, seed: number, near: boolean) {
  const p = w.pen; p.set(near ? mul(col, .6) : col, m); w.box(u0, u1, y0, y1, 0, near ? d0 : d1, 'flr', .5); if (!near) return; const n = Math.max(1, Math.round((y1 - y0) / .4)), c = (y1 - y0) / n, W = u1 - u0, k = Math.max(1, Math.round(W / 1.05)), s = W / k;
  for (let j = 0; j < n; j++) { const off = k > 1 && j % 2 ? s / 2 : 0; for (let i = off ? -1 : 0; i < k; i++) { const a = Math.max(u0, u0 + i * s + off), b = Math.min(u1, u0 + (i + 1) * s + off); if (b - a < .05) continue; p.set(mul(col, .92 + rnd(seed, j * 13 + i * 5 + 3) * .14), m); stone(w, a, b, y0 + j * c, y0 + (j + 1) * c, d0, d1, .02); } }
}
export function panels(w: Wall, u0: number, u1: number, lo: number, fl: number, y1: number, d: number, col: Col, m: number, near: boolean) {
  const p = w.pen; p.set(col, m); if (!near || u1 - u0 < .5) { w.box(u0, u1, lo, y1, 0, d, 'flr', .5); return; } const n = Math.max(1, Math.round((u1 - u0) / 1.45)), s = (u1 - u0) / n, k = .035, foot = fl + .2, rail = fl + Math.max(1.9, (y1 - fl) * .7);
  p.set(mul(col, .86), m); w.box(u0, u1, foot, y1, 0, d - .04, 'flr', .45); p.set(mul(col, .62), m); w.box(u0, u1, lo, foot, 0, d - .012, 'flrt', .7); p.set(mul(col, 1.12), m); for (let i = 0; i <= n; i++) { const v = Math.min(u1 - k, Math.max(u0 + k, u0 + i * s)); w.box(v - k, v + k, foot, y1, d - .04, d, 'flr', .3); }
  for (const y of [foot, rail, y1 - .07]) w.box(u0, u1, y, y + .05, d - .04, d - .008, 'ftb', .2);
}
