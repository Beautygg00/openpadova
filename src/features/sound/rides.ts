import { desk } from './desk'; import { Now } from './now'; import { Walls } from './paths'; import { nearest, surround, umbrella } from './space'; import { clamp, seedDice, type Lib } from './mix'; import { rand } from './raw'; import { fill, wav } from './scenes'; import type { Feel } from './now';

interface RideOf { name: string; from: [number, number]; to: [number, number]; hour: number; night: number;   people: number; cars: number; road: number; feel: Feel; rain?: number; wet?: number; green?: number; speed?: number }
export const RIDES: RideOf[] = [
  { name: 'buchanan', from: [-1398, -352], to: [-1376, -456], hour: 14.5, night: 0, people: 95, cars: 0, road: .3, feel: 'slabs' },
  { name: 'umbrella', from: [-1562, -323], to: [-1672, -339], hour: 16.5, night: .3, people: 45, cars: 16, road: .75, feel: 'tarmac', wet: .3 },
  { name: 'george-square', from: [-1182, -598], to: [-1100, -582], hour: 16.2, night: .2, people: 60, cars: 7, road: .5, feel: 'tarmac' },
  { name: 'queen-street-station', from: [-1290, -712], to: [-1206, -697], hour: 8.3, night: .2, people: 50, cars: 7, road: .5, feel: 'tarmac' },
  { name: 'sauchiehall-night', from: [-2200, -1158], to: [-2286, -1176], hour: 23.2, night: 1, people: 60, cars: 8, road: .4, feel: 'tarmac', wet: .6 },
  { name: 'mitchell-lane', from: [-1455, -485], to: [-1376, -470], hour: 13, night: 0, people: 4, cars: 0, road: .2, feel: 'setts', wet: .5, speed: 4 },
  { name: 'merchant-city', from: [-854, -215], to: [-828, -312], hour: 20, night: 1, people: 34, cars: 3, road: .25, feel: 'setts' },
  { name: 'trongate', from: [-818, -167], to: [-738, -147], hour: 16.9995, night: .6, people: 32, cars: 14, road: .75, feel: 'tarmac' },
  { name: 'barras', from: [-246, 92], to: [-322, 69], hour: 12, night: 0, people: 85, cars: 1, road: .3, feel: 'tarmac' },
  { name: 'cathedral', from: [-263, -775], to: [-271, -858], hour: 10.5, night: 0, people: 8, cars: 6, road: .55, feel: 'tarmac', green: .5 },
  { name: 'clyde', from: [-1804, -112], to: [-1716, -104], hour: 9.5, night: 0, people: 6, cars: 7, road: .6, feel: 'slabs', green: .1 },
  { name: 'm8-charing-cross', from: [-2401, -850], to: [-2391, -765], hour: 17.6, night: .8, people: 5, cars: 18, road: 1, feel: 'tarmac' },
];
const MAIN = /^(Argyle|Hope|Renfield|Union|West Nile|St Vincent|Cathedral|High|Castle|George|Bath|Clyde|North|Newton|Stockwell|Saltmarket|West George|Bothwell|Glassford|Montrose) Street$|^(Trongate|Gallowgate|Broomielaw|Cowcaddens Road|London Road|Oswald Street|Jamaica Street)$/;
const S = 15, RATE = 32000, lib: Lib = {};
 
export interface City { walls: Uint8Array; wide: number; west: number; north: number; streets: [string, [number, number][]][]; portraits: any; places: any; calls: any }
export interface How {   bare?: boolean; seed?: number;   empty?: boolean; seconds?: number;   back?: boolean; still?: boolean;   part?: 'city' | 'rider' }

