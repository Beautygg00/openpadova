import { rnd } from '../../core/shapes';
import { CHANNEL, DARK, DROVED, FIXED, HARL, IRON, LEAD, LOW, LOW2, LOWG, PAINT, ROCKFACE, SLAB, SLATE, TOP, TOP2, TOPG, TOPL, UPVC, WHOLE, ASHLAR, mitred, paint, type Pen } from './pen';
import { LIVES } from './models'; import { INSET, type Front, type House, type Strip } from './house'; import { doorway } from './door'; import { beside, rails, casing, dirt, eaves, ends, over, sash, splash, trim } from './worked'; import { head } from './roof'; import { plot } from './plot'; import type { Crown } from './styles';
export interface Seg { x0: number; z0: number; x1: number; z1: number; len: number; lights: number; strip: Strip | null; front: Front | null;   part: number; flat: number }
export interface Line { segs: Seg[]; path: number[]; n: number; closed: boolean }
export interface Coat { stone: number; dress: number; ledge: number; rear: number; gable: number; slate: number; pipe: number; seed: number; course: number; sash: number[]; mend: number }
export function coat(h: House): Coat {
  const s = h.soot; return { stone: paint(h.stone, s), dress: paint(h.dress, s * .9), ledge: paint(h.dress, Math.min(1, s + .2)), rear: paint(h.rear, .35 + s * .4), gable: paint(h.gableTone, .25 + s * .4), slate: paint(h.slate, .4), pipe: paint(h.pipe), seed: h.seed, course: ((rnd(h.row, 60) * 15.99 | 0) * 16 + (h.wear * 15.99 | 0)) / 255, sash: h.sashes.map(c => paint(c)), mend: rnd(h.b.id, 61) };
}
function seg(out: Seg[], x0: number, z0: number, x1: number, z1: number, lights: number, strip: Strip | null, front: Front | null, part: number, flat = 0) { const len = Math.hypot(x1 - x0, z1 - z0); if (len > .02) out.push({ x0, z0, x1, z1, len, lights, strip, front, part, flat }); }
export function lines(h: House, bays: boolean): Line[] {
  const F = h.fronts, end = (f: Front) => [f.wall.x + f.wall.ux * f.wall.len, f.wall.z + f.wall.uz * f.wall.len], after = F.map(f => { const e = end(f); return F.findIndex(g => g !== f && Math.abs(g.wall.x - e[0]) + Math.abs(g.wall.z - e[1]) < .1); }), before = F.map((_, k) => after.indexOf(k)), done = new Set<number>(), out: Line[] = [];
  for (const start of [...F.keys()].sort((a, b) => (before[a] < 0 ? 0 : 1) - (before[b] < 0 ? 0 : 1))) {
    if (done.has(start)) continue; const segs: Seg[] = []; let k = start, closed = false;
    for (;;) {
      done.add(k); const f = F[k], w = f.wall, X = (u: number, o: number) => w.x + w.ux * u - w.uz * o, Z = (u: number, o: number) => w.z + w.uz * u + w.ux * o, put = (a: number, ao: number, b: number, bo: number, lights: number, s: Strip | null, part: number, flat = 0) => seg(segs, X(a, ao), Z(a, ao), X(b, bo), Z(b, bo), lights, s, f, part, flat);
      if (!f.strips.length) put(bays ? f.trimA : 0, 0, bays ? w.len - f.trimB : w.len, 0, 0, null, 0);
      f.strips.forEach((s, i) => {
        const a = !bays && !i ? 0 : s.a, b = !bays && i === f.strips.length - 1 ? w.len : s.b;
        if (!bays || !s.out) put(a, 0, b, 0, bays || !s.out ? s.lights : Math.min(2, s.lights), s, 0, s.flat);
        else if (s.kind === 'bow') { const l = b - a, r = (l * l / 4 + s.out * s.out) / (2 * s.out), half = Math.asin(l / 2 / r), at = [0, .1, .366, .634, .9, 1].map(q => (q * 2 - 1) * half); for (let q = 0; q < 5; q++) put((a + b) / 2 + Math.sin(at[q]) * r, Math.cos(at[q]) * r - r + s.out, (a + b) / 2 + Math.sin(at[q + 1]) * r, Math.cos(at[q + 1]) * r - r + s.out, q % 4 ? 1 : 0, s, q % 4 ? 1 : 2, s.flat); }
        else { put(a, 0, a + s.slant, s.out, 1, s, 2, s.flat); put(a + s.slant, s.out, b - s.slant, s.out, s.lights, s, 1, s.flat); put(b - s.slant, s.out, b, 0, 1, s, 2, s.flat); }
      });
      const c = bays ? h.corners.find(c => c.left === k) : undefined; if (c) {
        const g = F[c.right], x0 = X(w.len - f.trimB, 0), z0 = Z(w.len - f.trimB, 0), x1 = g.wall.x + g.wall.ux * g.trimA, z1 = g.wall.z + g.wall.uz * g.trimA;
        if (c.shape === 'cut') seg(segs, x0, z0, x1, z1, 1, null, null, 1, 6); else { const [cx, cz] = tower(h, c), a0 = Math.atan2(z0 - cz, x0 - cx); let a1 = Math.atan2(z1 - cz, x1 - cx); while (a1 > a0) a1 -= Math.PI * 2; const n = Math.max(3, Math.round((a0 - a1) * c.r / .98)); for (let q = 0; q < n; q++) { const p = a0 + (a1 - a0) * q / n, r = a0 + (a1 - a0) * (q + 1) / n; seg(segs, cx + Math.cos(p) * c.r, cz + Math.sin(p) * c.r, cx + Math.cos(r) * c.r, cz + Math.sin(r) * c.r, 1, null, null, 2, 6); } }
      }
      const q = after[k]; if (q < 0) break; if (done.has(q)) { closed = q === start; break; } k = q;
    }
    if (!segs.length) continue; const xz: number[] = [segs[0].x0, segs[0].z0]; for (const s of segs) xz.push(s.x1, s.z1); const path: number[] = [], n = mitred(xz, path, closed); out.push({ segs, path, n, closed });
  }
  return out;
}
export function tower(h: House, c: House['corners'][number]): [number, number] {
  const w = h.fronts[c.left].wall, v = h.fronts[c.right].wall, turn = Math.acos(Math.max(-1, Math.min(1, w.ux * v.ux + w.uz * v.uz))), back = w.len - INSET / Math.tan((Math.PI - turn) / 2); return [w.x + w.ux * back + w.uz * INSET, w.z + w.uz * back - w.ux * INSET];
}
const BELT = [0, -.13, .045, -.13, .045, -.02, .1, .03, .1, .09, 0, .15], SILL = [0, -.17, .04, -.17, .04, -.03, .085, 0, .085, .035, 0, .06], LINTEL = [0, 0, .035, 0, .035, .1, .075, .14, .075, .17, 0, .2];
const CORNICE = [0, -.5, .035, -.5, .035, -.24, .1, -.17, .12, -.1, .5, -.06, .5, .07, .57, .14, .57, .2, 0, .28], LIGHT = [0, -.34, .05, -.34, .05, -.18, .12, -.1, .32, -.05, .32, .06, .37, .1, 0, .17], FAR_CORNICE = [0, -.18, .5, 0, .57, .2, 0, .28];
const RHONE = [.36, .2, .5, .19, .54, .29, .4, .3, .36, .24], BLOCK = [.02, .2, .02, .72, .06, .74, .06, .86, -.3, .88], FAR_BLOCK = [.02, .2, .04, .88, -.3, .88], PLINTH = [0, -6, .07, -6, .07, -.08, 0, 0];
const lamp = (h: House, floor: number, flat: number, k = 0) => rnd(h.b.id * 31 + floor * 7 + (flat >> 1), 70 + k);
const pane = (h: House, floor: number, flat: number, k: number) => ((rnd(h.b.id * 31 + floor * 7, 74 + flat) * 63.99 | 0) * 4 + (k & 3)) / 255;
function joinery(h: House, floor: number, flat: number): { col: number; top: number; low: number; upvc: boolean } {
  const r = lamp(h, floor, flat, 1), col = r < .72 ? 0 : 1 + (r * 53 | 0) % 7;
  if (r > .72 - LIVES[h.life].plastic && r < .72) return { col: 0, top: 0, low: 0, upvc: true }; const old = r < .5 ? h.sash : h.style.sash[r * 97 % h.style.sash.length | 0][0]; return { col, top: old[0], low: old[1], upvc: false };
}
interface State { up: number; down: number; shut: 0 | 1 | 2 }
function state(h: House, floor: number, flat: number, k: number): State { const r = rnd(h.b.id * 131 + floor * 37 + flat * 11 + k * 5, 84), s = LIVES[h.life].shut; if (flat < 20 && floor < 8 && r > 1 - s) return { up: 0, down: 0, shut: r > 1 - s * .4 ? 2 : 1 }; return { up: r < .025 ? .06 + r * 6 : 0, down: r > .02 && r < .055 ? .06 + (r - .02) * 4 : 0, shut: 0 }; }
export function sashes(o: Pen, h: House, c: Coat, a: number, b: number, s: number, t: number, w: number, floor: number, flat: number, k: number) {
  const j = joinery(h, floor, flat), col = c.sash[j.col & 7], seed = pane(h, floor, flat, k), m = (s + t) / 2; if (b - a > 1.45 && !j.upvc) { j.top = TOP2; j.low = LOW2; } const q = state(h, floor, flat, k); o.light(.8); o.room(200);
  if (j.upvc) { o.pane(col, UPVC, seed, a, b, s, t, w - .02); o.use(col, PAINT, seed); const e = .062, y = s + (t - s) * .7, W = w + .035; for (const [a0, b0, s0, t0] of [[a, a + e, s, t], [b - e, b, s, t], [a + e, b - e, s, s + e], [a + e, b - e, t - e, t], [a + e, b - e, y - .035, y + .035]]) o.box(a0, b0, s0, t0, w - .02, W, 61); o.light(1); return; }
  if (q.up || q.down) {
    const up = Math.min(q.up, (t - s) * .3), down = Math.min(q.down, (t - s) * .2), rail = (y0: number, y1: number, low: number, d: number, pat: number) => { o.pane(col, pat, seed, a, b, y0, y1, d); o.use(col, PAINT, seed); o.light(.85); o.box(a - .01, a + .05, y0, y1, d - .02, d + .025, 5); o.box(b - .05, b + .01, y0, y1, d - .02, d + .025, 9); o.box(a + .05, b - .05, y0, y0 + low, d - .02, d + .028, 49); o.box(a + .05, b - .05, y1 - .05, y1, d - .02, d + .025, 49); };
    o.light(.3); o.use(ROOM, PAINT, 0); o.rect(a, b, s, t, w - .11); o.light(.8); rail(m - .02 - down, t - down, .042, w + .012, j.top); rail(s + up, m + .02 + up, .085, w - .045, j.low); o.light(1); return;
  }
  sash(o, h, a, b, s, t, -w, j.top, j.col); o.pane(col, j.top, seed, a, b, m, t, w); o.pane(col, j.low, seed, a, b, s, m, w - .05); o.use(col, PAINT, seed); o.light(.5); o.flat(-1, m - .022, a, b, w - .05, w + .006); o.light(.85); o.rect(a, b, m - .022, m + .022, w + .006); o.light(1);
}
interface Hole { a: number; b: number }
const holes: Hole[] = [];
function lights(g: Seg, floor: number): void {
  holes.length = 0; const n = g.lights, L = g.len, s = g.strip; if (!n) return; let win = s && g.part === 2 ? [s.kind === 'bow' ? .8 : .62] : s ? floor || !s.low ? s.win : s.low : g.part ? [g.flat === 6 ? .78 : .72] : Array.from({ length: n }, () => n === 1 ? 1.05 : .9);
  const mull = g.part ? .2 : .26, edge = g.part === 2 ? .14 : g.part ? .16 : .3, room = L - edge * 2 - mull * (win.length - 1); let sum = 0; for (const w of win) sum += w; if (room < .34 * win.length) { if (win.length < 2) return; win = [Math.min(1, L - edge * 2)]; sum = win[0]; if (sum < .4) return; } const k = Math.min(1, room / sum), all = sum * k + mull * (win.length - 1); let a = (L - all) / 2; for (const w of win) { holes.push({ a, b: a + w * k }); a += w * k + mull; }
}
  const ROOM = paint([92, 78, 62], .2);
  const BOARD = paint([128, 110, 84], .35);
