import type { Ctx, Feature } from '../../core/types'; import { feature as cars } from '../cars/index'; import { BUS, KINDS, SINGLE } from '../cars/kinds'; import { Buses } from './bus/fleet'; import { Emergency } from './emergency/fleet'; import { Duty } from './emergency/duty';
export const buses = new Buses(); let joined = false;
function join() {
  const fleet = (cars as any).fleet; if (joined || !fleet || !buses.ready) return; joined = true;
  [BUS, SINGLE].forEach((k, i) => { const s = buses.sizes[i]; if (k >= 0) Object.assign(KINDS[k], { len: s.len, wide: s.wide, high: s.high, front: s.front, rear: s.rear, track: s.track, r: s.r, doors: [4.23], floor: .38 }); });
  const { begin, add, end } = fleet; fleet.begin = (cam: any) => { begin.call(fleet, cam); buses.begin(cam); }; fleet.end = () => { end.call(fleet); buses.end(); };
  fleet.add = (kind: number, x: number, y: number, z: number, d: ArrayLike<number>, q: number, look: number, steer = 0, spin = 0, lamps = 0, here = 1, sure = false, doors = 0) => { const body = kind === BUS ? 0 : kind === SINGLE ? 1 : -1; if (body < 0) add.call(fleet, kind, x, y, z, d, q, look, steer, spin, lamps, here, sure, doors); else buses.add(body, x, y, z, d, q, look - Math.floor(look), steer, spin, lamps, here, doors); };
}
export const feature: Feature & { buses: Buses; emergency: Emergency; duty: Duty | null } = { name: 'vehicles', buses, emergency: new Emergency(), duty: null, init(ctx: Ctx) { ctx.wait(buses.load(ctx).then(join)); ctx.wait(feature.emergency.load(ctx).then(() => serve(ctx))); ctx.on('ready', () => { join(); serve(ctx); }); }, frame(_dt, ctx) { if (!joined) join(); if (!feature.duty) serve(ctx); } };
function serve(ctx: Ctx) {
  const fleet = (cars as any).fleet, sos = feature.emergency; if (feature.duty || !fleet || !sos.ready) return; const P = KINDS.findIndex(k => k.id === 'police'), A = KINDS.findIndex(k => k.id === 'ambulance'), duty = feature.duty = new Duty(ctx, sos, cars, P, A);
  ([[P, 0], [A, 2]] as const).forEach(([k, i]) => { const b = sos.bodies[i]; if (k >= 0 && b) Object.assign(KINDS[k], { len: b.len, wide: b.wide, high: b.high, front: b.zf, rear: b.zr, track: b.track, r: b.r }); });
  const { begin, add, end } = fleet; fleet.begin = (cam: any) => { begin.call(fleet, cam); sos.begin(cam); }; fleet.end = () => { end.call(fleet); sos.end(); }; cars.guests.add((dark, lit) => duty.frame(dark, lit));
  fleet.add = (kind: number, x: number, y: number, z: number, d: ArrayLike<number>, q: number, look: number, steer = 0, spin = 0, lamps = 0, here = 1, sure = false, doors = 0) => { if (kind !== P && kind !== A) { add.call(fleet, kind, x, y, z, d, q, look, steer, spin, lamps, here, sure, doors); return; } const own = look - Math.floor(look), c = duty.call?.car; sos.add(duty.body(kind, own, sure), x, y, z, d, q, own, steer, spin, lamps, here, !!c && c.x === x && c.z === z); };
}
