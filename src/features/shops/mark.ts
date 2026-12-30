import BOOK from './brandbook.json' with { type: 'json' };
import type { BrandMark } from './brands';
import { FX, METAL, PAINT, hex, lum, mul, type Col, type Frame, type Letters, type Pen } from './pen';
export type Making = 'lit' | 'halo' | 'cut' | 'tray' | 'flat';
const rgb = (c: string): Col => hex(parseInt(c.slice(1), 16));
 
export const DEEP: Record<Making, number> = { lit: .07, halo: .05, cut: .025, tray: .012, flat: 0 };
 
export const tint = (c: string, ink: Col): Col => c === 'ink' ? ink : rgb(c);
 
export function mark(o: { j: Pen; l: Letters; much: number }, f: Frame, m: BrandMark, h: number, how: Making, ink: Col, { dx = 0, dy = 0, lift = 0, sides = true, side, glow = true }: { dx?: number; dy?: number; lift?: number; sides?: boolean;   side?: Col; glow?: boolean } = {}) {
  const deep = Math.min(DEEP[how], h * .22), w = m.w * h, x0 = dx - w / 2, y1 = dy + h / 2, p = o.j, at = (x: number, y: number, d: number) => { const X = x0 + x * h / 1000, Y = y1 - y * h / 1000; return [f.o[0] + f.r[0] * X + f.u[0] * Y + f.n[0] * d, f.o[1] + f.r[1] * X + f.u[1] * Y + f.n[1] * d, f.o[2] + f.r[2] * X + f.u[2] * Y + f.n[2] * d]; };
  if (how !== 'flat' && how !== 'tray') o.l.shape(f, m, h, 0, [8, 8, 9], FX.paint, { dx, dy: dy - h * .035, dn: lift + .002, grow: 1.2, blur: 2.6 });  
  if (glow && (how === 'halo' || how === 'lit')) o.l.shape(f, m, h, 0, how === 'halo' ? [255, 238, 208] : lum(tint(m.layers[0][0], ink)) > .3 ? tint(m.layers[0][0], ink) : [255, 238, 214], FX.glow, { dx, dy, dn: lift + .003, grow: 1.6, blur: 4 });
  m.layers.forEach(([c, , loops], k) => {
    const col = tint(c, ink), d1 = lift + deep + k * .0015;
    if (sides && deep > .008 && o.much > .55 && h > .1 && (k === 0 || m.layers.length < 3)) { p.set(side ?? (how === 'halo' ? mul(col, .85) : lum(col) > .75 ? [190, 190, 188] : mul(col, .72)), how === 'halo' ? METAL : PAINT); for (const l of loops) for (let i = 0; i < l.length; i += 2) { const j = (i + 2) % l.length; p.quad(at(l[i], l[i + 1], lift), at(l[j], l[j + 1], lift), at(l[j], l[j + 1], d1), at(l[i], l[i + 1], d1), [0, 0, 1, 0, 1, 1, 0, 1]); } }
    o.l.shape(f, m, h, k, col, how === 'lit' || how === 'tray' && lum(col) > .12 ? FX.lit : FX.vinyl, { dx, dy, dn: d1 + .001 });
  });
}
const apart = (a: Col, b: Col) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
 
export function onBoard(m: BrandMark, board: Col, ink: Col): BrandMark {
  if (m.layers.length < 2 || apart(tint(m.layers[0][0], ink), board) >= 46) return m; const own = `#${board.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`; return { ...m, layers: m.layers.map(([c, at, loops]) => { const t = tint(c, ink); return [apart(t, board) < 46 ? 'ink' : apart(t, ink) < 46 ? own : c, at, loops] as typeof m.layers[number]; }) };
}
 
export const fits = (m: BrandMark, w: number, h: number) => Math.min(h, w / m.w);
export const SIZE: [number, number] = BOOK.size as [number, number];
