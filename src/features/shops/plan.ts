import { KERB, type TileData } from '../../core/tile'; import { buildings, rnd, type Building } from '../../core/shapes'; import { tone } from '../blocks/tone'; import { fact } from '../blocks/facts';
import { Namer, real, type Shop } from './names'; import { famousAt } from './famous'; import { TRADES, listed, ready, type Listed } from './list'; import type { Col } from './pen';
await ready; export { TRADES };
export type Hood = 'smart' | 'centre' | 'east' | 'plain';
export interface Unit {
  u0: number; u1: number;
  kind: 'shop' | 'wing' | 'home' | 'fill'; shop?: Shop; room: number; trade: string; seed: number;
    closed?: number;
    night?: number;
    like?: number;
}
export interface Span {
  b: Building; hood: Hood;   ox: number; oz: number; tx: number; tz: number; nx: number; nz: number; L: number;
    deep: number;   top: number; pave(u: number): number;
  units: Unit[]; corner0: boolean; corner1: boolean; id: number;   grand: 0 | 1 | 2;
    stone: Col; brick: boolean;
}
export const ROOMS = ['cafe', 'restaurant', 'chinese', 'chippy', 'bar', 'grocery', 'clothes', 'beauty', 'laundry', 'bakery', 'office', 'bookshop', 'goods', 'gallery', 'pharmacy', 'hotel', 'bikes', 'florist', 'bookie', 'gym', 'phones', 'super', 'lobby', 'lunch', 'clinic', 'cleaner', 'studio', 'sofas',
    'cafe2', 'dining2', 'bar2', 'corner2', 'clothes2', 'shoes2', 'barber2', 'sweets2', 'scots2', 'kebab2', 'bank2', 'jewel2', 'phones2', 'nails2', 'burger2', 'super2'];
