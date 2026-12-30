import { rnd, type Building } from '../../core/shapes'; import { WALK, PLAZA, type TileData } from '../../core/tile'; import { lots, spans, type Lot } from '../blocks/lots'; import { told as toldOf } from '../blocks/facts';
import { ASHLAR, BRICK, CHANNEL, DROVED, HARL, LOWG, ROCKFACE, TOPG } from './pen'; import { outline, pavement, OPEN, PARTY, STREET, type Wall } from './plan'; import { DARK, WHITE, draw, type Close, type Crown, type Family, type RGB, type Sash, type Style } from './styles'; import { LIVES, MODELS, type Letter, type Life, type Model } from './models'; import { knownAt, styleOf } from './places';
export type Kind = 'wall' | 'bay' | 'bow' | 'door';
export interface Strip { kind: Kind; a: number; b: number; lights: number; out: number; slant: number;   gable: boolean;   flat: number;   win: number[]; low?: number[]; letter?: Letter }
export interface Door { u: number; wide: number; high: number;   y: number; sill: number; out: number; strip: number }
export interface Front { wall: Wall; strips: Strip[]; doors: Door[]; main: boolean;   sunk: number[];   trimA: number; trimB: number;   plot: number;   own: [number, number][] }
export interface Corner {   left: number; right: number; shape: 'tower' | 'cut'; r: number }
export const INSET = .95;
export interface House {
    at: [number, number]; b: Building; style: Style; seed: number;   row: number; family: Family; model: Model; life: Life;   painted: RGB | null; walls: Wall[]; fronts: Front[]; corners: Corner[]; main: Wall | null; pave: (x: number, z: number) => number; depth: number;   area: number;
  eave: number; ridge: number; hi: number; lo: number; floors: number[];   shop: number;   cellar: number;
  stone: RGB; soot: number; dress: RGB; rear: RGB; slate: RGB; ground: number; upper: number; back: number; gable: number; gableTone: RGB;
  sashes: RGB[]; roofed: number; attic: boolean; parapet: 'gutter' | 'block' | 'balustrade'; reveal: number;   crown: Crown;   ends: 0 | 1 | 2; cans: RGB; pipe: RGB; sash: Sash; stack: number; tile: RGB; door: RGB; close: Close; arched: boolean;   wear: number; wash: number;
    next: Map<number, House>;
}
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], times = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
export const pick = <V>(list: V[], r: number) => list[Math.min(list.length - 1, r * list.length | 0)];
const known = new WeakMap<TileData, House[]>();
export function houses(t: TileData): House[] {
  let list = known.get(t); if (list) return list; list = []; const walls: { h: House; k: number; w: Wall }[] = [];
  for (const b of lots(t)) {
    if (b.kind > 1 || !b.rings[0] || b.top - b.lo < 2.4) continue; const r = b.rings[0], o = outline(r.pts, r.face, r.cover, true); if (o.walls.length < 3 || o.area < 12) continue;
    const h = { at: [t.x0, t.z0], b, walls: o.walls, fronts: [], corners: [], pave: pavement(t, b), next: new Map(), row: b.id, area: o.area } as unknown as House; list.push(h);
    o.walls.forEach((w, k) => { if (w.face === PARTY && w.len > 2) walls.push({ h, k, w }); });
  }
  join(walls); for (const h of list) measure(h); level(list); const done = new Set<House>(); for (const h of list) decide(h, t, done); known.set(t, list); return list;
}
function join(walls: { h: House; k: number; w: Wall }[]) {
  const grid = new Map<number, typeof walls>(), key = (x: number, z: number) => Math.floor(x / 8) * 4096 + Math.floor(z / 8);
  for (const e of walls) { const q = key(e.w.x + e.w.ux * e.w.len / 2, e.w.z + e.w.uz * e.w.len / 2); grid.get(q)?.push(e) ?? grid.set(q, [e]); }
  for (const e of walls) {
    const mx = e.w.x + e.w.ux * e.w.len / 2, mz = e.w.z + e.w.uz * e.w.len / 2; let best = 2.5, who: House | null = null;
    for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const o of grid.get(key(mx + a * 8, mz + c * 8)) ?? []) {
      if (o.h === e.h || o.w.ux * e.w.ux + o.w.uz * e.w.uz > -.95) continue; const dx = o.w.x + o.w.ux * o.w.len / 2 - mx, dz = o.w.z + o.w.uz * o.w.len / 2 - mz, off = Math.abs(dx * -e.w.uz + dz * e.w.ux), far = Math.abs(dx * e.w.ux + dz * e.w.uz);
      if (off < .8 && far < 4 && off + far * .3 < best) { best = off + far * .3; who = o.h; }
    }
    if (who) e.h.next.set(e.k, who);
  }
  const seen = new Set<House>(), all = [...new Set(walls.map(e => e.h))].sort((a, b) => a.next.size - b.next.size || a.b.id - b.b.id);
  for (const first of all) { if (seen.has(first)) continue; seen.add(first); const line = [first]; for (let k = 0; k < line.length; k++) { const h = line[k]; let run = 0; for (const o of h.next.values()) if (!seen.has(o)) { seen.add(o); o.row = rnd(o.b.id, 7) < (o.b.trade && !o.b.kind ? .66 : .36) || run++ ? o.b.id : h.row; line.push(o); } } }
}
function measure(h: House) {
  const { b } = h; let score = -1e9; h.main = null;
  for (const w of h.walls) if (w.face === STREET && w.len > 2.2) { const s = Math.min(w.len, 24) + (h.next.size && w.len > 5 ? 6 : 0); if (s > score) { score = s; h.main = w; } }
  h.main ??= h.walls.reduce((a, w) => w.face !== PARTY && w.len > a.len ? w : a, h.walls.find(w => w.face !== PARTY) ?? h.walls[0]);
  let hi = -1e9, lo = 1e9; for (const w of h.walls) if (w.face === STREET || w === h.main) for (const f of [0, .5, 1]) { const y = h.pave(w.x + w.ux * w.len * f - w.uz * .5, w.z + w.uz * w.len * f + w.ux * .5); hi = Math.max(hi, y); lo = Math.min(lo, y); } h.hi = hi; h.lo = lo;
  const w = h.main, across = h.walls.reduce((m, q) => { let d = 0; for (const p of [[q.x, q.z], [q.x + q.ux * q.len, q.z + q.uz * q.len]]) d = Math.max(d, (p[0] - w.x) * w.uz - (p[1] - w.z) * w.ux); return Math.max(m, d); }, 0); h.depth = Math.max(3, Math.min(across, h.area / Math.max(w.len, 3) * 1.15, 22));
  h.ridge = b.top; let e = b.eave < b.top - .3 ? b.eave : b.top - (b.shape ? Math.min(h.depth * .5 * .72, 4.2, (b.top - hi) * .33) : 0); e = Math.max(e, hi + 2.3); h.eave = Math.min(e, b.top); h.ridge = Math.max(b.top, h.eave);
}
function level(list: House[]) {
  const seen = new Set<House>(); for (const s of list) {
    if (seen.has(s)) continue; const group = [s]; seen.add(s); let sum = 0; for (let k = 0; k < group.length; k++) { sum += group[k].eave; for (const o of group[k].next.values()) if (!seen.has(o) && Math.abs(o.eave - s.eave) < .7 && Math.abs(o.hi - s.hi) < 1.6 && o.b.kind === s.b.kind && (o.b.kind || o.row === s.row)) { seen.add(o); group.push(o); } }
    if (group.length > 1) { const e = sum / group.length, r = group.map(h => h.ridge - h.eave).sort((a, b) => a - b)[group.length >> 1]; for (const h of group) { const own = h.ridge - h.eave; h.eave = Math.max(e, h.hi + 2.3); h.ridge = h.eave + (Math.abs(own - r) < 1.6 ? r : own); } }
  }
  const up = new Map<number, number>(); for (const s of list) for (const o of s.next.values()) if (!s.b.kind && !o.b.kind && s.row !== o.row && Math.abs(s.eave - o.eave) < .5 && !up.has(s.row) && !up.has(o.row)) up.set(rnd(s.row, 11) < rnd(o.row, 11) ? s.row : o.row, (rnd(s.row + o.row, 12) < .35 ? -1 : 1) * (.6 + rnd(s.row, 13) * .75));
  for (const h of list) { const d = up.get(h.row); if (d && h.eave + d > h.hi + 5) { h.eave += d; h.ridge += d; } }
}
function decide(h: House, t: TileData, done: Set<House>) {
  let best = -1, at = 0; const near = [...h.next.values()].filter(o => done.has(o)); for (let k = 0; k < 6; k++) { looks(h, t, k); const d = near.length ? Math.min(...near.map(o => differ(h, o))) : 9; if (d > best) { best = d; at = k; } if (d >= 6) break; } if (near.length && best < 6) looks(h, t, at); shape(h, t); done.add(h);
}
export function differ(a: House, b: House) {
  const far = (p: RGB, q: RGB) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 24 ? 1 : 0;
  return far(a.stone, b.stone) + (a.life !== b.life ? 1 : 0) + (a.family !== b.family ? 1 : 0) + (a.close !== b.close ? 1 : 0) + far(a.close === 'tiled' ? a.tile : a.door, b.close === 'tiled' ? b.tile : b.door) + (a.sash[0] !== b.sash[0] || a.sash[1] !== b.sash[1] ? 1 : 0) + far(a.sashes[0], b.sashes[0]) + far(a.cans, b.cans) + (a.stack !== b.stack ? 1 : 0) + far(a.pipe, b.pipe) + (Math.abs(a.wear - b.wear) > .25 ? 1 : 0) + (a.attic !== b.attic ? 1 : 0) + ((a.b.trade > 0) !== (b.b.trade > 0) ? 1 : 0);
}
function looks(h: House, t: TileData, salt: number) {
  const { b, main } = h, w = main!, id = b.id + salt * 100003, R = (k: number) => rnd(id, k), S = (k: number) => rnd(h.row, k), red = b.mat === 2 || b.mat === 4 || (b.mat === 0 && S(1) < (b.kind ? .15 : .42)), alone = h.next.size === 0 && h.area < 420, X = t.x0 + w.x + w.ux * w.len / 2 + w.uz * h.depth / 2, Z = t.z0 + w.z + w.uz * w.len / 2 - w.ux * h.depth / 2, y = h.style = styleOf(b.kind, red, alone, X, Z, S(2), w.len), H = h.eave - h.hi, seen = knownAt(X, Z); h.seed = R(0);
  h.family = draw(y.family, S(4)); { const told = toldOf(b) as Family | undefined; if (told && y.family.some(q => q[0] === told)) h.family = told; if (seen?.family) h.family = seen.family; } if (H < 7 && !['georgian', 'villa', 'terrace', 'early'].includes(h.family)) h.family = b.kind ? 'villa' : 'early'; if (h.family === 'early' && H > 15.5) h.family = 'plain'; if (h.family === 'warehouse' && H < 11) h.family = 'plain'; const f = h.family; h.model = MODELS[f]; h.reveal = h.model.deep + S(35) * .04;
  const life = h.life = seen?.life ?? draw(y.life, R(4)), L = LIVES[life]; h.wash = life === 'sooty' ? 2 : life === 'cleaned' ? 0 : life === 'harmed' ? 3 : 1; const grey = b.mat === 3; h.stone = mix(times(grey ? [138, 134, 126] : pick(y.stone, S(5)), .93 + R(6) * .13), pick(y.stone, R(7)), .35); const lum = h.stone[0] * .3 + h.stone[1] * .55 + h.stone[2] * .15;
  h.stone = times(mix(h.stone, [lum * 1.1, lum * 1.03, lum * .92], L.pale * (red ? .35 : 1)), L.tone); if (life === 'sooty') h.stone = mix(h.stone, y.soot, .3); h.soot = L.soot[0] + R(8) * (L.soot[1] - L.soot[0]); h.wear = L.wear[0] + (L.wear[1] - L.wear[0]) * R(41); h.painted = R(42) < L.painted && y.paint.length ? pick(y.paint, R(43)) : null;
  h.dress = times(mix(h.stone, [190, 174, 146], red ? .03 : .06), 1.02); h.rear = y.rear ? mix(y.rear, h.stone, R(9) < .3 ? .8 : .12) : mix(h.stone, [140, 128, 108], .4); h.slate = times(pick(y.slate, R(10)), .92 + R(11) * .16);
  h.upper = draw(y.upper, S(12)); h.ground = draw(y.ground, S(13)); if (h.upper === ROCKFACE) h.ground = ROCKFACE; if (f === 'hooded' && S(14) < .6) h.ground = CHANNEL; if (f === 'warehouse') { h.upper = ASHLAR; h.ground = S(14) < .7 ? CHANNEL : ROCKFACE; } if (f === 'early' && h.upper === ROCKFACE) h.upper = DROVED; h.back = draw(y.back, R(14)); h.gable = draw(y.gable, R(15)); h.gableTone = h.gable === HARL ? pick(y.render, R(16)) : h.gable === BRICK ? [130, 104, 92] : h.rear; if (h.back === HARL) h.rear = pick(y.render, R(19));
  const whites = pick(WHITE, R(29)), dark = pick(DARK, R(28)), mostly = R(27) < y.white; h.sashes = [0, 1, 2, 3, 4, 5, 6, 7].map(k => k ? R(20 + k) < y.white ? pick(WHITE, R(30 + k)) : pick(DARK, R(30 + k)) : mostly ? whites : dark); h.sash = draw(y.sash, R(21) < .6 ? S(21) : R(22)); if (h.model.small && R(36) < .6) h.sash = [TOPG, LOWG];
  h.attic = b.shape === 3 || R(17) < y.dormer; h.parapet = draw(y.parapet, S(18)); if (f === 'plain' || f === 'baronial' || f === 'early') h.parapet = 'gutter'; if (f === 'warehouse') h.parapet = 'block'; h.cans = pick(y.cans, R(23)); h.stack = draw(y.stack, R(24)); h.pipe = R(18) < .16 ? times(h.stone, .8) : pick(y.pipe, R(18)); h.close = seen?.close ?? draw(y.close, R(25)); if (life === 'cleaned' && h.close === 'tiled' && R(37) < .5) h.close = 'secure'; h.tile = pick(y.tiles, R(26)); h.door = pick(y.doors, R(39)); h.arched = S(38) < y.arch; const [long, flat] = y.ends ?? [.3, .2], e = S(44); h.ends = f === 'early' || (e < long && f !== 'georgian' && f !== 'warehouse') ? 1 : e < long + flat && f !== 'baronial' && f !== 'villa' ? 2 : 0; h.crown = pick(y.crown ?? CROWNS[f] ?? ['point'], S(45));
}
  const CROWNS: Partial<Record<Family, Crown[]>> = { baronial: ['step', 'step', 'point'], bayed: ['point', 'curve', 'step'], hooded: ['point', 'curve'], plain: ['chimney', 'chimney', 'point'], early: ['chimney'], villa: ['point'], terrace: ['curve'] };
