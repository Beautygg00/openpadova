import { BRICK, CONC, DARK, DOOR, ENTRY, FELT, GARAGE, GLASS, LAMP, METAL, Out, PAINT, PANE, PANEL, PATIO, RENDER, RIBBON, STAIR, TOP, TWO, band, type Hole } from './emit';
import { FRAME, blend, dim, paint } from './paint'; import { APARTMENT, C, COTTAGE, D, ESTATE, G, H, INFILL, J, P, POSTWAR, S, STUDENT, TOWER, V, W, WALKUP, type Home, type Opening, type Skin } from './home';
import type { Wall } from './walls'; import { flat, pitch, pitched, roofAt, seats, wings } from './roof'; import { inside, type Corner } from './outline';
  const BARS = 0, LEVEL = 1; void LEVEL;
const byte = (v: number) => v < 0 ? 0 : v > 255 ? 255 : v | 0, word = (id: number, a = 0, b = 0, seed = 0) => (id | byte(a) << 8 | byte(b) << 16 | byte(seed * 255) << 24) >>> 0;
let o: Out, k: Out, g: Out, full = true, h: Home, sd = 0, eye = 0;
const skin = (s: Skin, light = 1) => { o.paint((s.col & 0xffffff | byte(h.dirt * 255) << 24) >>> 0, word(s.mat, 0, 0, sd)); o.light(light); }, plain = (col: number, mat = PAINT, a = 0, b = 0) => o.paint(col, word(mat, a, b, sd));
const pane = (u0: number, u1: number, v0: number, v1: number, w: number, pat: number, frame: number, seed: number) => { o.paint(frame, word(GLASS + pat, (u1 - u0) * 50, (v1 - v0) * 50, seed)); o.rect(u0, u1, v0, v1, w); };
export function draw(home: Home, W2: Wall[], solid: Out, cut: Out, glass: Out, detail: boolean) {
  h = home; o = solid; k = cut; g = glass; full = detail; sd = h.seedOf(1); const b = h.b, P2 = h.top === 'pitched', top = P2 ? h.eave : h.attic ? h.eave - 2.9 + .16 : h.eave;  eye = h.y0 + 3.4; o.room(2000);
  for (const w of W2) wall(w, top);
  if (P2) { const w = wings(h); pitched(o, h, w, full); if (full || h.style <= POSTWAR) stacks(w, pitch(h, w)); if (full) for (const x of W2) pipes(x, top); } else { flat(o, h, top, full, h.whole, h.attic ? .2 : undefined); if (h.attic) attic(top); else crown(top); }
  if (b.min > 1) {   }
}
function wall(w: Wall, top: number) {
  h.seat(o, w.u, w.v, w.du, w.dv); o.light(1); const b = h.b, L = w.L; if (w.face === 2) { const y = w.cover < 0 ? h.eave - 1.3 : b.lo + w.cover - .3; if (y < top) { skin(h.wall); band(o, 0, L, Math.max(b.base, y), top, 0, []); } return; }
  const sh = h.shop && w.street ? h.shop : 0, holes: Hole[] = w.open.filter(q => q.k !== P).map(q => ({ a: q.u - q.w / 2, b: q.u + q.w / 2, s: q.s, t: q.t })), cut = full ? holes : [], wet = 90 + h.dirt * 150;
  const strip = (y0: number, y1: number, u0: number, u1: number, s: Skin, foot = false) => { if (y1 - y0 < .01) return; skin(s); if (foot) o.mat = word(s.mat, 0, Math.min(255, (y1 - y0) * 25), sd);   band(o, u0, u1, y0 - .012, y1, 0, u0 > 0 || u1 < L ? row.filter(q => q.b > u0 && q.a < u1) : row, foot ? 0 : wet); };
  let row: Hole[] = []; const at = (y0: number, y1: number) => { row = cut.length ? cut.filter(q => q.t > y0 && q.s < y1) : cut; };
  const plinth = Math.min(top, h.plinth), low = Math.min(top, Math.max(h.lowTop, plinth)); const sloped = h.style >= INFILL && b.min <= 1; at(b.base, plinth); strip(b.base, plinth, 0, L, sloped ? h.low : h.foot, !sloped); at(plinth, low); strip(plinth, low, 0, L, h.low, h.low === h.wall); if (sloped) footing(w, sh);
  if (full) { const lv = [low, ...h.levels.filter(y => y > low + .05 && y < top - .05), top]; for (let f = 1; f < lv.length; f++) { at(lv[f - 1], lv[f]); for (const z of w.zones) strip(lv[f - 1], lv[f], z.a, z.b, z); } } else for (const z of w.zones) strip(low, top, z.a, z.b, z);
  if (full) trims(w, top, low); for (const q of w.open) opening(w, q); if (full) clutter(w, low);
}
function footing(w: Wall, sh: number) {
  if (sh) return; const n = Math.max(1, Math.ceil(w.L / 5)), at = (u: number) => h.pave(w.u + w.du * u - w.dv * .3, w.v + w.dv * u + w.du * .3) + .3, gaps = w.open.filter(q => q.k === C || q.k === S || q.k === D).map(q => [q.u - q.w / 2, q.u + q.w / 2]); o.room(n * 20 + 40); skin(h.foot); o.mat = word(h.foot.mat, 0, 20, sd); let u = 0;
  const run = (a: number, b: number) => { const m = Math.max(1, Math.ceil((b - a) / 5)); for (let i = 0; i < m; i++) { const x = a + (b - a) * i / m, y = a + (b - a) * (i + 1) / m, p = at(x), q = at(y); o.poly4(x, h.b.base, y, h.b.base, y, q, x, p, .02); if (full) o.quad(x, p, .02, y, q, .02, y, q, 0, x, p, 0); } }; for (const [a, b] of gaps) { if (a > u + .05) run(u, a); u = b; } if (w.L > u + .05) run(u, w.L);
}
function trims(w: Wall, top: number, low: number) {
  const L = w.L, e0 = w.out0 ? 1 : 0, e1 = w.out1 ? 1 : 0, run = (y0: number, y1: number, d: number, m = 61) => { let u = -d * e0; for (const q of w.open) if (q.k !== P && q.s < y1 - .01 && q.t > y0 + .01) { if (q.u - q.w / 2 > u + .02) o.box(u, q.u - q.w / 2, y0, y1, 0, d, m); u = q.u + q.w / 2; } if (L + d * e1 > u + .02) o.box(u, L + d * e1, y0, y1, 0, d, m); };
  if (h.low !== h.wall && h.lowTop < top - 1) { plain(h.style === TOWER || h.style === WALKUP ? paint([150, 147, 139]) : h.trim, CONC); run(low - .02, low + .14, .035); }
  if (h.course === 2) { plain(h.trim, CONC); for (const y of h.levels) if (y > low + .3 && y < top - .4) run(y - .2, y + .02, .045); }
  if (h.course === 3) { o.paint(h.accent, word(h.wall.mat === BRICK ? CONC : BRICK, 0, 0, sd)); for (let f = 1; f < h.levels.length - 1; f++) { run(h.levels[f] - .16, h.levels[f] - .01, .012, 1); run(h.levels[f] + .44, h.levels[f] + .59, .012, 1); } }
  if (h.course === 1) { skin({ col: h.trim, mat: h.wall.mat === BRICK ? CONC : h.wall.mat }); for (let f = 1; f < h.levels.length - 1; f++) if (f === 1 || h.style === INFILL && f === h.levels.length - 2) run(h.levels[f] - .12, h.levels[f] + .1, .03); }
  if (h.top !== 'pitched') { plain(h.style >= APARTMENT && h.style !== TOWER ? h.metal : h.trim, h.style >= APARTMENT && h.style !== TOWER ? METAL : CONC); o.box(-.05 * e0, L + .05 * e1, top - .1, top + .03, -.02, .05, 61); if (h.style === INFILL) o.box(-.16 * e0, L + .16 * e1, top - .5, top - .28, 0, .16, 61); }
}
function pipes(w: Wall, top: number) {
  if (w.face === 2 || w.L < 4 || h.style > INFILL || w.court) return; h.seat(o, w.u, w.v, w.du, w.dv); o.light(1); plain(h.gutter, METAL); const n = w.L > 18 ? 3 : 1; for (let i = 0; i < n; i++) { let u = n === 1 ? (h.join === 0 ? w.L - .25 : .3) : w.L * i / 2 + (i === 0 ? .3 : i === 1 ? 0 : -.3); for (let q = 0; q < 8 && w.open.some(x => Math.abs(x.u - u) < x.w / 2 + .12); q++) u += (i === 2 ? -1 : 1) * .3; if (u < .1 || u > w.L - .1) continue; o.box(u - .038, u + .038, h.b.base, top - .1, .03, .106, 13); for (let y = h.y0 + 1.6; y < top - .6; y += 1.8) o.box(u - .06, u + .06, y, y + .06, 0, .118, 61); }
}
function reveal(a: number, b: number, s: number, t: number, d: number, sk: Skin) { skin(sk, .8); o.side(1, a, s, t, -d, 0); o.side(-1, b, s, t, -d, 0); o.light(.55); o.flat(-1, t, a, b, -d, 0); o.light(1); if (s < eye) o.flat(1, s, a, b, -d, 0); }
const around = (y: number): Skin => y < h.lowTop ? h.low : h.wall;
function opening(w: Wall, q: Opening) {
  const a = q.u - q.w / 2, b = q.u + q.w / 2, { s, t } = q, sk = around((s + t) / 2), r = h.reveal, lookUp = s > eye;
  if (q.k === P) { plain(q.col, PANEL); if (full) o.box(a, b, s, t, 0, .025, 61); else o.rect(a, b, s, t, .02); return; }
  if (!full) {
    const z = .022; if (q.k === V) { plain(dim(h.wall.col, .42), RENDER); o.rect(a, b, s, t, z); pane(a + q.w * .1, a + q.w * .8, s + .1, t - .3, z + .02, PATIO, dim(h.frameCol, .6), q.seed); if (h.rail === 1 || h.rail === 2) { plain(h.rail === 2 ? h.accent : h.trim, PAINT); o.box(a, b, s - .1, s + 1.02, z, z + .05, 1); } return; }
    if (q.k === G) { plain(q.col || h.trim, GARAGE, q.w * 50, (t - s) * 50); o.rect(a, b, s, t, z); return; } if (q.k === D || q.k === S) { plain(q.col, q.k === D ? DOOR : METAL, q.w * 50, (t - s) * 50); o.rect(a, b, s, t, z); return; }
    pane(a, b, s, t, z, q.k === C ? PATIO : q.pat, h.frameCol, q.seed); if (q.k === H) { plain(h.trim, CONC); o.box(a - .3, b + .3, s - .2, s, 0, 1.35, 61); plain(h.rail === 3 ? paint([150, 162, 160]) : h.metal, h.rail === 3 ? METAL : PAINT); } return;
  }
  if (q.k === V) { veranda(q, a, b, s, t); return; }
  reveal(a, b, s, t, q.k === C ? .5 : r, sk); if (q.k === W || q.k === J || q.k === H) {
    const seen = q.pat === STAIR; pane(a, b, s, t, -r, q.pat, h.frameCol, q.seed); if (q.k === W && !seen) {
      const mod = h.style >= APARTMENT; plain(mod ? h.metal : h.trim, mod ? METAL : CONC); o.box(a - (mod ? 0 : .07), b + (mod ? 0 : .07), s - (mod ? .03 : .07), s, -r + .02, mod ? .03 : .06, lookUp ? 45 : 61); }
    if (h.lintel && h.wall.mat === BRICK) { plain(h.trim, CONC); o.box(a - .07, b + .07, t, t + .2, 0, .02, 61); }
    if (h.margin && q.k === W) { const m = h.margin; plain(h.trim, RENDER); o.box(a - m, a, s, t + m, 0, .028, 13); o.box(b, b + m, s, t + m, 0, .028, 13); o.box(a, b, t, t + m, 0, .028, 49); }
    if (q.k === J) rail(a - .04, b + .04, s, .05, h.rail === 3 ? 3 : 0, 1.08); if (q.k === H) balcony(q, a, b, s); return;
  }
  if (q.k === G) { plain(q.col || h.trim, GARAGE, q.w * 50, (t - s) * 50); o.rect(a, b, s, t, -.12); return; }
  if (q.k === S) { plain(q.col, METAL); o.rect(a, b, s, t, -r); plain(dim(q.col, .7), METAL); o.box(b - .16, b - .1, s + .95, s + 1.15, -r, -r + .05, 61); return; }
  if (q.k === D) { house(q, a, b, s, t); return; } close(w, q, a, b, s, t);
}
function rail(u0: number, u1: number, y: number, w: number, kind: number, tall = 1.08) {
  const L = u1 - u0; if (kind === 0) { frame(k); k.paint(h.metal, word(BARS)); k.light(1); k.uvs(u0, u1, y + .04, y + tall, w, L / .11, 1); plain(h.metal, METAL); o.box(u0, u1, y + tall - .02, y + tall + .03, w - .025, w + .025, 63); return; }
  if (kind === 1) { plain(h.trim, CONC); o.box(u0, u1, y - .12, y + tall, w - .06, w + .04, 63); return; } if (kind === 2) { plain(h.accent, PAINT); o.box(u0, u1, y - .1, y + tall - .16, w - .02, w + .02, 63); plain(h.metal, METAL); o.box(u0, u1, y + tall - .04, y + tall + .01, w - .025, w + .025, 63); o.box(u0, u0 + .05, y, y + tall, w - .025, w + .025, 15); o.box(u1 - .05, u1, y, y + tall, w - .025, w + .025, 15); return; }
  frame(g); g.paint(paint([176, 196, 192]), word(0)); g.light(1); g.rect(u0, u1, y + .05, y + tall - .02, w); plain(FRAME.silver, METAL); o.box(u0, u1, y + tall - .02, y + tall + .025, w - .025, w + .025, 63); o.box(u0, u1, y - .02, y + .05, w - .02, w + .02, 63); const n = Math.max(1, Math.round(L / 1.3)); for (let i = 0; i <= n; i++) { const u = u0 + .02 + (L - .04) * i / n; o.box(u - .02, u + .02, y, y + tall, w - .02, w + .012, 15); }
}
  const frame = (x: Out) => { x.room(64); x.frame(o.ox, o.oz, o.ux, o.uz); };
