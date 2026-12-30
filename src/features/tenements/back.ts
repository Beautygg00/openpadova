import { rnd } from '../../core/shapes';
import { BRICK, DOOR, DROVED, HARL, IRON, SLAB, SLATE, paint, type Pen } from './pen';
import type { House } from './house'; import { storey, type Coat, type Seg } from './front'; import { OPEN, PARTY, outline, type Wall } from './plan'; import type { Roof } from './roof'; import { blocks } from './door';
const piece = (w: Wall, a: number, b: number, lights: number, part: number, flat: number): Seg => ({ x0: w.x + w.ux * a, z0: w.z + w.uz * a, x1: w.x + w.ux * b, z1: w.z + w.uz * b, len: b - a, lights, strip: null, front: null, part, flat });
export const isBack = (h: House, w: Wall) => { const m = h.main!; return m.ux * w.ux + m.uz * w.uz < -.6; };
export function backDoor(h: House): { wall: Wall; u: number } | null { let best: Wall | null = null; if (h.b.kind || !h.fronts.some(f => f.main)) return null; for (const w of h.walls) if (w.face === OPEN && isBack(h, w) && w.len > 4.5 && (!best || w.len > best.len)) best = w; return best && { wall: best, u: best.len / 2 }; }
export function stairOut(h: House, w: Wall): number { return h.b.kind || h.floors.length < 4 || w.len < 9 || h.family === 'warehouse' ? 0 : rnd(h.row, 170) < .45 ? 1.15 : 0; }
export function backs(h: House, c: Coat, o: Pen, roof: Roof, fine: boolean) {
  const low = h.b.base, eave = h.eave, n = h.floors.length - 1, door = backDoor(h), R = (k: number) => rnd(h.b.id, k); const front = new Set(h.fronts.map(f => f.wall));
  h.walls.forEach((w, k) => {
    const rim = roof.rims[k]; if (rim) { o.frame(w.x, w.z, w.ux, w.uz); o.use(w.face === PARTY || !front.has(w) ? c.gable : c.stone, front.has(w) ? h.upper : h.gable, c.course); o.stain(0, 0); o.fan(rim, 0); }
    if (front.has(w)) return;
    if (w.face === PARTY) {
      const other = h.next.get(k), from = Math.max(low, other ? Math.min(other.eave, eave) - .3 : (h.b.lo + h.b.hi) / 2 + w.cover - .3); if (from > eave - .02) return;
      o.frame(w.x, w.z, w.ux, w.uz); o.room(16); o.use(c.gable, h.gable, c.course); o.stain(rim ? 0 : .3, from <= low ? .6 : .2); o.rect(0, w.len, from, eave); if (fine && eave - from > 5 && w.len > 6 && R(150 + k) < .7) ghosts(h, c, o, w, from, k); return;
    }
    if (isBack(h, w) && w.len > 2.4) rear(h, c, o, w, door?.wall === w ? door.u : -1, fine);
    else {
      const m = Math.max(1, Math.round(w.len / 3.2)), some = w.len > 3 && R(110 + k) < .55, at = R(120 + k) * m | 0;
      for (let q = 0; q < m; q++) for (let f = 0; f < n; f++) { const y0 = f ? h.floors[f] : low, y1 = f === n - 1 ? eave : h.floors[f + 1], fl = h.floors[f]; storey(o, h, c, piece(w, w.len * q / m, w.len * (q + 1) / m, some && q === at ? 1 : 0, 2, 20), { tone: c.gable, y0, y1, s: fl + .95, t: Math.min(fl + 2.45, y1 - .35), floor: f, surface: h.gable, top: f === n - 1 && !rim, sillBand: false, lintelBand: false, pipe: -9, dress: 0 }, fine); }
      if (fine && !some && n > 1 && w.len > 7 && R(150 + k) < .45) { o.frame(w.x, w.z, w.ux, w.uz); ghosts(h, c, o, w, h.hi + .3, k); }
    }
  });
  for (const r of h.b.rings.slice(1)) for (const w of outline(r.pts, r.face, r.cover, false).walls) if (w.face !== PARTY) rear(h, c, o, w, -1, fine);
}
function ghosts(h: House, c: Coat, o: Pen, w: Wall, from: number, k: number) {
  const PAPER = [[150, 168, 158], [186, 160, 146], [170, 158, 122], [148, 152, 172], [176, 172, 160]], q = (i: number) => rnd(h.b.id * 5 + k, 160 + i); o.room(500); for (const at of w.len > 9.5 ? [.27, .73] : [.5]) {
    const u = w.len * at + q(at * 10 | 0) - .5; for (let f = 1; f < h.floors.length - 1; f++) {
      const y = h.floors[f], e = f * 7 + (at * 20 | 0); if (y < from + .1 || q(e) < .18) continue; const a = u - .95 - q(e + 1) * .7, b = u + .95 + q(e + 2) * .7, t = Math.min(h.floors[f + 1] - .35, h.eave - .2); o.use(paint(PAPER[q(e + 3) * 5 | 0], .55), HARL, q(e)); o.stain(.6, .5);
      const n = 6, edge = (i: number, s: number) => s * (q(e * 9 + i) * .45); for (let i = 0; i < n; i++) o.rect(a + edge(i, 1), b + edge(i + 20, -1), y + (t - y) * i / n, y + (t - y) * (i + 1) / n, .014);
      o.use(paint([112, 104, 92], .8), DROVED, c.course); o.stain(.2, .2); o.rect(u - .68, u + .68, y + .02, y + 1.28, .03); o.use(paint([128, 100, 88], .5), BRICK, .3); o.stain(.8, .3); o.rect(u - .46, u + .46, y + .02, y + 1.04, .042); o.use(paint([92, 84, 74], .5), SLAB, 0); o.rect(Math.max(.1, u - 2), Math.min(w.len - .1, u + 2), y - .24, y - .06, .012); o.use(paint([92, 84, 76], .8), HARL, 0); o.stain(1, 0); o.rect(u - .2, u + .16, y + 1.28, t, .022);
    } }
}
function rear(h: House, c: Coat, o: Pen, w: Wall, stair: number, fine: boolean) {
  const n = h.floors.length - 1, low = h.b.base, eave = h.eave, yard = h.pave(w.x + w.ux * w.len / 2 - w.uz, w.z + w.uz * w.len / 2 + w.ux), R = (k: number) => rnd(h.b.id + (w.x * 7 | 0), 130 + k), cuts: number[] = [0]; const split = (a: number, b: number) => { const m = Math.max(1, Math.round((b - a) / 2.7)); for (let k = 1; k <= m; k++) cuts.push(a + (b - a) * k / m); };
  if (stair > 0) { split(0, stair - 1.1); cuts.push(stair + 1.1); split(stair + 1.1, w.len); } else split(0, w.len);
  const base = { tone: c.rear, surface: h.back, sillBand: false, lintelBand: false, pipe: -9, dress: 0 as const, bare: true };
  for (let k = 0; k + 1 < cuts.length; k++) {
    const a = cuts[k], b = cuts[k + 1], mid = stair > a && stair < b;
    if (mid) {
      const out = stairOut(h, w), nx = -w.uz * out, nz = w.ux * out, at = (p: number, q: number, l: number, side = 0): Seg => { const e = piece(w, p, q, l, 0, 40); if (side >= 0) { e.x0 += nx; e.z0 += nz; } if (side <= 0) { e.x1 += nx; e.z1 += nz; } e.len = Math.hypot(e.x1 - e.x0, e.z1 - e.z0); return e; };
      if (out) { const c1 = .55; for (const [p, q, s] of [[a, a + c1, -1], [b - c1, b, 1]]) storey(o, h, c, at(p, q, 0, s), { ...base, y0: low, y1: eave, s: 0, t: 0, floor: 1, top: true }, fine); o.frame(w.x, w.z, w.ux, w.uz); o.room(40); const e = .16, d = out + e, y = eave - .02, t = eave + 1.5, m = (a + b) / 2; o.use(c.slate, SLATE, c.seed); o.stain(0); o.quad(a + c1 - .06, y, d, b - c1 + .06, y, d, m, t, -.9, m, t, -.9); o.quad(a - e, y, 0, a + c1 - .06, y, d, m, t, -.9, m, t, -.9); o.quad(b - c1 + .06, y, d, b + e, y, 0, m, t, -.9, m, t, -.9); if (fine) blocks.push(o.X(a, 0), o.Z(a, 0), o.X(b, 0), o.Z(b, 0), out); }
      const mine = (l: number) => out ? at(a + .55, b - .55, l) : piece(w, a, b, l, 0, 40);
      let y0 = low; for (let f = 0; f < n; f++) { const half = h.floors[f] + (h.floors[f + 1] - h.floors[f]) * .62, y1 = f === n - 1 ? eave : half + (h.floors[f + 1] - h.floors[f]) * .75; storey(o, h, c, mine(f === n - 1 || half < yard + 2.45 ? 0 : 1), { ...base, bare: f < n - 1, y0, y1, s: half, t: Math.min(half + 1.9, y1 - .4), floor: f, top: f === n - 1 }, fine); y0 = y1; }
      o.frame(w.x + nx, w.z + nz, w.ux, w.uz); o.room(60); const y = yard - .1; if (n > 0) { o.pane(paint([62, 78, 66]), DOOR, h.seed, stair - .5, stair + .5, y + .1, y + 2.15, .03); if (fine) { o.use(c.dress, 0, c.course); o.box(stair - .72, stair - .5, y, y + 2.4, 0, .05, 13); o.box(stair + .5, stair + .72, y, y + 2.4, 0, .05, 13); o.box(stair - .5, stair + .5, y + 2.15, y + 2.4, 0, .05, 33); } }
    } else {
      const small = R(k) < .34; for (let f = 0; f < n; f++) { const fl = f ? h.floors[f] : Math.max(h.floors[0], yard), y1 = f === n - 1 ? eave : h.floors[f + 1]; storey(o, h, c, piece(w, a, b, R(k * 9 + f) < .96 ? 1 : 0, small ? 2 : 0, 20 + k * 2), { ...base, y0: f ? h.floors[f] : low, y1, s: small ? fl + 1.25 : fl + .95, t: Math.min(fl + 2.65, y1 - .3), floor: f, bare: f < n - 1, top: f === n - 1 }, fine); }
    }
    if (fine && k && (k % 2 || mid)) { o.frame(w.x, w.z, w.ux, w.uz); o.use(k % 4 ? c.pipe : paint([92, 96, 94]), IRON, c.seed); o.round(a, .11, yard - .1, eave - (k % 4 ? .1 : -.9), .055, .055, 6); o.room(80); for (let f = 1; f < n; f++) { const y = h.floors[f] + .35; o.quad(a, y, .07, a + .75, y + .22, .07, a + .75, y + .3, .07, a, y + .08, .07); o.quad(a, y + .08, .07, a + .75, y + .3, .07, a + .75, y + .3, 0, a, y + .08, 0); } }
  }
  if (fine) { o.frame(w.x, w.z, w.ux, w.uz); o.room(40); o.use(c.pipe, IRON, c.seed); o.box(-.02, w.len + .02, eave - .02, eave + .09, .02, .16, 57); }
}