function sunk(h: House, w: Wall): number[] {
  if (h.shop) return []; let lo = 1e9, hi = -1e9; for (const f of [.06, .35, .65, .94]) { const y = h.pave(w.x + w.ux * w.len * f - w.uz * .5, w.z + w.uz * w.len * f + w.ux * .5); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  const down = h.floors[0] - (h.cellar ? 1.2 : 0) - (hi + .15); if (down < 1.9) return []; const n = Math.max(1, Math.round(down / 3.15)), at = hi + .15 + (h.cellar ? .4 : 0), all = h.floors[0] - at; return Array.from({ length: n }, (_, k) => at + all * k / n);
}
function shape(h: House, t: TileData) {
  const { b, main } = h, y = h.style, id = b.id, R = (k: number) => rnd(id, k), S = (k: number) => rnd(h.row, k), H = h.eave - h.hi;
  const f = h.family;
  h.shop = b.trade > 0 ? (b as Lot).sign ?? h.hi + Math.min(4.2, b.h * .5) : 0; h.cellar = 0; const want = y.storey; let base = h.hi + .15;
  if (!h.shop && y.cellar && f !== 'villa' && H > 8.4) { h.cellar = y.cellar[0] + S(3) * (y.cellar[1] - y.cellar[0]); base = h.hi + h.cellar; } else if (!h.shop && f === 'villa') base = h.hi + .4;
  const frieze = f === 'georgian' ? .55 : .35, room = h.eave - frieze - base; let n: number, first: number;
  if (h.shop) { const rest = h.eave - frieze - h.shop - .25; n = rest < 1.9 ? 0 : Math.max(1, b.levels > 1 && Math.abs(rest / (b.levels - 1) - want) < .75 ? b.levels - 1 : Math.round(rest / want)); first = h.shop + .25; n++; }
  else { n = b.levels > 0 && Math.abs(room / b.levels - want) < .8 ? b.levels : Math.max(1, Math.round((room - .35) / want)); first = base + (n > 1 ? room * 1.1 / (n + .1) : room); }
  const share = f === 'georgian' ? [1.16, .92, .8, .8, .8, .8] : f === 'terrace' ? [1.08, .92, .9, .9, .9, .9] : [1, 1, 1, 1, 1, 1, 1, 1]; let sum = 0; for (let k = 0; k < n - 1; k++) sum += share[k] ?? .9; h.floors = [h.shop ? h.hi + .15 : base]; if (n > 1) { let up = first; for (let k = 0; k < n - 1; k++) { h.floors.push(up); up += (h.eave - frieze - first) * (share[k] ?? .9) / sum; } } h.floors.push(h.eave - frieze);
  h.roofed = b.shape || 1;
  h.walls.forEach(q => { if (q.face !== STREET && q !== main) return; if (q.len < 1) return; h.fronts.push({ wall: q, strips: [], doors: [], main: q === main, sunk: sunk(h, q), trimA: 0, trimB: 0, plot: 0, own: [] }); });
  if (f !== 'georgian' && f !== 'villa' && f !== 'warehouse' && b.shape !== 0 || f === 'baronial') for (const a of h.fronts) for (const c of h.fronts) {
    if (a === c || a.wall.len < 5 || c.wall.len < 5 || Math.abs(a.wall.x + a.wall.ux * a.wall.len - c.wall.x) + Math.abs(a.wall.z + a.wall.uz * a.wall.len - c.wall.z) > .1) continue;
    const turn = a.wall.ux * c.wall.uz - a.wall.uz * c.wall.ux, cos = a.wall.ux * c.wall.ux + a.wall.uz * c.wall.uz; if (turn > -.3 || cos < -.72 || cos > .72) continue; const q = R(40); if (q > y.corner[0] + y.corner[1]) continue;
    const tower = q < y.corner[0], half = Math.PI / 2 - Math.acos(Math.max(-1, Math.min(1, cos))) / 2, r = tower ? 1.85 : 1.5, trim = tower ? INSET / Math.tan(half) + Math.sqrt(r * r - INSET * INSET) : r; a.trimB = trim; c.trimA = trim; h.corners.push({ left: h.fronts.indexOf(a), right: h.fronts.indexOf(c), shape: tower ? 'tower' : 'cut', r });
  }
  for (const q of h.fronts) lay(h, q, S, R); plots(h, t, S); if (h.shop) bare(h, t);
}
function fit(list: string[], m: Model, len: number, r: number): { row: string; give: number } {
  let cost = 1e9, out = { row: list[0], give: 1 }; list.forEach((row, k) => { let fixed = 0, wall = .3; for (const c of row) if (c === 'B' || c === 'O') { fixed += m.wide[c]!; wall += m.beside * 2; } else { const w = m.wide[c as Letter]!, o = opening(m, c as Letter); fixed += o; wall += w - o; } const give = (len - fixed) / wall, q = give < .42 ? 9 - give : Math.abs(Math.log(give)) + ((r * 97 + k * .618) % 1) * .16; if (q < cost) { cost = q; out = { row, give }; } }); return out;
}
const MULL = .26, opening = (m: Model, c: Letter) => c === 'S' ? m.one : c === 'T' ? m.two * 2 + MULL : c === 'H' ? m.three[0] * 2 + m.three[1] + MULL * 2 : c === 'W' ? 2.15 : c === 'D' ? 1.6 : 1.3;
const windows = (m: Model, c: Letter, over: number[], face: number[]): number[] => c === 'S' ? [m.one] : c === 'T' ? [m.two, m.two] : c === 'H' ? [m.three[0], m.three[1], m.three[0]] : c === 'W' ? [2.15] : c === 'D' ? [1.6] : c === 'C' ? over : face;
function lay(h: House, q: Front, S: (k: number) => number, R: (k: number) => number) {
  const { wall } = q, f = h.family, m = h.model, a0 = q.trimA, b0 = wall.len - q.trimB, L = b0 - a0, near = (u: number) => h.pave(wall.x + wall.ux * u - wall.uz * .4, wall.z + wall.uz * u + wall.ux * .4), strips = q.strips; if (L < .8) return;
  const over = pick(m.over, S(56)), face = pick(m.face, S(57)), add = (kind: Kind, a: number, b: number, win: number[], out = 0, slant = 0, letter?: Letter) => strips.push({ kind, a, b, lights: win.length, win, out, slant, gable: false, flat: strips.length, letter });
  if (L < 2.6) { add('wall', a0, b0, L > 1.02 ? [Math.min(m.one, L - .56)] : []); return; }
  const door = q.main && wall.len > 4.5, v = h.style.bay, out = v.out[0] + S(52) * (v.out[1] - v.out[0]), slant = v.slant[0] + S(50) * (v.slant[1] - v.slant[0]), round = S(53) < v.bow, parts = Math.max(1, Math.round(L / m.usual - (m.usual < 12 ? 0 : .12)));
  if (wall.bays.length) {
    let u = a0; const fill = (a: number, b: number) => { const l = b - a, w = m.wide.S!; if (l < 1.6) { if (l > .02) add('wall', a, b, []); return; } const n = Math.max(1, Math.round(l / w)); for (let k = 0; k < n; k++) add('wall', a + l * k / n, a + l * (k + 1) / n, l / n > w * 1.2 ? [m.two, m.two] : [Math.min(m.one, l / n - .6)]); };
    for (let k = 0; k < wall.bays.length; k += 4) { const [a, b, d, s] = wall.bays.slice(k, k + 4); if (a < u - .05 || b > b0 + .05) continue; fill(u, a); const wide = b - a - s * 2; add('bay', a, b, wide > 2.2 ? [.88, .88] : [Math.min(1.25, wide - .3)], d, Math.max(s, .3)); u = b; } fill(u, b0);
    if (door) for (let k = 0; k < parts; k++) { let j = -1, far = 1e9; strips.forEach((s, i) => { const d = Math.abs((s.a + s.b) / 2 - (a0 + L * (k + .5) / parts)); if (s.kind === 'wall' && s.b - s.a > 1.7 && d < far) { far = d; j = i; } }); if (j >= 0) { strips[j].kind = 'door'; strips[j].win = over; strips[j].lights = over.length; } }
  } else for (let p = 0; p < parts; p++) {
    const len = L / parts, a = a0 + p * len, pick1 = fit(door ? m.main : m.side, m, len, S(54)); let row = pick1.row; const g = pick1.give, pier = .15 * g; if (S(55) < .5 && f !== 'georgian') row = [...row].reverse().join(''); let u = a; const m0 = strips.length; let bare = pier;
    const rest = (to: number) => { if (to - u > .02) add('wall', u, to, []); u = to; };
    for (const c of row as Iterable<Letter>) {
      if (c === 'B' || c === 'O') { const w = m.wide[c]!, x = u + bare + m.beside * g; rest(x); add(round ? 'bow' : 'bay', x, x + w, face, out, round ? 0 : slant, c); u = x + w; bare = m.beside * g; continue; }
      const o = opening(m, c), w = o + (m.wide[c]! - o) * g, x = u + bare; rest(x); add(c === 'C' || c === 'D' ? 'door' : 'wall', x, x + w, windows(m, c, over, face), 0, 0, c); u = x + w; bare = 0;
    }
    const z = strips.at(-1)!, first = strips[m0]; if (z.out) rest(a + len); else z.b = a + len; if (first && !first.lights && strips[m0 + 1] && !strips[m0 + 1].out) { strips[m0 + 1].a = a; strips.splice(m0, 1); }
  }
  if (h.style.gablet && f !== 'georgian' && f !== 'warehouse' && h.parapet !== 'balustrade' && S(56) < h.style.gablet * (f === 'baronial' || f === 'early' ? 1.6 : 1)) {
    const bays = strips.filter(s => s.kind === 'bay' && s.b - s.a > 2.3); if (bays.length && S(58) < .75) { for (const s of bays) if (f !== 'baronial' || R(57 + s.flat) < .8) s.gable = true; }
    else { let best: Strip | null = null, far = 1e9; for (const s of strips) { const i = strips.indexOf(s), d = Math.abs((s.a + s.b) / 2 - (a0 + b0) / 2) - (s.lights > 1 ? 3 : 0); if (!s.out && s.lights && s.b - s.a > 2.3 && !strips[i - 1]?.out && !strips[i + 1]?.out && d < far) { far = d; best = s; } } if (best && L > 7) best.gable = true; }
  }
  strips.forEach((s, i) => { if (s.kind !== 'door') return; if (h.shop) { s.kind = 'wall'; return; }
    const u = (s.a + s.b) / 2, town = f === 'georgian' || f === 'terrace' || f === 'villa', y = Math.max(near(u), Math.min(near(u) + .3, Math.max(near(u - .7), near(u + .7)) - .04)), sill = !q.sunk.length && (h.cellar || f === 'villa') ? h.floors[0] : Math.max(y + .14, Math.min(q.sunk[0] ?? h.floors[0], y + .32)), steps = Math.max(1, Math.round((sill - y) / .165)); q.doors.push({ u, wide: Math.min(town ? 1.25 : 1.3, s.b - s.a - .5), high: town ? 2.5 : 2.35, y, sill, out: sill - y > .4 ? steps * .3 + .75 : .34, strip: i }); });
}
function plots(h: House, t: TileData, S: (k: number) => number) {
  if (h.shop || h.cellar || h.b.kind || h.family === 'warehouse' || S(47) > (h.style.plot ?? 0)) return; const corbelled = h.floors.length < 3;
  for (const q of h.fronts) { const w = q.wall; if (w.len < 6 || q.sunk.length || q.trimA || q.trimB) continue; const out = corbelled ? 0 : q.strips.reduce((m, s) => Math.max(m, s.out), 0), want = Math.max(.85 + S(48) * .4, out ? out + .42 : 0); let free = true;
    for (let k = 0; k < 7 && free; k++) for (const d of [.5, want, want + 1, want + 1.9]) { const u = w.len * (k + .5) / 7, x = t.x0 + w.x + w.ux * u - w.uz * d, z = t.z0 + w.z + w.uz * u + w.ux * d; if (x < t.x0 + 1 || z < t.z0 + 1 || x > t.x0 + 255 || z > t.z0 + 255) { free = false; break; } const c = t.surface(x, z); if (c !== WALK && c !== PLAZA) { free = false; break; } } if (free) q.plot = want; }
}
function bare(h: House, t: TileData) {
  const b = h.b as Lot, id = b.whole ?? b.id; for (const s of spans(t)) { if (s.b.id !== id) continue; for (const q of h.fronts) { const w = q.wall; if (w.ux * s.tx + w.uz * s.tz < .97 || Math.abs((s.ox - w.x) * w.uz - (s.oz - w.z) * w.ux) > 1.6) continue; const from = (s.ox - w.x) * w.ux + (s.oz - w.z) * w.uz; for (const u of s.units) if (u.kind === 'fill' && !u.trade) { const a = Math.max(0, from + u.u0), e = Math.min(w.len, from + u.u1), last = q.own.at(-1); if (e - a < .3) continue; if (last && a - last[1] < .1) last[1] = e; else q.own.push([a, e]); } } }
}
export { OPEN, PARTY, STREET };