const insideOf = (C: City) => (x: number, z: number) => { if (umbrella(x, z) > 0) return false; const i = Math.floor(x - C.west), j = Math.floor(z - C.north); return i >= 0 && j >= 0 && i < C.wide && !!C.walls[j * C.wide + i]; };
export async function ride(name: string, C: City, base: string, how: How = {}) {
  if (!lib.pink) await fill(lib, base);
  const o = RIDES.find(r => r.name === name)!, g = rand((how.seed ?? 1) * 977 + RIDES.indexOf(o)), restore = seedDice(g), T = how.seconds ?? S, ac = new OfflineAudioContext(2, T * RATE, RATE), missing = new Set<string>(), need = (n: string) => !!lib[n] || (missing.add(n), false), d = desk(ac, lib, need, 28), n = new Now(), e = n.ear;
  const [A, B] = how.back ? [o.to, o.from] : [o.from, o.to], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, v = how.still ? 0 : o.speed ?? 5.4, inside = insideOf(C);
  const walls = new Walls(how.bare ? () => false : inside); e.x = A[0]; e.z = A[1]; for (let k = 0; k < 40; k++) walls.frame(e.x, e.z, 200); e.walls = walls; surround(n, walls, 1);
  Object.assign(n, { on: true, hour: o.hour, night: o.night, rain: o.rain ?? 0, wet: o.wet ?? 0, green: o.green ?? 0, road: o.road, feel: o.feel, speed: v, gas: v ? .55 : 0, cadence: v ? 66 : 0, rough: o.feel === 'setts' ? .7 : 0 }); e.y = 1.7; e.fx = ux; e.fz = uz; d.city.calls = C.calls; d.city.street.data = C.portraits; d.city.pubs = C.places.pubs; d.city.stations = C.places.stations; d.city.towers = C.places.towers; d.mix.volume(.8, 0, .01); if (how.part) d.mix.share(how.part === 'city' ? 1 : 0, how.part === 'city' ? 0 : 1, 0);
   
  const people = how.empty ? [] : Array.from({ length: o.people }, (_, k) => { const s = -45 + g() * (L + 90), side = g() < .5 ? -1 : 1, off = side * (1.3 + g() * Math.max(1.5, (side < 0 ? n.left : n.right) - 2.2)), stands = g() < .28, w = (g() < .5 ? -1 : 1) * (1.05 + g() * .5); return { id: k * 13 + (how.seed ?? 1) * 101, x: A[0] + ux * s - uz * off, z: A[1] + uz * s + ux * off, y: 0, vx: stands ? 0 : ux * w, vz: stands ? 0 : uz * w, talking: stands && g() < .7, woman: g() < .5, child: g() < .06, on: true }; });
   
  const KIND = ['bus', 'car', 'taxi', 'hybrid', 'van', 'single', 'electric', 'car', 'estate', 'taxi'], cars = how.empty ? [] : Array.from({ length: Math.round(o.cars * 1.6) }, (_, k) => { const dir = k % 2 ? -1 : 1, w = dir * (6 + g() * 4), off = dir > 0 ? 2.6 : 5.6, s = dir > 0 ? -20 - g() * 190 : 30 + g() * 230; return { id: k * 7, kind: KIND[(k * 3 + (g() * 3 | 0)) % KIND.length], x: A[0] + ux * s - uz * off, z: A[1] + uz * s + ux * off, y: 0, vx: ux * w, vz: uz * w, yaw: Math.atan2(ux * w, uz * w), speed: Math.abs(w) }; });
  n.people = people; n.cars = cars; const pts: number[][] = []; for (const [nm, p] of C.streets) if (MAIN.test(nm)) for (let k = 1; k < p.length; k++) { const l = Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); for (let s = 12; s < l; s += 30) pts.push([p[k - 1][0] + (p[k][0] - p[k - 1][0]) * s / l, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * s / l, .7]); }
  const said: string[] = [], once = d.mix.once.bind(d.mix); let clock = 0; d.mix.once = (...a) => { const s = once(...a); if (s && a[1] !== d.mix.own) said.push(`${clock.toFixed(1)} ${a[0]}`); return s; };
  const dt = .04, run = (t: number) => {
    clock = t; n.t = t; n.dt = dt; n.hour = o.hour + t / 3600; const s = Math.min(L, v * t); n.x = e.x = A[0] + ux * s; n.z = e.z = A[1] + uz * s; const look = Math.sin(t * .8) * .12; e.fx = ux * Math.cos(look) - uz * Math.sin(look); e.fz = uz * Math.cos(look) + ux * Math.sin(look); n.vx = e.vx = ux * v; n.vz = e.vz = uz * v; n.coasting = t % 9 > 7.4 && v > 0; n.gas = n.coasting || !v ? 0 : .55; n.cadence = n.coasting || !v ? 0 : 66;
    for (const p of people) { p.x += p.vx * dt; p.z += p.vz * dt; } for (const c of cars) { c.x += c.vx * dt; c.z += c.vz * dt; }
    walls.frame(e.x, e.z); surround(n, walls, dt * 2.5); if (how.bare) n.close = 0; n.under = how.bare ? 0 : umbrella(e.x, e.z); nearest(n.river, C.places.water, e.x, e.z); nearest(n.weir, C.places.weirs, e.x, e.z); n.roads = pts.filter(p => { const q = Math.hypot(p[0] - e.x, p[1] - e.z); return q > 40 && q < 135; }); d.frame(n, t);
  };
  run(0); for (let t = dt; t < T - dt; t += dt) void ac.suspend(t).then(() => { run(t); void ac.resume(); });
  const t0 = performance.now(), out = await ac.startRendering(); restore();
  return { wav: wav(out), said, things: [...d.city.log], people: d.city.mouths.busy(), space: { left: +n.left.toFixed(1), right: +n.right.toFixed(1), width: +n.width.toFixed(1), close: +n.close.toFixed(2), open: +n.open.toFixed(2), under: +n.under.toFixed(2), mway: Math.round(n.mway.d), roads: n.roads.length }, missing: [...missing], ms: Math.round(performance.now() - t0) };
}
 
