import { rnd, type Building } from '../../core/shapes'; import type { TileData } from '../../core/tile';
import { ASHLAR, BOARDED, BRICK, CONC, CTILE, DASH, FROST, HARL, PANE, PANEL, PATIO, RENDER, RIBBON, ROSEMARY, SASH, SLATE, STAIR, THREE, THREETOP, TOP, TWO, TWOTOP, type Out } from './emit';
import { BRICK_BROWN, BRICK_BUFF, BRICK_NOW, BRICK_RED, CLAY, CONCRETE, CONCRETE_TILES, DOORS, FRAME, HARL_NEW, HARL_OLD, PANELS, RECLAD, RENDER_NOW, SLATES, STONE, STRIPES, blend, dim, named, paint, type RGB } from './paint';
import { lay, shrink, slice, world, type Corner, type Frame, type Lay } from './outline'; import { known, type Known } from './known';
export const W = 0, D = 1, C = 2, V = 3, J = 4, H = 5, P = 6, G = 7, B = 8, S = 9;
export interface Opening { k: number;   u: number; w: number; s: number; t: number; pat: number;   col: number; floor: number; seed: number }
  export interface Zone { a: number; b: number; col: number; mat: number }
export interface Side { L: number; street: boolean; party: boolean; open: Opening[]; zones: Zone[] }
export const HARLED = 0, COTTAGE = 1, BUNGALOW = 2, POSTWAR = 3, ESTATE = 4, WALKUP = 5, INFILL = 6, APARTMENT = 7, STUDENT = 8, TOWER = 9;
export const STYLE = ['harled', 'cottage flats', 'bungalow', 'post-war', 'estate', 'council flats', 'infill', 'apartments', 'student', 'tower'];
export interface Skin { col: number; mat: number }
export interface Home {
  b: Building; id: number; style: number; frame: Frame; W: number; D: number; pts: Corner[]; whole: Corner[][];
    base: number; y0: number; eave: number; ridge: number; levels: number[];
  roof: number;   axis: number; sides: Side[];
  wall: Skin; low: Skin;   plinth: number; lowTop: number; foot: Skin; tile: Skin; trim: number; frameCol: number; accent: number;   second: number; metal: number; gutter: number;
    margin: number; reveal: number; sill: number;   course: number; lintel: boolean;
  porch: number; chimney: number; rail: number; top: 'parapet' | 'setback' | 'pitched' | 'slab'; shop: number;   pave: (u: number, v: number) => number; dirt: number; old: number; look: Known | null; first: boolean; last: boolean; join: number;
    attic: Corner[] | null;
    seedOf(k: number): number;   at(u: number, v: number): [number, number];   seat(o: Out, u: number, v: number, du: number, dv: number): void }