const sooty = (col: number, by: number) => (col & 0xffffff) | Math.min(255, (col >>> 24) + by) << 24;
export interface Storey {   tone: number; y0: number; y1: number; s: number; t: number; floor: number; surface: number; top: boolean;   sillBand: boolean; lintelBand: boolean; pipe: number;   bare?: boolean;   dress: number }
export function storey(o: Pen, h: House, c: Coat, g: Seg, q: Storey, fine: boolean) {
  const { y0, y1, s, t, floor } = q, L = g.len, geo = h.family === 'georgian'; if (t - s > .7) lights(g, floor); else holes.length = 0; const n = holes.length, stone = () => o.use(g.part === 2 ? sooty(q.tone, 40) : q.tone, q.surface, c.course), soot = (fine ? .5 : 1) * (g.flat >= 20 ? q.top ? .9 : .06 : g.part === 2 ? 1 : q.top ? .95 : .5);
  o.frame(g.x0, g.z0, (g.x1 - g.x0) / L, (g.z1 - g.z0) / L); o.room(220 + n * 220); stone(); o.stain(soot, floor ? 0 : .5);
  if (!fine) { o.rect(0, L, y0, y1); for (let k = 0; k < n; k++) { const j = joinery(h, floor, g.flat); o.light(.75); o.pane(c.sash[j.col & 7], WHOLE, pane(h, floor, g.flat, k), holes[k].a, holes[k].b, s, t, .02); o.light(1); } return; }
  o.span(y0, y1); const face = (a: number, b: number, y0: number, y1: number) => o.rect(a, b, y0, y1), pier = (a: number, b: number) => {
    if (q.pipe > a - .01 && q.pipe < b + .01) { const l = Math.max(a, q.pipe - .55), r = Math.min(b, q.pipe + .55); if (l > a) face(a, l, y0, y1); if (r < b) face(r, b, y0, y1); o.leak(soot, .35 + c.mend * .65); o.beside(l, q.pipe, y0, y1, q.pipe); o.beside(q.pipe, r, y0, y1, q.pipe); stone(); o.stain(soot, floor ? 0 : .5); } else face(a, b, y0, y1);
  };
  dirt(o, h, g, q, n ? holes[0].a : 1, n ? holes[n - 1].b : 0, holes.slice()); if (!n) { pier(0, L); o.span(); return; }
  const a = holes[0].a, b = holes[n - 1].b, r = h.reveal, margin = h.family === 'plain' || q.surface !== ASHLAR && q.surface !== CHANNEL ? .16 : 0; pier(0, a - margin); pier(b + margin, L);
  o.rect(a - margin, b + margin, t + (margin ? .3 : 0), y1); o.rect(a - margin, b + margin, y0, s - .01); o.span(); o.use(c.dress, ASHLAR, c.course); o.stain(.3, 0);
  if (margin) { o.rect(a - margin, a, s - .01, t); o.rect(b, b + margin, s - .01, t); o.stain(.2, 0); o.rect(a - margin, b + margin, t, t + .3); }
  for (let k = 1; k < n; k++) { o.stain(.15, 0); o.rect(holes[k - 1].b, holes[k].a, s - .01, t); }
  const own = holes.slice(); for (let k = 0; k < n; k++) {
    const e = own[k], id = g.part === 2 ? 3 : k, st = state(h, floor, g.flat, id); if (n > 1 || g.part) st.shut = 0; o.use(c.dress, ASHLAR, c.course); o.stain(.5, .3); const d = st.shut === 2 ? .09 : r; o.light(.66); o.side(1, e.a, s, t, -d, 0); o.side(-1, e.b, s, t, -d, 0); o.light(.42); o.flat(-1, t, e.a, e.b, -d, 0); o.light(.9); o.use(c.ledge, ASHLAR, c.course); o.quad(e.a, s, .0, e.b, s, .0, e.b, s + .045, -d, e.a, s + .045, -d); o.light(1);
    if (st.shut === 2) { o.use(c.stone, h.upper, c.course); o.stain(.5, .2); o.rect(e.a, e.b, s, t, -.09); } else if (st.shut === 1) { o.use(BOARD, PAINT, .3); o.stain(.4, .5); const y = s + (t - s) * .5; o.rect(e.a, e.b, s, y - .004, -.14); o.rect(e.a, e.b, y + .004, t, -.136); o.use(0, IRON, 0); o.rect(e.a, e.b, y - .004, y + .004, -.15); } else sashes(o, h, c, e.a, e.b, s + .035, t, -r + .06, floor, g.flat, id);
  }
  casing(o, g, q, h, a, b); if (!q.sillBand && g.part) { o.use(c.ledge, ASHLAR, c.course); o.stain(.25, 0); o.box(a - .1, b + .1, s - .15, s, 0, .085, 61); }
}
export function fronts(h: House, c: Coat, o: Pen, cut: Pen, fine: boolean) {
  const S = (k: number) => rnd(h.row, k), f = h.family, n = h.floors.length - 1, low = h.b.base, eave = h.eave, corbelled = corbelledOf(h), up = lines(h, true), street = corbelled && n > 1 ? lines(h, false) : up, single = n < 2, blockTop = h.parapet === 'gutter' ? 0 : .88;
  const M = h.model, T = M.tall, at = (k: number) => { const y = h.floors[k], up = h.floors[k + 1], s = y + Math.min(M.sill, (up - y) * .25), tall = k === n - 1 && n > 1 ? T[T.length - 1] : T[Math.min(k, T.length - 2)]; return { s, t: Math.min(s + tall, up - (k === n - 1 ? Math.max(.12, .5 - (eave - up)) : .46)) }; };
  const sillBand = f === 'bayed' ? S(64) < .75 : f === 'baronial' ? S(64) < .5 : f === 'terrace' ? S(64) < .5 : f === 'hooded' ? S(64) < .45 : false, lintelBand = f === 'bayed' && S(65) < .55, dressOf = (k: number, g: Seg) => g.part ? 0 : f === 'hooded' ? k === 1 ? S(66) < .3 ? 3 : 2 : k === 2 && S(67) < .6 ? 2 : k ? 1 : 0 : f === 'georgian' ? k === 1 ? S(66) < .35 ? 3 : 2 : 0 : f === 'terrace' ? k === 1 ? 2 : k ? 1 : 0 : f === 'baronial' ? k === 1 && S(66) < .5 ? 2 : 0 : f === 'bayed' && k === 1 && S(66) < .4 ? 2 : 0;
  for (const l of street) for (const g of l.segs) {
    if (h.shop) { const L = g.len; o.frame(g.x0, g.z0, (g.x1 - g.x0) / L, (g.z1 - g.z0) / L); o.room(16); o.use(c.stone, ASHLAR, c.course); o.stain(.3, .3); { const nx = o.nx * .4, nz = o.nz * .4, foot = Math.max(h.pave(g.x0 + nx, g.z0 + nz), h.pave(g.x1 + nx, g.z1 + nz)) + 4.3; o.rect(0, L, low, fine && !g.part && h.floors[1] - foot > 2.1 ? foot : Math.min(h.shop, eave)); } if (h.shop < h.floors[1] || fine) { o.stain(.2); const cutUp = fine && !g.part && h.floors[1] - Math.max(h.pave(g.x0 + o.nx * .4, g.z0 + o.nz * .4), h.pave(g.x1 + o.nx * .4, g.z1 + o.nz * .4)) - 4.3 > 2.1; if (!cutUp) o.rect(0, L, h.shop, h.floors[1]); if (fine) { const mx = (g.x0 + g.x1) / 2 + o.nx * .4, mz = (g.z0 + g.z1) / 2 + o.nz * .4; const y = Math.min(h.shop, Math.max(h.pave(mx, mz), h.pave(g.x0 + o.nx * .4, g.z0 + o.nz * .4), h.pave(g.x1 + o.nx * .4, g.z1 + o.nz * .4)) + 4.3), top = h.floors[1]; if (top - y > 2.1 && !g.part) storey(o, h, c, g, { tone: c.stone, y0: y, y1: top, s: y + .55, t: Math.min(y + 2.7, top - .5), floor: 1, surface: h.upper, top: false, sillBand: false, lintelBand: false, pipe: -9, dress: 0 }, true); else over(o, h, g, y, top); } } continue; }
    const q = at(0), sunk = g.front?.sunk ?? [], y1 = single ? eave : h.floors[1], pipe = pipeOf(h, g), d = g.strip?.kind === 'door' ? g.front!.doors.find(d => g.front!.strips[d.strip] === g.strip) : undefined, mid = h.pave((g.x0 + g.x1) / 2 - (g.z1 - g.z0) / g.len * .4, (g.z0 + g.z1) / 2 + (g.x1 - g.x0) / g.len * .4), foot = h.cellar || sunk.length ? h.floors[0] : low, wall = h.painted ? paint(h.painted, h.soot * .5) : c.stone, made = h.painted ? HARL : h.ground;
    sunk.forEach((y, i) => { if (d && !i) return; const up = sunk[i + 1] ?? h.floors[0]; storey(o, h, c, g, { tone: wall, y0: i ? y : low, y1: up, s: Math.max(y + .72, mid + .45), t: Math.min(y + 2.75, up - .42), floor: 0, surface: made, top: false, bare: true, sillBand: false, lintelBand: false, pipe, dress: 0 }, fine); });
    if (d) { doorway(h, c, o, cut, g, d, low, sunk.length ? sunk[1] ?? h.floors[0] : y1, fine); if (!sunk.length) continue; }
    storey(o, h, c, g, { tone: wall, y0: foot, y1, s: Math.max(q.s, mid + .45), t: q.t, floor: 0, surface: made, top: single, sillBand: false, lintelBand: false, pipe, dress: 0 }, fine);
    if (d) continue; if (fine) splash(o, h, g.len, mid - .03); if (h.cellar && !sunk.length) cellar(o, h, c, g, low, mid, fine); else if (fine) { o.use(c.dress, h.ground === CHANNEL ? ASHLAR : h.ground, c.course); o.stain(0, 1); o.room(16); o.box(0, g.len, low, mid + .34, 0, .06, g.part ? 1 : 13); o.stain(0, .22); o.quad(0, mid + .34, .06, g.len, mid + .34, .06, g.len, mid + .42, 0, 0, mid + .42, 0); }
  }
  if (h.shop && n > 1) for (const q of h.fronts) for (const s of q.strips) own(h, c, o, q, s, low, fine);
  for (const l of up) for (const g of l.segs) for (let k = 1; k < n; k++) { const q = at(k), hoist = g.strip?.letter === 'D'; if (hoist) q.s = h.floors[k] + .14; storey(o, h, c, g, { tone: c.stone, y0: h.floors[k], y1: k === n - 1 ? eave : h.floors[k + 1], s: q.s, t: q.t, floor: k, surface: h.upper, top: k === n - 1, sillBand, lintelBand, pipe: pipeOf(h, g), dress: dressOf(k, g) }, fine); if (hoist && fine) rails(o, h, g.len / 2, q.s, k === n - 1 ? eave : 0); }
  for (const l of up) {
    const caps = l.closed ? 0 : 3; if (fine) {
      o.use(c.ledge, ASHLAR, c.course); o.stain(.25, 0); for (let k = 1; k < n; k++) { if (k === 1 || f === 'bayed' || (f === 'georgian' && k === 2 && S(68) < .5) || f === 'terrace') o.sweep(l.path, l.n, BELT, h.floors[k], caps); const q = at(k); if (sillBand) o.sweep(l.path, l.n, SILL, q.s, caps); if (lintelBand) o.sweep(l.path, l.n, LINTEL, q.t + .06, caps); } if (sillBand && !h.shop && street === up && !h.cellar) o.sweep(l.path, l.n, BELT, at(0).t + .22, caps);
      if (h.cellar) o.sweep(l.path, l.n, BELT, h.floors[0], caps);
    }
    o.use(c.ledge, ASHLAR, c.course); o.stain(.2, 0); o.sweep(l.path, l.n, !fine ? FAR_CORNICE : f === 'plain' || f === 'villa' ? LIGHT : CORNICE, eave, caps);
    if (fine) for (const g of l.segs) eaves(o, h, g); if (blockTop) { o.use(c.dress, ASHLAR, c.course); o.stain(.4, .3); if (h.parapet === 'balustrade' && fine) balustrade(o, l, eave); else o.sweep(l.path, l.n, fine ? BLOCK : FAR_BLOCK, eave, caps); if (!l.closed) { o.stain(0); } }
    else if (fine) { o.use(c.pipe, IRON, c.seed); const thin = f === 'plain' || f === 'villa', e = thin ? -.02 : .15; o.sweep(l.path, l.n, RHONE.map((v, i) => i % 2 ? v + (thin ? -.1 : 0) : v + e), eave, caps); }
    if (corbelled && n > 1) corbels(h, c, o, l, h.floors[1], fine); bayTops(h, c, o, l, eave, fine);
  }
  if (fine) { pipes(h, c, o, cut); weeds(h, cut, up); clutter(h, c, o, cut, up); ends(o, h, h.fronts); } for (const q of h.fronts) plot(h, c, o, cut, q, fine, (u, y, w, high, k) => tuft(cut, h, u, y, w, high, k)); for (const q of h.fronts) for (const s of q.strips) if (s.gable) gablet(h, c, o, q, s, fine); for (const k of h.corners) if (k.shape === 'tower') cap(h, c, o, k, fine);
}
function own(h: House, c: Coat, o: Pen, q: Front, s: Strip, low: number, fine: boolean) {
  const m = (s.a + s.b) / 2, w = q.wall; if (!s.lights || !q.own.some(e => m - e[0] > .75 && e[1] - m > .75) || !q.own.some(e => s.a > e[0] - .4 && s.b < e[1] + .4)) return; const e = .05, X = (u: number) => w.x + w.ux * u - w.uz * e, Z = (u: number) => w.z + w.uz * u + w.ux * e, g: Seg = { x0: X(s.a), z0: Z(s.a), x1: X(s.b), z1: Z(s.b), len: s.b - s.a, lights: Math.min(2, s.lights), strip: s, front: q, part: 0, flat: s.flat }, y = h.pave(w.x + w.ux * m - w.uz * .4, w.z + w.uz * m + w.ux * .4), top = Math.min(h.shop, y + 4.3);
  storey(o, h, c, g, { tone: c.stone, y0: low, y1: top, s: y + 1.05, t: Math.min(y + 3.35, top - .55), floor: 0, surface: h.ground, top: false, sillBand: false, lintelBand: false, pipe: -9, dress: 1 }, fine); o.use(c.ledge, ASHLAR, c.course); o.stain(.3, .1); o.room(60); o.box(0, g.len, top - .02, top + .16, 0, .2, 61); o.box(0, g.len, top + .16, top + .24, 0, .1, 29); if (!fine) return; o.box(0, g.len, low, y + .42, 0, .07, 29); splash(o, h, g.len, y - .03);
}
function cellar(o: Pen, h: House, c: Coat, g: Seg, low: number, pave: number, fine: boolean) {
  const y = h.floors[0], t = y - .28, s = Math.max(pave + .08, t - (y - pave > 2.3 ? 1.75 : 1.1)); if (t - s > .4) lights(g, 0); else holes.length = 0; o.room(120); o.use(c.dress, ROCKFACE, c.course); o.stain(.3, 1); const L = g.len;
  if (!fine || !holes.length) { o.rect(0, L, low, y); if (!fine) for (const e of holes) o.pane(c.sash[0], WHOLE, .4, e.a, e.b, s, t, .02); return; }
  let u = 0; for (const e of holes) { o.use(c.dress, ROCKFACE, c.course); o.stain(.3, 1); o.rect(u, e.a, low, y); o.rect(e.a, e.b, low, s); o.rect(e.a, e.b, t, y); o.use(c.dress, ASHLAR, c.course); o.light(.5); o.side(1, e.a, s, t, -.2, 0); o.side(-1, e.b, s, t, -.2, 0); o.flat(-1, t, e.a, e.b, -.2, 0); o.flat(1, s, e.a, e.b, -.2, 0); o.pane(c.sash[0], FIXED, .37, e.a, e.b, s, t, -.17); o.light(1); u = e.b; } o.use(c.dress, ROCKFACE, c.course); o.stain(.3, 1); o.rect(u, L, low, y);
}
export function pipeOf(h: House, g: Seg): number {
  if (!g.front || g.part || !g.strip || g.front.wall.len < 5) return -9; const s = g.strip, f = g.front, last = f.strips.at(-1) === s; if (last && !f.trimB && h.family !== 'georgian') return g.len - .16; const i = f.strips.indexOf(s); if (h.family !== 'georgian' && i > 0 && f.strips[i - 1].out && g.lights < 2 && rnd(h.b.id, 80 + i) < .3) return .14; return -9;
}
function pipes(h: House, c: Coat, o: Pen, cut: Pen) {
  for (const l of lines(h, true)) for (const g of l.segs) {
    const u = pipeOf(h, g); if (u < 0) continue; const y0 = h.pave(g.x0 + (g.x1 - g.x0) * u / g.len - (g.z1 - g.z0) / g.len * .2, g.z0 + (g.z1 - g.z0) * u / g.len + (g.x1 - g.x0) / g.len * .2), top = h.eave - .05; o.frame(g.x0, g.z0, (g.x1 - g.x0) / g.len, (g.z1 - g.z0) / g.len); o.use(c.pipe, IRON, c.seed); const foot = h.shop ? h.shop + .1 : y0 + .2, e = .055;
    o.round(u, .15, foot, top - .42, .052, .052, 7); o.room(160); o.quad(u - .05, top - .44, .2, u + .05, top - .44, .2, u + .05, top + .2, .44, u - .05, top + .2, .44); o.quad(u - .05, top - .44, .1, u - .05, top - .44, .2, u - .05, top + .2, .44, u - .05, top + .2, .34); o.quad(u + .05, top - .44, .2, u + .05, top - .44, .1, u + .05, top + .2, .34, u + .05, top + .2, .44);
    o.box(u - .1, u + .1, top - .62, top - .4, .05, .24, 61); for (let y = foot + .5; y < top - .8; y += 1.83) o.box(u - .085, u + .085, y, y + .07, .02, .215, 61);
    beside(o, h, u, foot, top - .5);
    if (h.shop) continue; const y = foot, b = y0 + .07; o.quad(u - e, b, .3, u + e, b, .3, u + e, y + .04, .2, u - e, y + .04, .2); o.quad(u - e, y - .02, .1, u - e, b - .06, .22, u - e, b, .3, u - e, y + .04, .2); o.quad(u + e, b - .06, .22, u + e, y - .02, .1, u + e, y + .04, .2, u + e, b, .3); o.box(u - .08, u + .08, y, y + .08, .07, .23, 61);
    o.use(paint([112, 106, 98], .5), SLAB, c.seed); o.box(u - .19, u + .19, y0 - .05, y0 + .025, .16, .56, 29); o.use(paint([22, 22, 23]), IRON, 0); o.flat(1, y0 + .028, u - .13, u + .13, .22, .5); o.use(paint([64, 60, 56], .3), IRON, 0); for (let k = 0; k < 5; k++) o.flat(1, y0 + .034, u - .115 + k * .05, u - .09 + k * .05, .22, .5);
    cut.frame(g.x0, g.z0, o.ux, o.uz); tuft(cut, h, u - .16, y0, .1, .26, 7); tuft(cut, h, u + .13, y0, .3, .2, 8); if (rnd(h.b.id, 95) < .5) tuft(cut, h, u, top - .42, .2, .5, 9);
  }
}
function clutter(h: House, c: Coat, o: Pen, cut: Pen, up: Line[]) {
  const q = (k: number) => rnd(h.b.id, 500 + k), grey = paint([58, 58, 60]), y = h.floors[1] + .19; let k = 0; if (h.floors.length < 3) return;
  for (const l of up) for (const g of l.segs) {
    k++; const L = g.len; if (L < .5) continue; o.frame(g.x0, g.z0, (g.x1 - g.x0) / L, (g.z1 - g.z0) / L); o.room(120); if (h.wear > .35) { o.use(grey, IRON, 0); for (const d of h.wear > .7 ? [0, .035] : [0]) o.quad(0, y + d, .022, L, y + d, .022, L, y + d + .014, .022, 0, y + d + .014, .022); }
    if (h.wear > .5 && !g.part && g.lights && q(k) < .3) { const e = L / 2 + .72; if (e < L) { o.use(grey, IRON, 0); o.rect(e, e + .014, y, h.floors[2] + .5 + q(k + 40), .02); } }
    if (!h.shop && !h.cellar && !g.part && g.strip?.kind !== 'door' && L > 1.2 && q(k + 80) < .6) { const u = L * (.3 + q(k + 90) * .3), v = h.pave(g.x0, g.z0) + .62; o.use(paint([46, 40, 36], .4), IRON, 0); o.box(u, u + .23, v, v + .15, 0, .012, 29); o.use(paint([12, 12, 12]), IRON, 0); for (let r = 0; r < 4; r++) for (let s = 0; s < 6; s++) o.rect(u + .02 + s * .034, u + .038 + s * .034, v + .018 + r * .032, v + .038 + r * .032, .0125); }
    if (h.life === 'harmed' && !g.part && L > 1.6 && q(k + 200) < .34) {
      const f = (h.shop ? 1 : 0) + (q(k + 210) * (h.floors.length - 1 - (h.shop ? 1 : 0)) | 0), bare = Math.max(.35, (L - (g.strip?.win ?? []).reduce((s, w) => s + w + .26, 0)) / 2 - .3), a = q(k + 220) < .5 ? .04 : L - bare - .04, y0 = h.floors[f] + .25 + q(k + 230) * 1.3, high = .45 + q(k + 240) * .9; o.use(paint([146, 142, 132], .2 + q(k + 250) * .25), HARL, q(k + 260)); o.stain(.1, .1); o.room(40);
      for (let r = 0; r < 5; r++) o.rect(a + q(k * 7 + r) * bare * .3, a + bare - q(k * 7 + r + 9) * bare * .3, y0 + high * r / 5, y0 + high * (r + 1) / 5, .009);
    }
    if (h.life !== 'harmed' && !g.part && g.strip?.win.length === 1 && g.strip.kind === 'wall' && !h.shop && q(k + 300) < .07) {
      const f = Math.min(h.floors.length - 2, 1 + (q(k + 310) * 2 | 0)), M = h.model, v = h.floors[f] + Math.min(M.sill, (h.floors[f + 1] - h.floors[f]) * .25) + .01, w = g.strip.win[0] * .42, m = L / 2; o.use(paint(q(k + 320) < .5 ? [74, 52, 38] : [58, 66, 62], .2), PAINT, 0); o.box(m - w, m + w, v, v + .17, -.06, .12, 61); cut.frame(g.x0, g.z0, o.ux, o.uz); for (let r = 0; r < 5; r++) tuft(cut, h, m - w * .8 + w * .4 * r, v + .15, .03 + (r % 2) * .04, .24, 60 + k * 5 + r);
    }
    if (LIVES[h.life].plastic > .1 && !g.part && g.lights && h.wear > .3 && q(k + 120) < .1) {
      const f = 1 + (q(k + 130) * (h.floors.length - 2) | 0), u = Math.min(L - .1, L / 2 + .85), v = h.floors[f] + 1.1; o.use(paint([172, 172, 168], .3), PAINT, 0); o.box(u - .02, u + .02, v - .06, v, 0, .3, 63); const n = 12, r = .3, P: number[][] = []; for (let e = 0; e <= n; e++) { const p = e / n * Math.PI * 2; P.push([u + Math.cos(p) * r * .9, v + Math.sin(p) * r, .3 - Math.sin(p) * .1 + Math.cos(p) * .08]); } o.room(80); for (let e = 0; e < n; e++) { const [a, b, d] = P[e], [a1, b1, d1] = P[e + 1]; o.quad(u, v, .24, a, b, d, a1, b1, d1, a1, b1, d1); o.quad(u, v, .23, a1, b1, d1, a, b, d, a, b, d); } o.box(u - .012, u + .012, v - .24, v - .2, .3, .58, 63); o.use(paint([70, 70, 72]), PAINT, 0); o.box(u - .035, u + .035, v - .25, v - .16, .54, .64, 63);
    }
  }
}
function tuft(cut: Pen, h: House, u: number, y: number, w: number, high: number, k: number) {
  const r = rnd(h.b.id, 400 + k), s = high * (.7 + r * .5), v = cut.v; cut.room(16); cut.use(paint(r < .5 ? [70, 84, 44] : [88, 86, 50]), 2, r); cut.quad(u - s, y - .02, w + .03, u + s, y - .02, w - .03, u + s, y + s, w - .02, u - s, y + s, w + .05); for (const e of [0]) { cut.Q[v + e] = 0; cut.Q[v + e + 1] = 512; cut.Q[v + e + 2] = 512 | 512 << 16; cut.Q[v + e + 3] = 512 << 16; }
}
function weeds(h: House, cut: Pen, up: Line[]) {
  if (h.shop) return; let k = 0; for (const l of lines(h, up.length > 0 && !(h.floors.length > 2 && corbelledOf(h)))) for (const g of l.segs) {
    if (g.len < .3 || g.strip?.kind === 'door' || g.front?.plot) continue; const ux = (g.x1 - g.x0) / g.len, uz = (g.z1 - g.z0) / g.len, y = (u: number, w: number) => h.pave(g.x0 + ux * u - uz * w, g.z0 + uz * u + ux * w), e = h.cellar ? 0 : .06, n = Math.max(1, Math.ceil(g.len / 3)); cut.frame(g.x0, g.z0, ux, uz); cut.room(n * 4 + 40);
    for (let q = 0; q < n; q++) { const a = g.len * q / n, b = g.len * (q + 1) / n, v = cut.v, r = rnd(h.b.id, 440 + k), s = (m: number) => m * 512 | 0; cut.use(paint([62, 66, 44]), 3, r); cut.quad(a, y(a, e + .18) + .014, e + .2, b, y(b, e + .18) + .014, e + .2, b, y(b, e) + .03, e, a, y(a, e) + .03, e); cut.Q[v] = s(1) << 16; cut.Q[v + 1] = s(b - a) | s(1) << 16; cut.Q[v + 2] = s(b - a); cut.Q[v + 3] = 0; if (r < .4) { const u = a + (b - a) * rnd(h.b.id, 470 + k); tuft(cut, h, u, y(u, .1), e + .05, .1 + r * .35, 20 + k); } k++; }
  }
}
const corbelledOf = (h: House) => h.shop > 0 || (h.family !== 'villa' && h.family !== 'terrace' && rnd(h.row, 63) < h.style.bay.corbel) || h.floors.length < 3;
function balustrade(o: Pen, l: Line, y: number) {
  o.sweep(l.path, l.n, [.02, .2, .02, .36, -.24, .36], y, 3); o.sweep(l.path, l.n, [-.22, .94, .06, .94, .06, 1.08, -.26, 1.1], y, 3); for (const g of l.segs) { if (g.len < .5) continue; o.frame(g.x0, g.z0, (g.x1 - g.x0) / g.len, (g.z1 - g.z0) / g.len); const parts = Math.max(1, Math.round(g.len / 2.6)); for (let p = 0; p < parts; p++) { const a = g.len * p / parts, b = g.len * (p + 1) / parts; o.room(400); o.box(a, a + .22, y + .36, y + .94, -.24, .02, 15); o.box(b - .22, b, y + .36, y + .94, -.24, .02, 15); const k = Math.max(1, Math.round((b - a - .5) / .24)); for (let q = 0; q < k; q++) { const u = a + .3 + (b - a - .6) * (q + .5) / k; o.round(u, -.11, y + .36, y + .62, .045, .085, 6); o.round(u, -.11, y + .62, y + .94, .085, .04, 6); } } }
}
function corbels(h: House, c: Coat, o: Pen, l: Line, y: number, fine: boolean) {
  const list: { segs: Seg[]; ax: number; az: number }[] = []; for (const g of l.segs) { if (!g.part) continue; const p = list.at(-1), q = p?.segs.at(-1); if (p && q && q.strip === g.strip && (g.strip || Math.abs(q.x1 - g.x0) + Math.abs(q.z1 - g.z0) < .02) && !(g.strip === null && q.strip)) p.segs.push(g); else list.push({ segs: [g], ax: 0, az: 0 }); }
  for (const b of list) {
    const first = b.segs[0], last = b.segs.at(-1)!, tw = !first.strip, mx = (first.x0 + last.x1) / 2, mz = (first.z0 + last.z1) / 2; const pts: number[] = [first.x0, first.z0]; for (const g of b.segs) pts.push(g.x1, g.z1); const steps = fine ? [1, .94, .94, .72, .72, .42, .42, 0] : [1, 0], drop = fine ? [0, .05, .12, .21, .25, .35, .38, .5] : [0, .5], height = tw ? 1.5 : 1;
    let tx = mx, tz = mz; const chord = Math.hypot(last.x1 - first.x0, last.z1 - first.z0) || 1, ex = (last.x1 - first.x0) / chord, ez = (last.z1 - first.z0) / chord; o.frame(0, 0, 1, 0); o.use(c.dress, SLAB, c.course); o.stain(0, 0);
    const place = (k: number, q: number): [number, number] => { const x = pts[k * 2], z = pts[k * 2 + 1]; if (tw) return [tx + (x - tx) * (q * .8 + .2) , tz + (z - tz) * (q * .8 + .2)]; const u = chord / 2 + ((x - first.x0) * ex + (z - first.z0) * ez - chord / 2) * (.8 + .2 * q), w = -(x - first.x0) * ez + (z - first.z0) * ex; return [first.x0 + ex * u - ez * w * q, first.z0 + ez * u + ex * w * q]; }, m = pts.length / 2;
    for (let s = 0; s + 1 < steps.length; s++) for (let k = 0; k + 1 < m; k++) { const [ax, az] = place(k, steps[s + 1]), [bx, bz] = place(k + 1, steps[s + 1]), [cx, cz] = place(k + 1, steps[s]), [dx, dz] = place(k, steps[s]); o.light(steps[s] === steps[s + 1] ? 1 : .72); o.room(8); o.quad(ax, y - drop[s + 1] * height, az, bx, y - drop[s + 1] * height, bz, cx, y - drop[s] * height, cz, dx, y - drop[s] * height, dz); } o.light(1);
  }
}
function bayTops(h: House, c: Coat, o: Pen, l: Line, y: number, fine: boolean) {
  const slated = h.roofed && rnd(h.row, 69) < .45 && h.parapet === 'gutter'; for (const g of l.segs) { if (!g.strip || g.strip.gable || g.part !== 1 || g.strip.kind !== 'bay') continue; const s = g.strip, w = g.front!.wall, e = .36, t = y + .24; o.frame(w.x, w.z, w.ux, w.uz); o.room(20); void fine; const a = s.a - e, b = s.b + e, a1 = s.a + s.slant - .1, b1 = s.b - s.slant + .1, d = s.out + e;
    if (slated) { const u = (s.a + s.b) / 2, k = 1.35, r = -.7; o.use(c.slate, SLATE, c.seed); o.quad(a1, t, d, b1, t, d, u + .15, t + k, r, u - .15, t + k, r); o.quad(a, t, 0, a1, t, d, u - .15, t + k, r, u - .15, t + k, r); o.quad(b1, t, d, b, t, 0, u + .15, t + k, r, u + .15, t + k, r); }
    else { o.use(paint([128, 130, 132], .3), LEAD, c.seed); o.quad(a1, t, d, b1, t, d, b, t + .12, 0, a, t + .12, 0); } }
}
const PROFILE: Record<Crown, (f: number) => number> = { point: f => 1 - f * .93, chimney: f => 1 - f * .72, curve: f => f < .22 ? 1 - f * .5 : .89 * Math.sqrt(Math.max(.02, 1 - ((f - .22) / .79) ** 2)), step: f => 1 - Math.floor(f * 5 + 1e-6) / 5 * .8 };
function gablet(h: House, c: Coat, o: Pen, q: Front, s: Strip, fine: boolean) {
  const w = q.wall, kind = h.crown, more = s.out ? 0 : Math.min(.55, Math.max(0, s.a - q.trimA), Math.max(0, w.len - q.trimB - s.b)), a = s.a + s.slant * .55 - more, b = s.b - s.slant * .55 + more, d = Math.max(.05, s.out), y = h.eave + .26, W = b - a, H = Math.min(W * (kind === 'step' ? .74 : kind === 'curve' ? .56 : .66), 2.9), u = (a + b) / 2, back = -Math.min(h.depth * .5, 4.5), P = PROFILE[kind], half = W / 2, base = y - .3, T = .36; o.frame(w.x, w.z, w.ux, w.uz); o.room(900);
  o.use(c.stone, h.upper, c.course); o.stain(.3, .2); o.side(-1, a, base, y, Math.min(0, d - T), d); o.side(1, b, base, y, Math.min(0, d - T), d); o.rect(a, b, base, y, d);
  const wide = Math.min(.92, W * .3), wy = y + .22, wt = Math.min(y + H * .66, wy + 1.4), cuts = new Set<number>(kind === 'step' ? [0, .2, .4, .6, .8, 1] : kind === 'curve' ? [0, .11, .22, .4, .56, .7, .82, .92, 1] : [0, 1]); cuts.add((wy - y) / H).add((wt - y) / H); const F = [...cuts].filter(f => f >= 0 && f <= 1).sort((p, q) => p - q), X = (f: number) => half * P(f); o.span(y, y + H);
  for (let k = 0; k + 1 < F.length; k++) {
    const f0 = F[k], f1 = F[k + 1], y0 = y + H * f0, y1 = y + H * f1, x0 = X(f0 + 1e-4), x1 = X(f1 - 1e-4), next = f1 > .999 ? 0 : X(f1 + 1e-4), mid = (y0 + y1) / 2, open = mid > wy && mid < wt, ww = wide / 2; o.room(90); o.use(c.stone, h.upper, c.course); o.stain(.25, 0);
    if (open) { o.quad(u - x0, y0, d, u - ww, y0, d, u - ww, y1, d, u - x1, y1, d); o.quad(u + ww, y0, d, u + x0, y0, d, u + x1, y1, d, u + ww, y1, d); } else o.quad(u - x0, y0, d, u + x0, y0, d, u + x1, y1, d, u - x1, y1, d); o.quad(u + x0, y0, d - T, u - x0, y0, d - T, u - x1, y1, d - T, u + x1, y1, d - T);
    if (kind === 'step') { o.use(c.dress, ASHLAR, c.course); o.side(-1, u - x0, y0, y1, d - T, d); o.side(1, u + x0, y0, y1, d - T, d); if (next < x1 - .02 && next) { o.use(c.ledge, ASHLAR, c.course); o.stain(0, 0); o.box(u - x1 - .05, u - next + .02, y1 - .03, y1 + .08, d - T - .04, d + .06, 61); o.box(u + next - .02, u + x1 + .05, y1 - .03, y1 + .08, d - T - .04, d + .06, 61); } }
    else { o.use(c.ledge, ASHLAR, c.course); o.stain(0, 0); const l = Math.hypot(x0 - x1, y1 - y0) || 1, ex = (y1 - y0) / l * .13, ey = (x0 - x1) / l * .13, f = d + .07, r = d - T - .04; for (const s of [-1, 1]) { const p = u + s * x0, q = u + s * x1, P0 = p + s * ex, Q0 = q + s * ex; if (s > 0) { o.quad(P0, y0 + ey, f, P0, y0 + ey, r, Q0, y1 + ey, r, Q0, y1 + ey, f); o.quad(p - .1, y0, f, P0, y0 + ey, f, Q0, y1 + ey, f, q - .1, y1, f); } else { o.quad(P0, y0 + ey, r, P0, y0 + ey, f, Q0, y1 + ey, f, Q0, y1 + ey, r); o.quad(P0, y0 + ey, f, p + .1, y0, f, q + .1, y1, f, Q0, y1 + ey, f); } } o.light(.5); for (const s of [-1, 1]) { const p = u + s * (x0 - .1), q = u + s * (x1 - .1); if (s < 0) o.quad(p, y0, d, p, y0, f, q, y1, f, q, y1, d); else o.quad(p, y0, f, p, y0, d, q, y1, d, q, y1, f); } o.light(1); }
  } o.span();
  o.use(c.ledge, ASHLAR, c.course); o.stain(.2, 0); if (kind !== 'step') for (const s of [-1, 1]) o.box(u + s * (half + .02) - .17, u + s * (half + .02) + .17, y - .06, y + .3, d - T - .06, d + .09, 63); const t = y + H;
  if (kind === 'chimney') head(h, c, o, u - Math.max(.55, half * .3), u + Math.max(.55, half * .3), d - .72, d + .02, t - .12, t + 1.25, 70 + s.flat, fine); else { const e = kind === 'step' ? .3 : .17; o.box(u - e, u + e, t - .1, t + .1, d - T - .04, d + .06, 63); o.use(c.dress, ASHLAR, c.course); if (kind === 'curve') { o.round(u, d - .16, t + .1, t + .3, .14, .1, 8); o.round(u, d - .16, t + .3, t + .5, .1, .19, 8); o.round(u, d - .16, t + .5, t + .74, .19, .05, 8, true); } else { o.round(u, d - .16, t + .1, t + .82, .13, .02, 6); o.round(u, d - .16, t + .4, t + .54, .125, .125, 6, true); } }
  if (fine) { const r = d - .22; o.use(c.dress, ASHLAR, c.course); o.light(.6); o.side(1, u - wide / 2, wy, wt, r, d); o.side(-1, u + wide / 2, wy, wt, r, d); o.flat(-1, wt, u - wide / 2, u + wide / 2, r, d); o.flat(1, wy, u - wide / 2, u + wide / 2, r, d); o.light(1); trim(o, h, u, wy, wide, wt - wy, d); sashes(o, h, c, u - wide / 2, u + wide / 2, wy, wt, r + .05, 9, s.flat, 0); } else o.pane(c.sash[0], WHOLE, .3, u - wide / 2, u + wide / 2, wy, wt, d + .02);
  o.use(c.slate, SLATE, c.seed); const e = d - .3, tr = y + H * (kind === 'curve' ? .84 : .9); o.quad(a + .1, y - .1, e, u, tr, e, u, tr, back, a + .1, y - .1, back); o.quad(u, tr, e, b - .1, y - .1, e, b - .1, y - .1, back, u, tr, back);
}
function cap(h: House, c: Coat, o: Pen, k: House['corners'][number], fine: boolean) {
  const [x, z] = tower(h, k), y = h.eave + .24, n = fine ? 16 : 8, R = k.r + .3, cone = h.family === 'baronial' || rnd(h.row, 71) < .5; o.frame(x, z, 1, 0); o.use(paint([112, 118, 116], .3), LEAD, c.seed); const up = cone ? 0 : .55;
  o.use(c.stone, ASHLAR, c.course); o.round(0, 0, y - .3, y + .45 + up, k.r + .02, k.r + .02, n); o.use(c.ledge, ASHLAR, c.course); o.round(0, 0, y + .38 + up, y + .52 + up, k.r + .1, k.r + .16, n, true); const b = y + .5 + up; void R;
  if (cone) { o.use(c.slate, SLATE, c.seed); const H = k.r * (h.family === 'baronial' ? 2.5 : 1.7); o.round(0, 0, b, b + H * .16, k.r + .2, k.r * .9, n); o.round(0, 0, b + H * .16, b + H, k.r * .9, .06, n); o.use(paint([120, 124, 126]), LEAD, 0); o.round(0, 0, b + H * .93, b + H + .1, .16, .06, 8); o.round(0, 0, b + H + .1, b + H + 1.3, .03, .012, 5); o.round(0, 0, b + H + .42, b + H + .56, .09, .09, 7, true); }
  else { o.use(paint([104, 122, 112], .25), LEAD, c.seed); let r0 = k.r + .1, y0 = b; const D = [[.98, .35], [.9, .75], [.74, 1.2], [.52, 1.55], [.27, 1.8], [.24, 2.25], [.3, 2.32], [.05, 2.75]]; for (const [r, q] of D) { o.round(0, 0, y0, b + q * k.r * .62, r0, r * k.r, n); r0 = r * k.r; y0 = b + q * k.r * .62; } o.round(0, 0, y0, y0 + .9, .03, .012, 5); }
}