export interface Trace { things: any[]; events: [number, string, any][]; frames: { t: number; ear: any; n: any; roads: number[][] | 0; people: any[]; cars: any[] }[] }
 
export async function replay(T: Trace, C: City, base: string, how: How & { mute?: string[] } = {}) {
  if (!lib.pink) await fill(lib, base);
  const F = T.frames, end = Math.min(15, F[F.length - 1].t), restore = seedDice(rand((how.seed ?? 1) * 977)), ac = new OfflineAudioContext(2, Math.floor(end * RATE), RATE), missing = new Set<string>(), need = (n: string) => !!lib[n] || (missing.add(n), false), d = desk(ac, lib, need, 28), n = new Now(), e = n.ear, inside = insideOf(C);
  d.city.calls = C.calls; d.city.street.data = C.portraits; d.city.pubs = C.places.pubs; d.city.stations = C.places.stations; d.city.towers = C.places.towers; d.city.signals = C.places.signals ?? []; d.mix.volume(.8, 0, .01); if (how.part) d.mix.share(how.part === 'city' ? 1 : 0, how.part === 'city' ? 0 : 1, 0); for (const m of how.mute ?? []) d.city.mute.add(m);
  const walls = new Walls(how.bare ? () => false : inside); Object.assign(e, F[0].ear); e.walls = walls; for (let k = 0; k < 40; k++) walls.frame(e.x, e.z, 200); surround(n, walls, 1); for (const v of T.things) d.events.voice({ ...v, on: true, act: v.play, tune: v.turn }, n, 0);
  const said: string[] = [], once = d.mix.once.bind(d.mix); let clock = 0, ev = 0; const lids: number[][] = []; d.mix.once = (...a) => { const s = once(...a); if (s && a[1] !== d.mix.own) said.push(`${clock.toFixed(1)} ${a[0]}`); return s; };
  const known = [new Map<any, any>(), new Map<any, any>()], same = (m: Map<any, any>, l: any[]) => l.map(o => { let q = m.get(o.id); if (!q) m.set(o.id, q = { on: true, y: 0 }); for (const k of ['talking', 'child']) q[k] = false; return Object.assign(q, o); });
  const run = (k: number) => {
    const f = F[k], t = f.t; clock = t; const { left, right, ...rest } = f.n; Object.assign(n, rest); Object.assign(e, f.ear); n.t = t; n.dt = k ? t - F[k - 1].t : .04; if (f.roads) n.roads = f.roads; n.people = same(known[0], f.people); n.cars = same(known[1], f.cars); if (how.bare) n.under = 0;
    walls.frame(e.x, e.z); surround(n, walls, n.dt * 2.5); if (how.bare) n.close = 0; nearest(n.river, C.places.water, e.x, e.z); nearest(n.weir, C.places.weirs, e.x, e.z);
    while (ev < T.events.length && T.events[ev][0] <= t) { const [, name, o] = T.events[ev++]; d.events[name]?.(o, n, t); } d.frame(n, t); if (k % 12 === 0) lids.push(d.mix.state());
  };
  run(0); let q = 0; for (let k = 1; k < F.length && F[k].t < end - .04; k++) { const b = Math.ceil(F[k].t * RATE / 128); if (b <= q) continue; q = b; void ac.suspend(b * 128 / RATE).then(() => { run(k); void ac.resume(); }); }
  const t0 = performance.now(), out = await ac.startRendering(); restore();
  return { wav: wav(out), said, things: [...d.city.log], people: d.city.mouths.busy(), space: { left: +n.left.toFixed(1), right: +n.right.toFixed(1), width: +n.width.toFixed(1), close: +n.close.toFixed(2), open: +n.open.toFixed(2), under: +n.under.toFixed(2), mway: Math.round(n.mway.d), roads: n.roads.length, near: n.people?.length, cars: n.cars?.length, life: +d.city.near.life.toFixed(2) }, lids, missing: [...missing], ms: Math.round(performance.now() - t0) };
}