export const SIDES = (w: number, d: number): [number, number, number, number, number][] => [[0, 0, 1, 0, w], [w, 0, 0, -1, d], [w, -d, -1, 0, w], [0, -d, 0, 1, d]];
const pick = <X>(l: readonly X[], r: number): X => l[Math.min(l.length - 1, l.length * r | 0)];
function pavement(t: TileData, b: Building) {
  const lo = b.lo - .3, hi = b.hi + .3; return (x: number, z: number) => { const X = x < -3 ? -3 : x > 259 ? 259 : x, Z = z < -3 ? -3 : z > 259 ? 259 : z, h = t.height(t.x0 + X, t.z0 + Z); return (X === x && Z === z ? h : Math.min(Math.max(h, lo), hi)) + .14; };
}
function estate(x: number, z: number) { const S = 260, i = Math.floor(x / S), j = Math.floor(z / S); let best = 1e18, id = 0; for (let a = i - 1; a <= i + 1; a++) for (let c = j - 1; c <= j + 1; c++) { const k = (a + 512) * 1024 + c + 512, d = ((a + .15 + rnd(k, 1) * .7) * S - x) ** 2 + ((c + .15 + rnd(k, 2) * .7) * S - z) ** 2; if (d < best) { best = d; id = k; } } return id; }
function survey(b: Building, t: TileData) { const a = t.a, n = b.n; return { mat: a.b_mat?.[n] ?? 0, roof: a.b_roof?.[n] ?? -1, eave: (a.b_eave?.[n] ?? 0) / 50, axis: a.b_axis ? a.b_axis[n] / 65536 * Math.PI * 2 : NaN }; }
export function homes(b: Building, t: TileData): Home[] {
  if (b.kind !== 2 && b.kind !== 3 && b.kind !== 11 || b.rings[0].pts.length < 6) return []; const l = lay(b); if (!l) return [];
  const q = survey(b, t), mid = world(l.frame, l.W / 2, -l.D / 2), wx = t.x0 + mid[0], wz = t.z0 + mid[1], est = estate(wx, wz), E = (k: number) => rnd(est, k), look = known(wx, wz) ?? null;
  const roof = q.roof >= 0 ? q.roof : b.kind === 11 ? 0 : b.roof ? ({ flat: 0, gabled: 1, hipped: 2, mansard: 3 } as Record<string, number>)[b.roof[0]] ?? 1 : b.kind === 2 ? 2 : b.h > 13 ? 0 : 1, pitched = roof === 1 || roof === 2, half = Math.min(l.W, l.D) / 2;
  let eave = q.eave > 1.8 && q.eave <= b.h + .1 ? q.eave : pitched ? b.h - Math.min(half * .75, b.h * .4) : b.h; if (pitched) { const rise = Math.min(Math.max(b.h - eave, half * .3), half * 1.15); eave = Math.max(2.3, b.h - rise); } if (roof === 0) eave = b.h;
  const style = styleOf(b, l, eave, roof, q.mat, E, look), pave0 = pavement(t, b);
  const unit = style === COTTAGE ? 8.2 : style === BUNGALOW ? 10.6 : style === HARLED ? 6.7 : style === POSTWAR ? 6 : style === ESTATE ? 5.6 : 0, simple = l.square > .8 && b.rings.length === 1 && l.pts.length < 40, n = unit && simple && l.W > unit * 1.45 && l.W > l.D * .8 ? Math.min(60, Math.round(l.W / unit)) : 1, out: Home[] = [], w = l.W / n;
  const at = (u: number, v: number) => { const p = world(l.frame, u, v); return pave0(p[0], p[1]); }, common = (b.lo + b.hi) / 2; let level = 0;
  for (let k = 0; k < n; k++) {
    const pts = n > 1 ? slice(l.pts, k * w, (k + 1) * w) : l.pts; if (pts.length < 3) continue;
    if (n > 2 && k % 2 === 0) { const e = Math.min(k + 2, n) * w, g = (at(k * w + 1, .4) + at(e - 1, .4)) / 2 - .14; level = Math.round((g - common) / .45) * .45; if (Math.abs(b.hi - b.lo) < .8) level = 0; }
    const u0 = k * w, o = world(l.frame, u0, 0), shifted = n > 1 ? pts.map(p => ({ ...p, u: p.u - u0 })) : pts, h = blank(b, n > 1 ? b.id * 31 + k * 7 + 5 : b.id, style, { ...l.frame, ox: o[0], oz: o[1] }, w, l.D, shifted); h.look = look; h.whole = n > 1 ? [shifted] : [shifted, ...b.rings.slice(1).map(r => local(r, l.frame))];
    h.first = k === 0; h.last = k === n - 1; h.pave = (u, v) => at(u + u0, v); h.eave = common + eave + level; h.ridge = common + b.h + level; h.roof = roof; h.join = n > 1 ? k % 2 : -1; const ax = Number.isNaN(q.axis) ? NaN : Math.abs(Math.cos(q.axis) * l.frame.ux + Math.sin(q.axis) * l.frame.uz), party = l.pts.some(p => p.face === 2);
    h.axis = n > 1 || party && l.W < l.D * 1.6 ? 0 : Number.isNaN(ax) ? (l.W >= l.D * .95 ? 0 : 1) : ax > .707 ? 0 : 1; h.top = pitched ? 'pitched' : roof === 3 ? 'setback' : 'parapet';
    dress(h, l, q.mat, E, k, n, b); storeys(h, b); openings(h, l, E); out.push(h);
  }
  return out;
}
const local = (r: { pts: Float32Array; face: Uint8Array; cover: Float32Array }, f: Frame): Corner[] => Array.from(r.face, (face, k) => { const x = r.pts[k * 2] - f.ox, z = r.pts[k * 2 + 1] - f.oz; return { u: x * f.ux + z * f.uz, v: -x * f.uz + z * f.ux, face, cover: r.cover[k] }; });
function blank(b: Building, id: number, style: number, frame: Frame, wide: number, deep: number, pts: Corner[]): Home {
  const s: Skin = { col: 0, mat: HARL }; return { b, id, style, frame, W: wide, D: deep, pts, whole: [pts], base: b.base, y0: 0, eave: 0, ridge: 0, levels: [], roof: 0, axis: 0, sides: [], wall: s, low: s, plinth: 0, lowTop: 0, foot: s, tile: s, trim: FRAME.white, frameCol: FRAME.white, accent: 0, second: 0, metal: FRAME.grey, gutter: FRAME.dark, margin: 0, reveal: .1, sill: .05, course: 0, lintel: false, porch: 0, chimney: 0, rail: 0, top: 'parapet', shop: 0, pave: () => 0, dirt: .5, old: 0, look: null, first: true, last: true, join: -1, attic: null,
    seedOf: k => rnd(id, k), at: (u, v) => world(frame, u, v), seat(o, u, v, du, dv) { const p = world(frame, u, v); o.frame(p[0], p[1], frame.ux * du - frame.uz * dv, frame.uz * du + frame.ux * dv); } };
}
function styleOf(b: Building, l: Lay, eave: number, roof: number, mat: number, E: (k: number) => number, look: Known | null): number {
  const named = look?.style ? STYLE.indexOf(look.style) : -1; if (named >= 0) return named; const long = l.W, y = b.year, flat = roof === 0;
  if (b.kind === 2) { if (eave < 3.9) return BUNGALOW; if (eave > 7.4) return WALKUP; if (roof === 1 && E(20) < .6 || y > 1945) return POSTWAR; return long > 14.4 && long < 20 && E(21) < .75 || long > 28 && E(21) < .4 ? COTTAGE : HARLED; }
  if (/student|unite |fortis|halls?\b|boyce house|^base glasgow/i.test(b.name ?? '')) return STUDENT;
  if (b.kind === 11) {
    if (b.h > 44 && mat !== 7 && !b.colour && !b.part) return TOWER; return mat === 7 || mat === 6 || mat === 8 ? APARTMENT : mat === 1 || mat === 2 || !flat ? INFILL : E(25) < .55 ? APARTMENT : INFILL; }
  if (eave < 6.9 && !(flat && b.h > 6.9)) return ESTATE;
  if (eave > 17 && flat && E(26) < .45) return STUDENT; if (mat === 5) return WALKUP; if (mat === 7) return APARTMENT; if (y > 1999 || flat && eave > 13.5) return !flat && (mat === 4 || mat === 9) && E(27) < .7 ? INFILL : APARTMENT; if (y && y < 1979) return WALKUP;
  if (!flat && mat !== 4 && mat !== 9 && E(22) < .6) return WALKUP; return flat ? (E(23) < .62 ? APARTMENT : INFILL) : E(24) < .8 ? INFILL : WALKUP;
}
function dress(h: Home, l: Lay, mat: number, E: (k: number) => number, k: number, n: number, b: Building) {
  const R = (q: number) => rnd(h.id, q), skin = (c: RGB, m: number, s = 1): Skin => ({ col: paint(c, s), mat: m }), own = named(b.colour), at = (l: RGB[], e: number) => pick(l, e), Q = h.look; void n; void l; void k;
  h.old = E(5); h.dirt = .35 + R(5) * .5; h.gutter = pick([FRAME.white, FRAME.dark, FRAME.grey, FRAME.brown], E(8)); h.frameCol = R(9) < .84 ? FRAME.white : FRAME.brown;
  const brick = mat === 4 ? BRICK_RED : mat === 9 ? BRICK_BUFF : pick([BRICK_RED, BRICK_BUFF, BRICK_RED, BRICK_BROWN], E(10)), stone = mat === 1 || mat === 2;
  if (h.style <= POSTWAR) {
    const redone = R(12) < .34, dash = E(13) < .4, m = redone ? (R(14) < .6 ? RENDER : DASH) : h.style === POSTWAR && dash ? DASH : HARL; h.wall = stone ? skin(mat === 1 ? STONE[0] : STONE[3], ASHLAR) : skin(own ?? at(redone ? HARL_NEW : HARL_OLD, redone ? R(15) : E(15)), m, .96 + R(16) * .08); h.low = h.wall; h.foot = E(17) < .5 ? skin(at(BRICK_RED, E(18)), BRICK) : { col: dim(h.wall.col, .6), mat: RENDER };
    h.tile = E(19) < .5 ? skin(at(SLATES, E(20)), SLATE) : h.style === POSTWAR ? skin(at(CONCRETE_TILES, E(20)), CTILE) : skin(at(CLAY, E(20)), ROSEMARY); h.margin = E(21) < .5 ? .12 : 0; h.trim = E(22) < .7 ? paint(HARL_NEW[2]) : dim(h.wall.col, .8); h.chimney = h.style === POSTWAR && E(23) < .4 ? 0 : 1; h.porch = 1 + (E(24) * 3 | 0); h.accent = paint(pick(DOORS, R(25))); return;
  }
  h.accent = paint(pick(DOORS, R(25))); h.tile = skin(at(CONCRETE_TILES, E(20)), CTILE); h.metal = pick([FRAME.grey, FRAME.dark, FRAME.white], E(26));
  if (h.style === ESTATE) { const now = E(30) < .4; h.wall = mat === 5 || mat === 6 ? skin(own ?? at(RECLAD, E(31)), E(32) < .5 ? DASH : RENDER) : skin(own ?? at(now ? BRICK_NOW : brick, E(31)), BRICK, .95 + R(16) * .1); h.low = E(33) < .3 ? skin(at(RENDER_NOW, E(34)), RENDER) : h.wall; h.foot = skin(at(BRICK_BROWN, E(35)), BRICK); h.trim = paint([196, 190, 176]); h.lintel = true; h.porch = 1 + (E(24) * 3 | 0); if (now) h.frameCol = FRAME.grey; return; }
  if (h.style === WALKUP) {
    const re = E(30) < .62, b0 = E(31); h.wall = mat === 4 || mat === 9 || !mat && b0 < .3 ? skin(own ?? at(brick, E(32)), BRICK) : skin(own ?? at(re ? RECLAD : HARL_OLD, E(32)), re ? RENDER : DASH); h.low = h.wall.mat !== BRICK && E(33) < .6 ? skin(at(E(34) < .5 ? BRICK_BUFF : BRICK_RED, E(35)), BRICK) : h.wall; h.foot = skin(at(BRICK_BROWN, E(36)), BRICK, .85); h.course = h.wall.mat === BRICK && E(37) < .4 ? 1 : 0; h.margin = h.wall.mat !== BRICK && E(38) < .3 ? .13 : 0; h.trim = paint(E(39) < .5 ? [206, 200, 186] : [150, 148, 142]); h.lintel = h.wall.mat === BRICK; h.rail = E(40) * 3 | 0; h.accent = paint(pick(STRIPES, E(41))); h.chimney = E(42) < .3 ? 1 : 0; h.reveal = .12; return; }
  if (h.style === INFILL) {
    const st = E(31) < .3 || mat === 1; h.wall = st ? skin(own ?? at(STONE, E(32) * .7), ASHLAR) : mat === 6 || mat === 5 ? skin(own ?? at(RENDER_NOW, E(32)), RENDER) : skin(own ?? at(brick, E(32)), BRICK); h.low = h.wall.mat === RENDER || E(33) < .4 ? skin(at(E(34) < .5 ? STONE : BRICK_BROWN, E(35) * .7), E(34) < .5 ? ASHLAR : BRICK) : h.wall; h.foot = skin([128, 122, 112], CONC); h.course = E(37) < .7 ? 1 : 0; h.lintel = true; h.trim = paint(pick(STONE, E(38) * .74)); h.frameCol = pick([FRAME.white, FRAME.brown, FRAME.grey, FRAME.white, paint([54, 72, 62])], E(39)); h.rail = 0; h.metal = pick([FRAME.dark, paint([54, 72, 62]), FRAME.dark, paint([110, 44, 42])], E(41)); if (E(42) < .5) h.tile = skin(at(SLATES, E(43)), SLATE); h.reveal = .12; h.accent = st ? paint(pick([...BRICK_RED, ...BRICK_BROWN], E(45))) : h.trim; if (E(46) < .4) h.course = 3; h.gutter = E(44) < .7 ? FRAME.dark : FRAME.grey; return; }
  if (h.style === APARTMENT) { const q = E(31), b0 = b.id, r2 = rnd(b0, 71); h.wall = mat === 4 || mat === 9 || mat !== 6 && q < .42 ? skin(own ?? at(BRICK_NOW, r2), BRICK) : mat === 1 || q > .86 ? skin(own ?? at(STONE, r2 * .7), ASHLAR) : skin(own ?? at(RENDER_NOW, r2), RENDER); h.low = rnd(b0, 72) < .55 ? (h.wall.mat === BRICK ? h.wall : skin(at(BRICK_NOW, rnd(b0, 73)), rnd(b0, 74) < .3 ? ASHLAR : BRICK)) : skin(at(PANELS, rnd(b0, 73)), PANEL); if (h.low.mat === ASHLAR) h.low.col = paint(pick(STONE, rnd(b0, 73) * .7)); h.foot = skin([96, 94, 90], CONC); h.accent = paint(pick(PANELS, rnd(b0, 75))); if (mat === 7) { h.wall = skin(own ?? at(PANELS, rnd(b0, 71) * .5), PANEL); h.low = h.wall; h.accent = dim(h.wall.col, .8); } h.frameCol = pick([FRAME.grey, FRAME.dark, FRAME.silver], rnd(b0, 76)); h.metal = h.frameCol; h.rail = rnd(b0, 77) < .62 ? 3 : 0; h.top = h.top === 'pitched' ? 'pitched' : rnd(b0, 78) < .62 && h.eave - h.b.base > 12 ? 'setback' : 'parapet'; h.trim = h.frameCol; h.reveal = h.wall.mat === BRICK ? .2 : .13; h.dirt *= .6; }
  if (h.style === STUDENT) { const b0 = b.id; h.wall = mat === 6 ? skin(own ?? at(RENDER_NOW, rnd(b0, 71)), RENDER) : skin(own ?? at(BRICK_NOW, rnd(b0, 71)), BRICK); h.low = rnd(b0, 72) < .5 ? h.wall : skin([88, 86, 84], BRICK); h.foot = skin([80, 79, 77], CONC); h.accent = paint(pick(PANELS, rnd(b0, 75))); h.frameCol = FRAME.dark; h.metal = FRAME.dark; h.reveal = .24; h.trim = FRAME.dark; h.dirt *= .45; h.rail = 3; }
  if (h.style === TOWER) { const re = mat === 8 ? false : E(30) < .85; h.wall = re ? skin(own ?? at(RECLAD, E(31)), E(32) < .55 ? RENDER : PANEL) : skin(at(CONCRETE, E(31)), E(32) < .5 ? DASH : CONC); h.low = re ? skin(at(E(33) < .5 ? BRICK_BROWN : BRICK_BUFF, E(34)), BRICK) : skin(CONCRETE[1], CONC, .85); h.foot = skin([92, 90, 86], CONC); h.accent = paint(pick(STRIPES, E(35))); h.course = re ? 0 : 2; h.rail = re ? 2 : E(36) < .5 ? 0 : 1; h.trim = re ? dim(h.wall.col, .86) : paint(CONCRETE[2]); h.reveal = re ? .2 : .1; h.dirt = re ? h.dirt * .7 : 1; h.metal = pick([FRAME.white, FRAME.grey, h.accent], E(37)); h.second = re ? E(46) < .75 ? (E(47) < .5 ? dim(h.wall.col, .72) : blend(h.wall.col, h.accent, .45)) : 0 : E(46) < .6 ? dim(h.wall.col, .84) : 0; }
  if (Q) { if (Q.wall) h.wall = skin(Q.wall, Q.mat ?? h.wall.mat); else if (Q.mat !== undefined) h.wall.mat = Q.mat; if (Q.low) h.low = skin(Q.low, Q.lowMat ?? BRICK); if (Q.accent) h.accent = paint(Q.accent); if (Q.frame) h.frameCol = FRAME[Q.frame]; if (Q.top) h.top = Q.top; }
}
function storeys(h: Home, b: Building) {
  let hi = -1e9, sum = 0; const n = Math.max(2, Math.min(9, Math.round(h.W / 4))); for (let k = 0; k <= n; k++) { const g = h.pave(Math.min(h.W - .3, Math.max(.3, h.W * k / n)), .5); sum += g; hi = Math.max(hi, g); } const mean = sum / (n + 1), house = h.style <= ESTATE;
  h.y0 = house ? Math.max(mean + .12, hi - .5) + .06 : hi - mean > 1 ? mean + .35 : hi + .03; if (b.min > 1) { h.y0 = b.base; } const F = h.eave - h.y0; h.shop = b.trade && b.min <= 1 ? hi + Math.min(4.2, b.h * .5) : 0;
  const low = h.shop ? h.shop - h.y0 + .15 : house ? 0 : h.style === TOWER ? 3.1 : F > 9 && h.style !== WALKUP ? 3.5 : 0, rest = F - low, want = house ? 2.65 : h.style === TOWER ? 2.72 : h.style === WALKUP ? 2.72 : h.style === INFILL ? 2.8 : 2.95;
  if (h.top === 'setback') { h.attic = h.whole.length === 1 ? shrink(h.pts, 2) : null; if (!h.attic || F < 11) { h.attic = null; h.top = 'parapet'; } } const top = h.top === 'setback' ? 2.9 : 0; let m = Math.max(low ? 0 : 1, Math.round((rest - top) / want)); if (b.levels > 1 && !top) { const q = b.levels - (low ? 1 : 0); if (q > 0 && rest / q > 2.3 && rest / q < 4.3) m = q; } if (h.style === BUNGALOW) m = 1;
  if (top && m < 3) { h.top = 'parapet'; h.attic = null; } const end = h.top === 'setback' ? h.eave - 2.9 : h.eave; h.levels = low ? [h.y0] : []; for (let k = 0; k <= m; k++) h.levels.push(h.y0 + low + (end - h.y0 - low) * k / Math.max(m, 1)); if (!m) h.levels = [h.y0, end];
  h.plinth = h.y0 + (house ? .32 : h.style === TOWER ? .2 : .3); h.lowTop = h.low === h.wall ? h.plinth : h.levels[Math.min(h.levels.length - 1, h.style === APARTMENT && h.levels.length > 7 ? 2 : 1)];
}
let count = 0;
function openings(h: Home, l: Lay, E: (k: number) => number) {
  count = 0; const dims = SIDES(h.W, h.D), house = h.style <= ESTATE; h.sides = dims.map(([, , , , L], k): Side => { const party = k === 1 && !h.last || k === 3 && !h.first; return { L, street: l.street[k] > L * .3, party, open: [], zones: [{ a: 0, b: L, ...h.wall }] }; }); if (!h.sides.some(s => s.street)) h.sides[0].street = true;
  if (h.b.min > 1 && h.eave - h.b.base < 2) return; if (house) plainHouse(h, E); else for (let k = 0; k < 4; k++) if (!h.sides[k].party) block(h, k, E);
  for (const s of h.sides) { if (h.shop && s.street) s.open = s.open.filter(o => o.s > h.shop); s.open.sort((a, b) => a.u - b.u); }
}
function add(h: Home, s: Side, k: number, u: number, w: number, foot: number, head: number, floor: number, pat: number, col = 0) { s.open.push({ k, u, w, s: foot, t: head, pat, col, floor, seed: rnd(h.id, 300 + count++) }); }
function plainHouse(h: Home, E: (k: number) => number) {
  const L = h.levels, n = L.length - 1, m = h.join === 1, w = h.W, [f, r, k, l] = h.sides, x = (u: number) => m ? w - u : u, big = h.style === BUNGALOW, head = (q: number) => Math.min(L[q] + 2.16, L[q + 1] - .12), two = E(50) < .5 ? TWOTOP : TWO, three = E(50) < .5 ? THREETOP : THREE, door = big ? .5 : .82;
  for (let q = 0; q < n; q++) { const s = L[q] + (q ? .92 : .8), t = head(q); if (t - s < .5) continue; const wide = Math.min(q ? 1.9 : 2.3, w * .36); if (big) { add(h, f, W, x(w * .24), wide, s, t, q, three); add(h, f, W, x(w * .78), Math.min(1.8, w * .24), s, t, q, two); } else { add(h, f, W, x(w * .36), wide, s, t, q, q ? two : three); if (q) add(h, f, W, x(w * door), Math.min(1, w * .18), s, t, q, TOP); } add(h, k, W, w * .28, Math.min(1.7, w * .28), s + .1, t, q, two); if (q || big) add(h, k, W, w * .74, .8, s + .25, t, q, q ? FROST : TOP); }
  add(h, f, D, x(w * door), .94, h.y0, h.y0 + 2.08, 0, 0, h.accent); if (!big) add(h, k, S, w * .74, .86, h.y0, h.y0 + 2.04, 0, 0, FRAME.white); for (const s of [r, l]) if (!s.party && s.L > 5) { if (h.style === COTTAGE) add(h, s, D, s.L * .4, .9, h.y0, h.y0 + 2.06, 0, 0, paint(pick(DOORS, rnd(h.id, 61)))); for (let q = 0; q < n; q++) add(h, s, W, s.L * (q || h.style !== COTTAGE ? .42 : .66), .7, L[q] + 1.1, head(q), q, q ? FROST : TOP); }
}
const threshold = (h: Home, k: number, at: number) => { const [u, v, du, dv] = SIDES(h.W, h.D)[k], y = h.pave(u + du * at - dv * .5, v + dv * at + du * .5) + .03; return h.y0 - y > 1.6 ? h.y0 : Math.min(y, h.y0 + .2); };
const RHYTHM: Record<number, string[]> = {
  [WALKUP]: ['vwk', 'wvk', 'wwk', 'bwk', 'wnv'], [INFILL]: ['wWn', 'wNw', 'dwn', 'wwb', 'tW', 'Bww', 'wDn'], [APARTMENT]: ['dpb', 'bdp', 'pdvd', 'ddb', 'Pdbd', 'ndb', 'vdpd'], [STUDENT]: ['s', 'sp', 'ssP', 'sP'], [TOWER]: ['wkvw', 'vkwW', 'wwkv', 'kwvK', 'Wkww'] };