const ROOM: Record<string, string> = { general: 'goods', bank: 'office', books: 'bookshop', bike: 'bikes', flowers: 'florist', coffee: 'cafe', boba: 'lunch', sweets: 'bakery', phone: 'phones', vape: 'pharmacy', optician: 'phones', post: 'goods', estate: 'office', solicitor: 'office', funeral: 'office', pet: 'goods', hardware: 'goods', gift: 'goods', home: 'sofas', jewelry: 'gallery', pawn: 'gallery', deli: 'grocery', wine: 'grocery', newsagent: 'grocery', butcher: 'bakery', discount: 'goods', charity: 'clothes', barber: 'beauty', tanning: 'clinic', tattoo: 'beauty', arcade: 'bookie', auto: 'goods', vacant: 'office' };
const ROOMY: Record<string, string[]> = { cafe: ['cafe', 'cafe2'], coffee: ['cafe2', 'cafe'], restaurant: ['restaurant', 'dining2'], bar: ['bar', 'bar2'], grocery: ['corner2', 'grocery'], newsagent: ['corner2'], wine: ['corner2', 'grocery'], clothes: ['clothes2', 'clothes', 'shoes2'], beauty: ['nails2', 'beauty'], barber: ['barber2', 'beauty'], gift: ['goods', 'scots2'], lunch: ['lunch', 'burger2'], chippy: ['chippy', 'kebab2'], bank: ['bank2', 'office'], jewelry: ['jewel2'], pawn: ['jewel2', 'phones2'], phone: ['phones2', 'phones'], sweets: ['sweets2'], super: ['super2', 'super'], vape: ['phones2', 'pharmacy'], tattoo: ['barber2'], discount: ['super2', 'goods'], office: ['bank2', 'office'], estate: ['office', 'bank2'] };
const SAYS: [RegExp, string[]][] = [[/kebab|shawarma|doner|döner|charcoal/i, ['kebab2', 'chippy']], [/burger|mcdonald's$|\bkfc\b|five guys|popeyes|subway|wendy|jollibee|taco bell/i, ['burger2']], [/candy|sweet|gobstopper|lindt|hotel chocolat/i, ['sweets2']], [/nail/i, ['nails2']], [/shoe|clarks|schuh|deichmann|foot ?locker|footasylum|dr\.? ?martens|\boffice\b.*shoe|loake|skechers|timberland/i, ['shoes2']], [/scot|tartan|kilt|glasgow gift|heritage|highland/i, ['scots2']]];
export const roomOf = (s: Shop, seed = 0, not = -1): number => { if (s.room) return Math.max(0, ROOMS.indexOf(s.room)); const says = s.trade === 'clothes' || s.trade === 'gift' || s.trade === 'lunch' || s.trade === 'chippy' || s.trade === 'beauty' || s.trade === 'bakery' ? SAYS.find(([w]) => w.test(s.name)) : undefined, l = (says?.[1] ?? ROOMY[s.trade] ?? [ROOM[s.trade] || s.trade]).map(n => Math.max(0, ROOMS.indexOf(n))), k = Math.floor(seed * 7.77 % 1 * l.length); return l[k] === not ? l[(k + 1) % l.length] : l[k]; };
const AREAS: [Hood, number, number, number, number][] = [
  ['smart', 55.8578, 55.8641, -4.2560, -4.2517], ['smart', 55.8588, 55.8606, -4.2520, -4.2462], ['east', 55.8490, 55.8585, -4.2478, -4.2260], ['east', 55.8585, 55.8650, -4.2400, -4.2260], ['centre', 55.8490, 55.8700, -4.2780, -4.2260] ];
const BOX = AREAS.map(([h, s, n, w, e]) => [h, (w + 4.2325) * 62480, (e + 4.2325) * 62480, -(n - 55.8555) * 111340, -(s - 55.8555) * 111340] as const);
export function hoodOf(x: number, z: number): Hood { for (const [h, x0, x1, z0, z1] of BOX) if (x > x0 && x < x1 && z > z0 && z < z1) return h; return 'plain'; }
export const likeness = (s: Span, q: Unit) => q.like ?? s.id * 13 + Math.round(q.u0 * 10);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const STEEL: Record<string, number> = { grocery: .85, newsagent: .9, wine: .95, bookie: .9, pawn: .95, phone: .85, vape: .9, barber: .75, beauty: .5, tanning: .7, chippy: .8, lunch: .7, charity: .6, pharmacy: .7, discount: .8, gift: .6, clothes: .55, jewelry: .95, general: .7, cleaner: .8, laundry: .6, butcher: .7, bakery: .45, cafe: .35, coffee: .2, sweets: .5, books: .3, hardware: .8, tattoo: .7, optician: .3, estate: .1, restaurant: .25, arcade: .5, post: .7, home: .5, pet: .6, flowers: .5, deli: .5, boba: .4 };
const STEELY: Record<Hood, number> = { smart: .2, centre: .55, east: 1.05, plain: 1 };
const SHUTS: Record<string, number> = { grocery: 22, newsagent: 19, wine: 22, bookie: 22, chippy: 25, lunch: 23, restaurant: 23, bar: 24, arcade: 24, cafe: 17.5, coffee: 18, bakery: 17.5, super: 22, gym: 22, barber: 18.5, vape: 20, phone: 18.5, tanning: 21 };
const evening = (hour: number) => clamp((hour - 18) / 4.5, .03, .93);
function shutting(s: { hood: Hood }, q: Listed | null, trade: string, id: number): { closed?: number; night?: number } {
  const has = q?.read ? !!q.read.shutter || !('doors' in q.read) && rnd(id, 403) < (STEEL[trade] ?? 0) * STEELY[s.hood] : rnd(id, 403) < (STEEL[trade] ?? 0) * STEELY[s.hood]; if (!has) return { closed: 0, night: 0 };
  const hour = q?.shuts ? q.shuts / 4 : (SHUTS[trade] ?? 17.5) + rnd(id, 404) * .7; return { closed: 0, night: hour > 22.6 ? 0 : evening(hour + rnd(id, 405) * .4) };
}
const empty = (hood: Hood, r: number) => hood === 'smart' ? 5 : r < .55 ? 5 : r < .88 ? 1 : 4;
function stretches(pts: Float32Array, face: Uint8Array): [number[], number, number][] {
  const n = face.length, out: [number[], number, number][] = [], open = face.indexOf(0) >= 0 || face.indexOf(2) >= 0; let start = 0; if (open) { while (face[start] === 1) start++; } else { let m = -1e9; for (let k = 0; k < n; k++) { const v = pts[k * 2] + pts[k * 2 + 1] * .37; if (v > m) { m = v; start = k; } } }
  const split = (l: number[]) => { const a = l[0], b = l[l.length - 1], ax = pts[a * 2], az = pts[a * 2 + 1], dx = pts[b * 2] - ax, dz = pts[b * 2 + 1] - az, L = Math.hypot(dx, dz); let far = 0, at = -1; for (let k = 1; k < l.length - 1; k++) { const x = pts[l[k] * 2] - ax, z = pts[l[k] * 2 + 1] - az, d = L < .5 ? Math.hypot(x, z) : Math.abs(x * dz - z * dx) / L; if (d > far) { far = d; at = k; } } if (far > (L > 14 ? 1.35 : 1.05) && at > 0) { split(l.slice(0, at + 1)); split(l.slice(at)); } else if (L >= 2.6) out.push([l, a, b]); };
  let run: number[] = []; for (let q = 0; q <= n; q++) { const k = (start + q) % n; if (q < n && face[k] === 1) { if (!run.length) run.push(k); run.push((k + 1) % n); } else { if (run.length > 1) split(run); run = []; } }
  if (!out.length && open) {
    const len = (k: number) => Math.hypot(pts[(k + 1) % n * 2] - pts[k * 2], pts[(k + 1) % n * 2 + 1] - pts[k * 2 + 1]); let gap = -1, m = 0; for (let k = 0; k < n; k++) if (face[k] !== 1 && len(k) > m) { m = len(k); gap = k; }
    const on: number[] = []; for (let q = 1; q < n; q++) { const k = (gap + q) % n; if (face[k] === 1 || on.length) on.push(k); } while (on.length && face[on[on.length - 1]] !== 1) on.pop();
    if (on.length > 1 && on.every(k => face[k] === 1 || len(k) < 3)) { const a = on[0], b = (on[on.length - 1] + 1) % n; if (Math.hypot(pts[b * 2] - pts[a * 2], pts[b * 2 + 1] - pts[a * 2 + 1]) >= 4) out.push([[...on, b], a, b]); }
  } return out;
}
const WIDE: Record<string, number> = { cafe: 5.6, coffee: 6.2, lunch: 5.2, chippy: 5.4, restaurant: 7, bar: 8, grocery: 6.4, newsagent: 4.4, super: 18, clothes: 8, beauty: 4.8, barber: 4.4, laundry: 5.4, cleaner: 4.2, bakery: 5.2, butcher: 5, bank: 10, books: 6.2, general: 5.4, gift: 5.2, pharmacy: 7.5, hotel: 8, bike: 6, flowers: 4.4, boba: 4.6, sweets: 4.8, gym: 9, phone: 4.4, clinic: 5.4, optician: 5.6, vape: 4.6, tanning: 5, tattoo: 4.6, charity: 6.4, discount: 9, bookie: 7, arcade: 8, pawn: 5.6, post: 6, office: 5.4, estate: 5.8, solicitor: 5.4, funeral: 6.4, gallery: 6, pet: 5.4, hardware: 6.4, home: 8, jewelry: 4.8, deli: 5.2, wine: 5, studio: 6.4, auto: 10, vacant: 6, door: 1.5 };
const HALLS = new Set(['super', 'clothes', 'home', 'hardware', 'gym', 'auto', 'general', 'books', 'pharmacy', 'bar', 'bank', 'discount']), ABOVE = new Set(['clinic', 'office', 'solicitor', 'studio', 'gym', 'beauty', 'gallery', 'tattoo', 'post', 'estate']);
const MIX: Record<Hood, string[]> = { smart: ['clothes', 'clothes', 'cafe', 'jewelry', 'gift', 'beauty'], centre: ['lunch', 'cafe', 'barber', 'phone', 'grocery', 'beauty', 'restaurant', 'vape', 'office'], east: ['barber', 'chippy', 'grocery', 'phone', 'general', 'bookie', 'home', 'cafe', 'charity'], plain: ['grocery', 'chippy', 'barber', 'beauty', 'bookie', 'cafe', 'pharmacy', 'lunch', 'tanning', 'newsagent'] };
interface Side { a: number; e: number; L: number; ox: number; oz: number; tx: number; tz: number; nx: number; nz: number; deep: number; items: { q: Listed; u: number }[] }
interface House { b: Building; S: Side[]; main: Side; big: boolean; hood: Hood }
interface Slot { u: number; w: number; a: number; fixed: boolean; q?: Listed; door?: string }
function opened(r: Building['rings'][0], decks: Float32Array[]): Uint8Array {
  let out: Uint8Array = r.face; const n = r.face.length, p = r.pts; for (let k = 0; k < n; k++) { if (r.face[k] !== 0) continue; const e = (k + 1) % n, dx = p[e * 2] - p[k * 2], dz = p[e * 2 + 1] - p[k * 2 + 1], l = Math.hypot(dx, dz); if (l < 6) continue; const x = (p[k * 2] + p[e * 2]) / 2 + dz / l * 1.5, z = (p[k * 2 + 1] + p[e * 2 + 1]) / 2 - dx / l * 1.5;
    if (decks.some(d => { let on = false; for (let i = 0, j = d.length / 2 - 1; i < d.length / 2; j = i++) if (d[i * 2 + 1] > z !== d[j * 2 + 1] > z && x < (d[j * 2] - d[i * 2]) * (z - d[i * 2 + 1]) / (d[j * 2 + 1] - d[i * 2 + 1]) + d[i * 2]) on = !on; return on; })) { if (out === r.face) out = r.face.slice(); out[k] = 1; } } return out;
}
export function plan(t: TileData): Span[] {
  const out: Span[] = [], H: House[] = [], names = new Namer(((t.i * 37 + t.j * 91) % 997 + 997) % 997), pave = (x: number, z: number) => t.height(t.x0 + x, t.z0 + z) + KERB;
  const all = [...buildings(t)], decks = all.filter(b => b.min > 4).map(b => b.rings[0].pts);
  for (const b of all) {
      const told = fact(b)?.ground; if (told && told !== 'shop') continue;
    if (!b.trade && !listed(t.i, t.j).length || b.min > 1 || b.kind === 10 || b.h < 2.6) continue; const r = b.rings[0];
    const S = stretches(r.pts, opened(r, decks)).map(([l, a, e]): Side => { const ax = r.pts[a * 2], az = r.pts[a * 2 + 1], ex = r.pts[e * 2], ez = r.pts[e * 2 + 1], L = Math.hypot(ex - ax, ez - az), dx = (ex - ax) / L, dz = (ez - az) / L, nx = dz, nz = -dx; let hi = 0, lo = 0; for (const k of l) { const d = (r.pts[k * 2] - ax) * nx + (r.pts[k * 2 + 1] - az) * nz; hi = Math.max(hi, d); lo = Math.min(lo, d); } return { a, e, L, ox: ex + nx * hi, oz: ez + nz * hi, tx: -dx, tz: -dz, nx, nz, deep: hi - lo, items: [] }; });
    if (!S.length) continue;
    const big = b.h > 26 || b.kind === 5, small = S.filter(s => s.L >= 4), main = (small.length ? small : S).reduce((p, s) => (big ? s.L > p.L : p.L > 13 ? s.L < p.L : s.L <= 13 && s.L > p.L) ? s : p); H.push({ b, S, main, big, hood: hoodOf(t.x0 + r.pts[0], t.z0 + r.pts[1]) });
  }
  for (const q of listed(t.i, t.j)) {
    let best: Side | null = null, at = 0, near = q.sure ? 2.5 : 1.2;
    for (const h of H) for (const s of h.S) { const dx = q.x - s.ox, dz = q.z - s.oz, d = dx * s.nx + dz * s.nz; if (d > .6 || d < -s.deep - .6 || q.nx * s.nx + q.nz * s.nz < .7) continue; const u = dx * s.tx + dz * s.tz, off = Math.max(-u, u - s.L, 0) + Math.max(d, -s.deep - d, 0); if (off < near) { near = off; best = s; at = u; } }
    best?.items.push({ q, u: at });
  }
  for (const h of H) {
    const { b, S, hood } = h; if (!b.trade && !S.some(s => s.items.length)) continue; const own: (Span | null)[] = []; let count = 0;
    for (const s of S) {
      const P = (u: number) => pave(s.ox + s.tx * u + s.nx * .5, s.oz + s.tz * u + s.nz * .5), hi = Math.max(P(0), P(s.L / 2), P(s.L)), top = hi + Math.min(4.2, Math.max(b.h * .5, Math.min(2.95, b.h - .35))), id = b.id * 7 + count++; if (top > b.top + .1) { own.push(null); continue; }
      const { c, brick } = wall(b, s, t), span: Span = { b, hood, ox: s.ox, oz: s.oz, tx: s.tx, tz: s.tz, nx: s.nx, nz: s.nz, L: s.L, deep: s.deep, top, pave: P, units: [], corner0: S.some(o => o !== s && o.a === s.e), corner1: S.some(o => o !== s && o.e === s.a), id, grand: 0, stone: c, brick }; own.push(span); out.push(span);
    }
    const m = h.main, mx = m.ox + m.tx * m.L / 2, mz = m.oz + m.tz * m.L / 2, walked = hood !== 'plain' && listed(t.i, t.j).some(q => q.sure && q.nx * m.nx + q.nz * m.nz > .9 && Math.hypot(q.x - mx, q.z - mz) < 26);
    if (h.big || S.some((s, k) => own[k] && s.items.length)) divide(h, own, names, t.x0, t.z0); else rows(h, own, names, walked);
    const units = own.flatMap(o => o?.units ?? []), lead = units.find(o => o.kind === 'shop'); for (const o of units) if (o.kind === 'wing' && !o.shop) { o.shop = lead?.shop ?? names.pick(o.trade, undefined, h.hood !== 'plain'); o.room = roomOf(o.shop); o.closed = lead?.closed; o.night = lead?.night; }
  }
  return out;
}
const MATS: Col[] = [[168, 156, 136], [186, 164, 124], [146, 88, 68], [132, 130, 124], [130, 74, 58], [168, 160, 146], [206, 200, 186], [96, 102, 106], [142, 140, 134], [176, 152, 112]];
function wall(b: Building, s: Side, t: TileData): { c: Col; brick: boolean } { const q = tone(b as any, s.nx, s.nz, t.x0 + s.ox, t.z0 + s.oz); if (q) return { c: q.c as Col, brick: q.brick }; const k = .9 + rnd(b.id, 609) * .16; return { c: (MATS[b.mat] ?? MATS[0]).map(v => Math.min(255, v * k)) as Col, brick: b.mat === 4 || b.mat === 9 }; }
export const mural = (_: Span, __: number) => false;
function rows({ b, S, main, hood }: House, own: (Span | null)[], names: Namer, walked = false) {
  const first = TRADES[b.trade];
  S.forEach((s, at) => {
    const span = own[at]; if (!span) return; const id = span.id, U = span.units, R = (k: number) => rnd(id, k), upstairs = b.h > 7 && b.kind !== 7;
    const shop = (u0: number, u1: number, trade: string, k: number) => { const q = names.pick(trade, undefined, hood !== 'plain'); U.push({ u0, u1, kind: 'shop', shop: q, room: roomOf(q, R(300 + k), U[U.length - 1]?.room), trade, seed: R(300 + k), ...shutting(span, null, trade, id * 31 + k) }); };
    if (s === main || S.length > 1 && s.L > 6 && s.L <= 13 && main.L > 13) {
      const door = upstairs && s.L > 6.4 ? 1.5 : 0, n = Math.max(1, Math.round((s.L - door) / (b.kind > 4 ? 8 : 5.6))), w = (s.L - door) / n, mid = n > 1 ? n >> 1 : R(1) < .5 ? 0 : 1; let u = 0;
      for (let k = 0; k <= n; k++) { if (door && k === mid) { U.push({ u0: u, u1: u + door, kind: 'home', room: 0, trade: '', seed: R(8) }); u += door; } if (k < n) { const own = k === Math.floor(R(3) * n); if (hood === 'plain' || own && !walked) shop(u, u + w, own ? first : MIX[hood][Math.floor(R(20 + k) * MIX[hood].length)], k); else U.push({ u0: u, u1: u + w, kind: 'fill', room: ROOMS.indexOf('lobby'), trade: 'bay', seed: R(20 + k) });   u += w; } }
    } else if (walked) { const n = Math.max(1, Math.round(s.L / 4.6)); for (let k = 0; k < n; k++) U.push({ u0: s.L * k / n, u1: s.L * (k + 1) / n, kind: 'fill', room: 0, trade: '', seed: R(30 + k) });
    } else {
      const near0 = span.corner0 && s.e === main.a, w = Math.min(s.L, 3.4 + R(2) * 2.2), n = Math.max(0, Math.round((s.L - w) / 4.6)), m = n ? (s.L - w) / n : 0, wing = (u0: number, u1: number) => U.push({ u0, u1, kind: 'wing', room: -1, trade: first, seed: R(5) }); let u = 0;
      if (near0 || n === 0) { wing(0, n ? w : s.L); u = n ? w : s.L; } for (let k = 0; k < n; k++) { U.push({ u0: u, u1: u + m, kind: 'fill', room: 0, trade: '', seed: R(30 + k) }); u += m; } if (!near0 && n) wing(u, s.L);
    }
  });
}
function divide({ b, S, main, big, hood }: House, own: (Span | null)[], names: Namer, X0: number, Z0: number) {
  const flats = b.kind === 3 || b.kind === 11, grand = big || (b.kind === 3 || b.kind === 4) && b.h > 11 && main.L > 12 ? flats ? 1 : 2 : 0, hall = ROOMS.indexOf('lobby'), upstairs = b.h > 7 && b.kind !== 7, beat = 4.3 + rnd(b.id, 611) * 1.7;
  if (!S.some((s, k) => own[k] && s.items.length) && b.trade) { const k = S.indexOf(main); if (own[k]) main.items.push({ q: { x: 0, z: 0, nx: 0, nz: 0, trade: TRADES[b.trade], wide: 0, sure: false, rank: 1, name: '', food: 0, shuts: 0 }, u: main.L * (rnd(b.id, 612) < .5 ? .2 : .8) }); }
  const inn = S.some(s => s.items.some(i => i.q.trade === 'hotel')), front = S.reduce((p, s, k) => own[k] && (!p || s.L - s.items.length * 5 > p.L - p.items.length * 5) ? s : p, null as Side | null);
  const rest = (o: Span, a: number, e: number, k0: number) => { const n = Math.max(1, Math.round((e - a) / (grand ? beat : 4.6))), w = (e - a) / n; for (let k = 0; k < n; k++) o.units.push({ u0: a + k * w, u1: a + (k + 1) * w, kind: 'fill', room: grand ? hall : 0, trade: grand ? flats ? 'flat' : rnd(o.id, 640 + k0 + k) < .3 ? 'show' : 'bay' : '', seed: rnd(o.id, 30 + k0 + k) }); };
  S.forEach((s, at) => {
    const span = own[at]; if (!span) return; span.grand = grand as 0 | 1 | 2; if (!s.items.length) return; const { id, L, units: U } = span, R = (k: number) => rnd(id, k), read = s.items.some(i => i.q.sure); let its = s.items.slice().sort((p, q) => p.u - q.u);
    const lobby = read || !grand || inn || s !== front ? 0 : L > 30 ? 7 : L > 18 ? 5 : L > 10 ? 3.4 : 0, door = read || grand || !upstairs ? 0 : L - its.length * 3 > 1.5 ? 1.5 : 0, room = L - lobby - door;
    const least = (i: { q: Listed }) => i.q.sure ? Math.min(i.q.wide || 2.4, i.q.trade === 'door' ? 1.1 : 2.2) : 3.05, need = () => its.reduce((v, i) => v + least(i), 0);
    const doubt = (q: Listed) => (q.sure ? -9 : q.rank === 3 ? 2.5 : q.rank) + (ABOVE.has(q.trade) ? .4 : 0); while (its.length > 1) { const w = its.reduce((p, q) => doubt(q.q) >= doubt(p.q) ? q : p); if (doubt(w.q) > -5 && (need() > room || doubt(w.q) > 2.2 && room / its.length < 4.4)) its = its.filter(q => q !== w); else break; }
    const slots: Slot[] = its.map(({ q, u }, k) => ({ q, u, a: 0, fixed: q.sure && q.wide > 0, w: q.wide < 0 && HALLS.has(q.trade) ? Math.min(L, 24) : q.wide > 0 ? clamp(q.wide, 1, 60) : (WIDE[q.trade] ?? 6) * (.88 + R(100 + k) * .24), door: q.trade === 'door' ? '' : undefined }));
    if (lobby) slots.push({ u: L * (.36 + R(120) * .28), w: lobby, a: 0, fixed: true, door: flats ? 'condo' : 'lobby' });
    if (door) { const m = its.length > 1 ? 1 + Math.floor(R(122) * (its.length - 1)) : 0; slots.push({ u: m ? (its[m - 1].u + its[m].u) / 2 : R(1) < .5 ? L + 9 : -9, w: door, a: 0, fixed: true, door: '' }); }
    const fixed = slots.reduce((v, q) => v + (q.fixed ? q.w : 0), 0), loose = slots.filter(q => !q.fixed), sum = loose.reduce((v, q) => v + q.w, 0);
    if (loose.length) { const f = Math.max((L - fixed) / sum, .3); if (f < 1) for (const q of loose) q.w = Math.max(q.w * f, 1.6); else if (!read) for (const q of loose) q.w *= Math.min(f, loose.length === 1 && L < 10.5 ? 9 : 1.4); }
    { const all = slots.reduce((v, q) => v + q.w, 0); if (all > L) for (const q of slots) q.w *= L / all; }
    slots.sort((p, q) => p.u - q.u); let end = 0; for (const q of slots) { q.a = Math.max(end, q.u - q.w / 2); end = q.a + q.w; } end = L; for (let k = slots.length - 1; k >= 0; k--) { const q = slots[k]; q.a = Math.min(q.a, end - q.w); end = q.a; }
    const gaps: [number, number][] = [], few = grand ? 1.5 : 2.1; for (let k = 0; k <= slots.length; k++) { const l = slots[k - 1], r = slots[k], a = l ? l.a + l.w : 0, g = (r ? r.a : L) - a; if (g < .02) continue; if (g > few) { gaps.push([a, a + g]); continue; } const x = l && (l.door === undefined || !r) ? l : null, y = r && (r.door === undefined || !l) ? r : null, h = x && y ? g / 2 : g; if (x) x.w += h; if (y) { y.a -= h; y.w += h; } if (!x && !y) gaps.push([a, a + g]); }
    slots.forEach((c, k) => {
      const u0 = Math.max(0, c.a), u1 = Math.min(L, c.a + c.w); if (c.door !== undefined || !c.q) { U.push({ u0, u1, kind: 'home', room: hall, trade: c.door || (u1 - u0 > 2.6 && b.kind > 3 ? 'lobby' : ''), seed: R(130 + k), shop: c.q?.name ? real(c.q.name, 'door', 0, c.q.read, { x: X0 + c.q.x, z: Z0 + c.q.z, wide: c.q.wide }) : undefined }); return; }
      const vacant = c.q.trade === 'vacant' || !!c.q.name && famousAt(c.q.name, X0 + c.q.x, Z0 + c.q.z)?.trade === 'vacant', trade = vacant ? c.q.trade !== 'vacant' ? c.q.trade : MIX[hood][Math.floor(R(140 + k) * MIX[hood].length)] : c.q.trade, q = c.q.name ? real(c.q.name, trade, c.q.food, c.q.read, { x: X0 + c.q.x, z: Z0 + c.q.z, wide: c.q.wide }) : { ...names.pick(trade, c.q.read, hood !== 'plain', vacant), wide: c.q.wide }, st = vacant ? { closed: c.q.read?.shutter ? 1 : empty(hood, R(150 + k)), night: 0 } : shutting(span, c.q, trade, id * 31 + k); U.push({ u0, u1, kind: 'shop', shop: q, room: roomOf(q, R(300 + k), U[U.length - 1]?.room), trade, seed: R(300 + k), ...st });
    });
    gaps.forEach(([a, e], k) => rest(span, a, e, k * 9)); U.sort((p, q) => p.u0 - q.u0);
  });
  S.forEach((s, at) => {
    const span = own[at]; if (!span || s.items.length) return; const { L, units: U, id } = span, R = (k: number) => rnd(id, k), of = (o: Side | undefined, last: boolean) => { const v = o && own[S.indexOf(o)]?.units, q = v?.length ? v[last ? v.length - 1 : 0] : null; return q?.kind === 'shop' ? { q, like: likeness(own[S.indexOf(o!)]!, q) } : null; }, l = of(S.find(o => o !== s && o.a === s.e && o.items.length), true), r = of(S.find(o => o !== s && o.e === s.a && o.items.length), false);
    let a = 0, e = L; const w = Math.min(L, 3.4 + R(2) * 2.2), wing = (c: NonNullable<typeof l>, u0: number, u1: number) => U.push({ ...c.q, u0, u1, kind: 'wing', seed: R(5), like: c.like }); if (l) { a = L - w < 2 && !r ? L : L < 7 && r ? L / 2 : w; wing(l, 0, a); } if (r && e - a > .5) { e = l ? Math.max(a, L - w) : L - w < 2 ? 0 : L - w; if (e - a < 1.6) e = a; wing(r, e, L); }
    if (grand && s === front && !inn && e - a > 3) { const h = Math.min(e - a, L > 30 ? 7 : 4), m = a + (e - a - h) * (.35 + R(120) * .3), x = m - a < 1.5 ? a : m, y = e - m - h < 1.5 ? e : m + h; if (x > a) rest(span, a, x, 0); U.push({ u0: x, u1: y, kind: 'home', room: hall, trade: flats ? 'condo' : 'lobby', seed: R(8) }); a = y; }
    if (e - a > .1) rest(span, a, e, 9); U.sort((p, q) => p.u0 - q.u0);
  });
}