function veranda(q: Opening, a: number, b: number, s: number, t: number) {
  const d = 1.3, w = b - a, wallIn: Skin = h.rail === 2 ? { col: blend(h.wall.col, h.accent, .12), mat: RENDER } : { col: dim(h.wall.col, .96), mat: RENDER }; skin(wallIn, .55); o.side(1, a, s, t, -d, 0); o.side(-1, b, s, t, -d, 0); o.light(.34); o.flat(-1, t, a, b, -d, 0); plain(paint([128, 125, 118]), CONC); o.light(.6); if (s < eye + 6) o.flat(1, s, a, b, -d, 0);
  const left = q.seed < .5, dw = Math.min(.9, w * .36), x0 = left ? a + .2 : b - .2 - dw, y1 = Math.min(t - .15, s + 2.1), wx0 = left ? x0 + dw + .12 : a + .25, wx1 = left ? b - .25 : x0 - .12, hs: Hole[] = [{ a: x0, b: x0 + dw, s, t: y1 }, { a: wx0, b: wx1, s: s + .85, t: y1 }].sort((p, r) => p.a - r.a); skin(wallIn, .5); band(o, a, b, s, t, -d, hs); o.light(.6); pane(x0, x0 + dw, s, y1, -d - .06, TOP, h.frameCol, q.seed); pane(wx0, wx1, s + .85, y1, -d - .06, TWO, h.frameCol, (q.seed * 7.3) % 1); o.light(1);
  rail(a, b, s, -.05, h.rail); const e = q.seed * 9.7 % 1, u = a + .5 + (w - 1.2) * (q.seed * 5.1 % 1), y = s; o.light(.55);
  if (e < .22) { plain(paint([170, 172, 170]), PAINT); for (let i = 0; i < 4; i++) { plain([paint([196, 192, 184]), paint([70, 84, 112]), paint([150, 60, 62]), paint([60, 62, 66])][(e * 90 + i | 0) % 4], RENDER); o.box(u + i * .2 - .3, u + i * .2 - .14, y + .7, y + 1.38 + (i % 2) * .1, -.75, -.72, 15); } }
  else if (e < .4) { plain(paint([128, 74, 52]), CONC); o.box(u, u + .3, y, y + .28, -.5, -.2, 61); plain(paint([72, 92, 52]), RENDER); o.box(u - .06, u + .36, y + .28, y + .95, -.56, -.14, 61); } else if (e < .52) { plain(paint([94, 98, 100]), PAINT); o.box(u, u + .6, y, y + .9, -d + .02, -d + .6, 61); } o.light(1);
}
function balcony(q: Opening, a: number, b: number, s: number) {
  const d = 1.4, u0 = a - .35, u1 = b + .35, y = s - .02; plain(h.style === INFILL ? h.metal : FRAME.grey, METAL); o.box(u0, u1, y - .2, y, 0, d, 61 - 32); o.light(.45); plain(paint([168, 166, 160]), PANEL); o.flat(-1, y - .2, u0, u1, 0, d); o.light(1); rail(u0, u1, y, d - .05, h.rail === 3 ? 3 : 0);
  const kd = h.rail === 3; for (const [x, n] of [[u0 + .03, -1], [u1 - .03, 1]]) { if (kd) { frame(g); g.paint(paint([176, 196, 192]), word(0)); g.light(1); g.side(n, x, y + .05, y + 1.06, 0, d - .05); } else { frame(k); k.paint(h.metal, word(BARS)); k.light(1); k.free(x, y + .04, 0, x, y + .04, d - .05, x, y + 1.08, d - .05, x, y + 1.08, 0, d / .11, 1); } plain(kd ? FRAME.silver : h.metal, METAL); o.box(x - .025, x + .025, y + 1.06, y + 1.11, 0, d - .05, 60); }
  const e = q.seed * 13.1 % 1; if (e < .3) { plain(paint([106, 88, 66]), CONC); o.box(u0 + .25, u0 + .8, y, y + .42, .5, 1.05, 61); plain(paint([62, 84, 48]), RENDER); o.box(u0 + .3, u0 + .75, y + .42, y + .95, .55, 1, 61); } else if (e < .5) { plain(paint([70, 70, 68]), METAL); o.box(u1 - 1, u1 - .4, y + .68, y + .72, .4, 1, 61); o.box(u1 - .73, u1 - .67, y, y + .68, .67, .73, 15); }
}
function house(q: Opening, a: number, b: number, s: number, t: number) {
  o.paint(q.col, word(DOOR, q.w * 50, (t - s) * 50, q.seed)); o.rect(a, b, s, t, -h.reveal); const y = h.pave(q.u, .4) - .14; plain(paint([146, 143, 136]), CONC); if (s - y > .12) { o.box(a - .3, b + .3, y - .3, s - .02, 0, .5, 61); if (s - y > .4) o.box(a - .3, b + .3, y - .3, (s + y) / 2, .5, .8, 61); }
  if (h.porch === 1) { plain(h.trim, PAINT); o.box(a - .3, b + .3, t + .12, t + .24, 0, .75, 61); plain(paint([96, 95, 93]), FELT); o.flat(1, t + .245, a - .3, b + .3, 0, .75); } else if (h.porch === 2) { const m = q.u, d = .8; o.paint(h.tile.col, word(h.tile.mat, 0, 0, sd)); o.quad(a - .4, t + .1, d, b + .4, t + .1, d, b + .4, t + .5, 0, a - .4, t + .5, 0); plain(h.trim, PAINT); o.box(a - .4, b + .4, t - .02, t + .1, d - .05, d, 61); void m; }
}
function close(w: Wall, q: Opening, a: number, b: number, s: number, t: number) {
  const L = q.w, old = h.style === WALKUP, d = .5; if (old) { o.paint(h.accent, word(DOOR, Math.min(1, L * .62) * 50, (t - s) * 50, q.seed)); const m = a + Math.min(1, L * .62); o.rect(a, m, s, t, -d); pane(m, b, s, t, -d, PANE, h.accent, q.seed); } else { pane(a, b, s, t, -d, PATIO, h.style === INFILL ? h.metal : FRAME.dark, q.seed); }
  plain(paint([138, 135, 128]), CONC); const y = h.pave(q.u, .5) - .14; o.box(a - .2, b + .2, y - .3, s - .005, -d, .7, 61); plain(FRAME.silver, ENTRY); const x = b + .28; if (x < w.L - .1) o.box(x - .1, x + .1, s + 1.15, s + 1.6, 0, .03, 61); plain(paint([255, 232, 190]), LAMP); o.box(q.u - .16, q.u + .16, t - .1, t - .03, -.3, -.14, 61);
  if (h.style === TOWER) { const x0 = a - 1, x1 = b + 1, z = 2.8, top = t + .32; plain(h.metal, METAL); o.box(x0, x1, t + .04, top, 0, z, 61); for (const u of [x0 + .15, x1 - .3]) { plain(h.metal, METAL); o.box(u, u + .15, y - .1, t + .04, z - .35, z - .2, 15); } plain(paint([255, 240, 214]), LAMP); o.flat(-1, t + .035, q.u - .5, q.u + .5, 1.2, 1.5); }
  else if (h.style >= APARTMENT) { plain(h.accent, PANEL); o.box(a - .4, b + .4, t + .05, t + .3, 0, 1.3, 61); if (b + .3 < w.L) o.box(b + .02, b + .1, s, t + .05, 0, .5, 61); } else if (old) { plain(h.trim, CONC); o.box(a - .35, b + .35, t + .08, t + .22, 0, .85, 61); } else { plain(h.trim, CONC); o.box(a - .3, a, s, t + .3, 0, .08, 61); o.box(b, b + .3, s, t + .3, 0, .08, 61); o.box(a - .3, b + .3, t, t + .42, 0, .12, 61); }
}
const SAT: [number, number, number] = [.53, .4, .75];
function clutter(w: Wall, low: number) {
  const st = h.style, flats = st === WALKUP, L = w.L, free = (u: number, y0: number, y1: number, r: number) => u > r + .1 && u < L - r - .1 && !w.open.some(q => Math.abs(q.u - u) < q.w / 2 + r && q.s < y1 && q.t > y0), R = (n: number) => h.seedOf(400 + n + Math.round(w.u * 7 + w.v * 13)); if (L < 3 || w.face === 2) return;
  const south = o.nx * SAT[0] + o.nz * SAT[2]; if (south > -.25 && (flats || st <= COTTAGE || st === POSTWAR || st === ESTATE)) { const n = flats ? Math.round(L / 9) : R(1) < .5 ? 1 : 0; for (let i = 0; i < n; i++) { const f = 1 + (R(2 + i) * (h.levels.length - 1) | 0), y = (h.levels[f] ?? h.eave) - .5, u = L * ((i + R(12 + i)) / n); if (free(u, y - .4, y + .4, .35)) dish(u, y); } }
  if ((flats || st === INFILL || st === ESTATE) && !w.street) for (const q of w.open) if (q.k === W && q.seed < .3 && free(q.u + q.w / 2 + .25, q.t - .3, q.t, .12)) { const u = q.u + q.w / 2 + .25; plain(paint([214, 214, 210]), PAINT); o.box(u - .055, u + .055, q.t - .22, q.t - .11, 0, .16, 61); }
  if (st <= WALKUP) for (const q of w.open) if (q.k === D || q.k === C) { const u = q.u - q.w / 2 - .55, y = h.pave(q.u, .3); if (free(u, y, y + .9, .3)) { plain(paint([206, 205, 198]), PAINT); o.box(u - .24, u + .24, y + .3, y + .86, 0, .2, 61); plain(paint([60, 60, 60]), METAL); o.box(u + .15, u + .19, y + .54, y + .6, .2, .21, 1); } }
  if (st === TOWER || st === STUDENT) { let u = L * .5 + .4; for (let i = 0; i < 5 && !free(u, h.y0, h.y0 + 1.5, .5); i++) u += .7; if (w.street && free(u, h.y0, h.y0 + 1.5, .5)) { plain(paint([84, 88, 90]), METAL); o.box(u - .3, u + .3, h.y0 + .7, h.y0 + 1.15, 0, .04, 61); } }
  if (flats && low > h.y0 + 1) for (let i = 1; i * 6 < L; i++) { const u = i * 6 + R(30 + i); if (free(u, h.y0 + .1, h.y0 + .4, .15)) { plain(paint([92, 70, 58]), DARK); o.rect(u - .11, u + .11, h.y0 + .15, h.y0 + .3, .004); } }
}
function dish(u: number, y: number) {
  const [X, Y, Z] = SAT, a = X * o.ux + Z * o.uz, c = X * o.nx + Z * o.nz, b = Y, l = Math.hypot(a, c) || 1, rx = c / l, rz = -a / l, ux = -a * b / l, uy = l, uz = -c * b / l, m = .42, r = .29, P = (s: number, q: number): [number, number, number] => { const p = Math.cos(s) * r, z = Math.sin(s) * r * 1.08; return [u + a * q + rx * p + ux * z, y + b * q + uy * z, m + c * q + rz * p + uz * z]; };
  plain(paint([92, 94, 96]), METAL); o.light(1); for (let i = 0; i < 4; i++) { const p = [0, 1, 2].map(j => P((i * 2 + j) * Math.PI / 4, 0)), z = [u - a * .07, y - b * .07, m - c * .07]; o.quad(z[0], z[1], z[2], ...p[0], ...p[1], ...p[2]); const e = p.map(v => [v[0] - a * .001, v[1], v[2] - c * .001]); o.light(.6); o.quad(z[0], z[1], z[2], e[2][0], e[2][1], e[2][2], e[1][0], e[1][1], e[1][2], e[0][0], e[0][1], e[0][2]); o.light(1); }
  o.box(u - .02, u + .02, y - .3, y - .02, 0, m - .02, 61); const f = [u + a * .3, y + b * .3 - .16, m + c * .3]; o.box(f[0] - .035, f[0] + .035, f[1] - .03, f[1] + .04, f[2] - .04, f[2] + .04, 63); o.box(u - .008, u + .008, y - .24, y - .22, m - .02, f[2], 48);
}
function stacks(W2: ReturnType<typeof wings>, pk: number) {
  if (!h.chimney) return; const place = (u: number, v: number, n: number, along: boolean) => { const y = roofAt(h, W2, pk, u, v), a = n * .16 + .14, d = .24, y1 = Math.max(y + .7, h.ridge + .75); h.seat(o, u, v, 1, 0); skin(h.style === WALKUP ? h.low : h.wall); const [x, z] = along ? [a, d] : [d, a]; o.box(-x, x, y - 1.4, y1, -z, z, 15); plain(paint([150, 146, 136]), CONC); o.box(-x - .05, x + .05, y1, y1 + .1, -z - .05, z + .05, 63); if (full) for (let i = 0; i < n; i++) { const p = (i - (n - 1) / 2) * .32, px = along ? p : 0, pz = along ? 0 : p; plain(i % 3 ? paint([172, 112, 78]) : paint([190, 168, 128]), CONC); o.box(px - .1, px + .1, y1 + .1, y1 + .48, pz - .1, pz + .1, 31); } };
  const w = W2[0]; if (!w) { for (const s of seats(h)) place(s.u, s.v, 3, s.along); return; }
  const mid = (w.c0 + w.c1) / 2, along = w.axis === 0, P = (a: number, n: number) => along ? place(a, mid, n, false) : place(mid, a, n, true); if (h.join === 0) P(w.a1, 4); else if (h.join < 0) { P(w.a0 + (w.hip0 ? (w.c1 - w.c0) / 2 : .4), 3); if (w.a1 - w.a0 > 14) P(w.a1 - (w.hip1 ? (w.c1 - w.c0) / 2 : .4), 3); }
}
function attic(y: number) {
  const p = h.attic!, n = p.length, y1 = h.eave, s: Skin = { col: h.metal, mat: PANEL };
  for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], L = Math.hypot(a.u - b.u, a.v - b.v); if (L < .3) continue; h.seat(o, b.u, b.v, (a.u - b.u) / L, (a.v - b.v) / L); o.light(1); const m = L > 4 ? Math.floor(L / 5.2) || 1 : 0, w = 3.4, hs: Hole[] = []; for (let j = 0; j < m; j++) { const u = L * (j + .5) / m, d = Math.min(w, L / m - 1); hs.push({ a: u - d / 2, b: u + d / 2, s: y + .02, t: y1 - .5 }); } skin(s); band(o, 0, L, y - .3, y1 - .12, 0, hs); for (const q of hs) pane(q.a, q.b, q.s, q.t, -.08, RIBBON, h.frameCol, h.seedOf(500 + i * 9 + q.a)); if (!full) continue; plain(h.metal, METAL); o.box(-.55, L + .55, y1 - .14, y1 + .08, -.3, .55, 61); }
  const roof: Corner[] = p; flat(o, h, y1 + .02, full, [roof], .05); if (!full) return; const q = h.pts; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], L = Math.hypot(a.u - b.u, a.v - b.v); if (L < .6 || a.face === 2) continue; h.seat(o, b.u, b.v, (a.u - b.u) / L, (a.v - b.v) / L); o.light(1); rail(.1, L - .1, y, -.14, h.rail === 3 ? 3 : 0, 1.05); }
  gear(y1, .4);
}
function crown(y: number) {
  const area = h.W * h.D; if (h.style === TOWER) { const { u, v, r } = heart(h.whole), w = Math.min(h.W * .5, 16, Math.max(3, r * 2.2)), d = Math.min(h.D * .55, 9, Math.max(3, r * 1.6)), t = 3.4; h.seat(o, u - w / 2, v + d / 2, 1, 0); skin(h.wall.mat === PANEL ? { col: h.accent, mat: PANEL } : h.wall); o.light(1); o.box(0, w, y - 1.1, y + t, -d, 0, 31); plain(h.metal, METAL); o.box(-.12, w + .12, y + t - .25, y + t + .05, -d - .12, .12, 63); if (!full) return; for (const x of [w * .2, w * .7]) { plain(paint([58, 60, 62]), DARK); o.rect(x, x + 1.4, y + 1, y + 2.4, .01); o.back(x, x + 1.4, y + 1, y + 2.4, -d - .01); }
    const top = y + t; plain(paint([176, 178, 178]), METAL); const n = 2 + (h.seedOf(51) * 4 | 0); for (let i = 0; i < n; i++) { const x = w * (.12 + .76 * h.seedOf(52 + i)), z = -d * (.15 + .7 * h.seedOf(60 + i)), H2 = 2.2 + h.seedOf(70 + i) * 3.2; o.box(x - .035, x + .035, top, top + H2, z - .035, z + .035, 31); if (i % 2 === 0) for (const e of [-.22, .22]) o.box(x + e - .07, x + e + .07, top + H2 - 1.7, top + H2, z - .06, z + .06, 63); else o.box(x - .3, x + .3, top + H2 * .7, top + H2 * .7 + .03, z - .015, z + .015, 63); } return; }
  if (area > 90 && h.style >= WALKUP) gear(y - (h.style >= INFILL ? .55 : .25), 1);
}
function clear(rings: Corner[][], u: number, v: number) { let best = 1e9, out = false; rings.forEach((p, q) => { if (inside(p, u, v) === (q > 0)) out = true; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], x = b.u - a.u, y = b.v - a.v, t = Math.max(0, Math.min(1, ((u - a.u) * x + (v - a.v) * y) / (x * x + y * y || 1))); best = Math.min(best, Math.hypot(u - a.u - x * t, v - a.v - y * t)); } }); return out ? -best : best; }
function heart(rings: Corner[][]) { let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const c of rings[0]) { u0 = Math.min(u0, c.u); u1 = Math.max(u1, c.u); v0 = Math.min(v0, c.v); v1 = Math.max(v1, c.v); } let at = [(u0 + u1) / 2, (v0 + v1) / 2], best = clear(rings, at[0], at[1]); for (let i = 1; i < 16; i++) for (let j = 1; j < 8; j++) { const u = u0 + (u1 - u0) * i / 16, v = v0 + (v1 - v0) * j / 8, c = clear(rings, u, v); if (c > best + .3) { best = c; at = [u, v]; } } return { u: at[0], v: at[1], r: best }; }
function gear(y: number, s: number) {
  const rings = h.attic ? [h.attic] : h.whole, { u: um, v: vm, r } = heart(rings); if (r < .8) return; const w = Math.min(3.4, r * 1.3), d = Math.min(2.6, r * 1.1); h.seat(o, um, vm, 1, 0); o.light(1); plain(h.metal, PANEL); o.box(-w / 2, w / 2, y, y + 1.2 + s * .8, -d / 2, d / 2, 31); if (!full) return; plain(FRAME.silver, METAL); for (let i = 0; i < 5; i++) { const x = (h.seedOf(80 + i) - .5) * Math.min(h.W * .5, 14), z = (h.seedOf(90 + i) - .5) * Math.min(h.D * .4, 6); if (Math.abs(x) < w / 2 + .3 && Math.abs(z) < d / 2 + .3 || clear(rings, um + x, vm + z) < .5) continue; o.box(x - .14, x + .14, y, y + .75, z - .14, z + .14, 31); o.box(x - .2, x + .2, y + .75, y + .82, z - .2, z + .2, 63); }
}
void D; void FRAME;