function block(h: Home, k: number, E: (k: number) => number) {
  const side = h.sides[k], L = side.L, N = h.levels.length - 1, st = h.style, Q = h.look, id = st === WALKUP || st === TOWER ? E : (q: number) => rnd(h.b.id, q); if (L < 1.6) return;
  const end = L < 13 && L < Math.max(h.W, h.D) * .62 && st !== STUDENT && !(side.street && st >= INFILL && st !== TOWER), bay = Q?.bay ?? (st === WALKUP ? 3.1 : st === TOWER ? 3.3 : st === STUDENT ? 2.75 : st === INFILL ? 3 : 3.5) * (.94 + id(80) * .12), seq = Q?.seq ?? (h.wall.mat === PANEL && st === APARTMENT ? pick(['r', 'r', 'rrd'], id(81)) : pick(RHYTHM[st], id(81))), stripes = side.zones;
  if (end) {
    const c = st === TOWER ? Math.max(1, Math.round(L / 6)) : st === WALKUP ? (id(82) < .5 ? 0 : 1) : Math.max(1, Math.round(L / 4.4)); for (let i = 0; i < c; i++) for (let f = st === TOWER ? 1 : 0; f < N; f++) win(h, side, L * (i + .5) / c, f, st === WALKUP ? .85 : 1.15, st === TOWER ? 'k' : 'n'); if (st === TOWER && L > 9 && id(83) < .75) stripe(side, L * .5 - 1.1 - (c % 2 ? 1.1 : 0), L * .5 + 1.1 + (c % 2 ? 1.1 : 0), h); return; }
  const front = side.street || k === 0, every = st === WALKUP ? 15.5 : st === TOWER ? 60 : 27, doors = front || st === WALKUP && k === 2 ? Math.max(1, Math.round(L / every)) : 0, part = L / Math.max(doors, 1), wellW = st === WALKUP ? 2.5 : st === TOWER ? 4.4 : 3.4;
  const zone = (a: number, b: number, c: string) => { if (/[A-Z]/.test(c)) stripe(side, a, b, h); };
  for (let d = 0; d < Math.max(doors, 1); d++) {
    const a0 = d * part, well = doors ? wellW : 0, half = (part - well) / 2, n = Math.max(1, Math.round(half / bay)), m = half / n;
    for (const s of [0, 1]) for (let i = 0; i < n; i++) { const c0 = seq[doors ? i % seq.length : (s ? n + i : i) % seq.length], u = s ? a0 + part - (i + .5) * m : a0 + (i + .5) * m, c = c0.toLowerCase(); if (st === TOWER && h.second && 'wk'.includes(c)) { const e = (c === 'w' ? Math.min(2.05, m - .7) : Math.min(1.1, m - .4)) / 2 + .06; stripe(side, u - e, u + e, h, h.second); } zone(u - m / 2, u + m / 2, c0); for (let f = 0; f < N; f++) { if (st === TOWER && !f) { if (i % 2 === 0) win(h, side, u, 0, Math.min(1.5, m - .8), 'x'); else if ((i + d) % 3 === 1) { const y = threshold(h, k, u); add(h, side, S, u, 1.2, y, y + 2.1, 0, 0, h.metal); } continue; } win(h, side, u, f, m, c, i); } }
    if (!doors) continue; const u = a0 + part / 2, open = st === WALKUP ? 1.5 : 2.3, back = k === 2 && !side.street; { const y = threshold(h, k, u); add(h, side, back ? S : C, u, back ? 1 : open, y, Math.min(y + (st === WALKUP ? 2.2 : 2.6), h.levels[1] - .15), 0, 0, back ? h.metal : h.accent); }
    if (st === WALKUP ? E(86) < .55 : st === TOWER || id(84) < .5) stripe(side, u - well / 2, u + well / 2, h, st === WALKUP && E(87) < .5 ? h.low.col : h.accent, st === WALKUP && E(87) < .5 ? h.low.mat : undefined);
    for (let f = 1; f < N; f++) { if (st === WALKUP) { const y = h.levels[f] - .35; add(h, side, W, u, 1.5, y + .25, y + 1.75, f, STAIR); } else if (st === TOWER) { for (const s of [-1, 1]) win(h, side, u + s * 1.15, f, 1.9, 'k'); } else win(h, side, u, f, well, st === STUDENT ? 's' : id(85) < .5 ? 'd' : 'w'); }
  }
}
function stripe(s: Side, a: number, b: number, h: Home, col = h.accent, mat = h.style === INFILL ? h.wall.mat === ASHLAR ? BRICK : ASHLAR : h.style === TOWER || h.style === WALKUP ? h.wall.mat === CONC || h.wall.mat === DASH ? RENDER : h.wall.mat : PANEL) { const z: Zone[] = []; for (const o of s.zones) { if (o.b <= a || o.a >= b) { z.push(o); continue; } if (o.a < a - .02) z.push({ ...o, b: a }); z.push({ a: Math.max(o.a, a), b: Math.min(o.b, b), col, mat }); if (o.b > b + .02) z.push({ ...o, a: b }); } s.zones = z; }
function win(h: Home, s: Side, u: number, f: number, m: number, c: string, i = 0) {
  const y = h.levels[f], top = h.levels[f + 1], st = h.style, hi = Math.min(y + (st === INFILL ? 2.25 : st >= APARTMENT && st !== TOWER ? 2.45 : 2.2), top - .22), r = rnd(h.b.id, 90), old = st === WALKUP || st === TOWER; if (hi - y < 1.2) return;
  const patW = st === INFILL ? (r < .4 ? SASH : r < .7 ? TWO : TWOTOP) : old ? (r < .5 ? TWOTOP : TWO) : TWO, sill = st === INFILL ? .7 : old ? .95 : .55;
  if (c === 'x') add(h, s, W, u, Math.max(.6, m - .3), y + 1.5, hi, f, rnd(h.id, f * 31 + i) < .3 ? BOARDED : FROST);
  else if (c === 'w') add(h, s, W, u, Math.min(old ? 2.05 : 1.75, m - .7), y + sill, hi, f, old && m > 2.9 ? (r < .5 ? THREETOP : THREE) : patW);
  else if (c === 'r') add(h, s, W, u, m - .12, y + .75, hi + .1, f, RIBBON);
  else if (c === 'k') add(h, s, W, u, Math.min(1.1, m - .4), y + sill + .1, hi, f, TOP);
  else if (c === 'n') add(h, s, W, u, Math.min(.85, m - .3), y + sill, hi, f, st === INFILL ? SASH : TOP);
  else if (c === 't') for (const q of [-1, 1]) add(h, s, W, u + q * m * .24, Math.min(.95, m * .34), y + sill, hi, f, st === INFILL ? SASH : TOP);
  else if (c === 's') { const w = Math.min(1.25, m - .8); add(h, s, W, u - .12, w, y + .35, hi, f, TWO); }
  else if (c === 'p') { const w = Math.min(1.05, m * .34), g = Math.min(.8, m * .24), a = u - (w + g) / 2; add(h, s, W, a + w / 2, w, y + .3, hi, f, PANE); add(h, s, P, a + w + g / 2, g, y + .3, hi, f, 0, h.accent); }
  else if (c === 'd') { if (f) add(h, s, J, u, Math.min(1.7, m - .9), y + .08, hi, f, PATIO); else add(h, s, W, u, Math.min(1.7, m - .9), y + .5, hi, f, TWO); }
  else if (c === 'b') { if (f) add(h, s, H, u, Math.min(2.1, m - .6), y + .06, hi, f, PATIO); else add(h, s, W, u, Math.min(2, m - .7), y + .5, hi, f, TWO); }
  else if (c === 'v') { if (f || st === WALKUP) add(h, s, V, u, Math.min(m - .3, 3.3), y + .02, Math.min(top - .22, y + 2.45), f, 0); else add(h, s, W, u, Math.min(2, m - .7), y + sill, hi, f, TWO); }
}
export const ENTRANCE = new Set([D, C, S, G]);
