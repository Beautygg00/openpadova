import { clamp, Knob, rnd, Strip, type Mix } from './mix'; import type { Now } from './now';
const C = 343;
type Make = { engine: string; loud: number; tyre: number; idle: number; heavy: boolean; low?: number; weight?: number };
const MAKE: Record<string, Make> = {
  bus: { engine: 'diesel', loud: 1, tyre: 1.5, idle: .7, heavy: true, weight: 2.4 }, single: { engine: 'diesel', loud: .85, tyre: 1.35, idle: .65, heavy: true, low: 1.12, weight: 2.4 }, lorry: { engine: 'diesel', loud: .85, tyre: 1.3, idle: .7, heavy: true, low: .8, weight: 2.4 },
  taxi: { engine: 'cab', loud: .5, tyre: .9, idle: .75, heavy: false, weight: 1.4 }, van: { engine: 'cab', loud: .5, tyre: 1.15, idle: .6, heavy: false, low: .85 }, smallvan: { engine: 'cab', loud: .4, tyre: 1.05, idle: .6, heavy: false },
  scooter: { engine: 'whine', loud: .05, tyre: .25, idle: 0, heavy: false, weight: .3 }, hatch: { engine: 'four', loud: .42, tyre: 1, idle: .45, heavy: false }, police: { engine: 'six', loud: .5, tyre: 1.1, idle: .5, heavy: false }, ambulance: { engine: 'cab', loud: .6, tyre: 1.2, idle: .7, heavy: false, low: .8, weight: 1.4 }, car: { engine: 'four', loud: .42, tyre: 1, idle: .45, heavy: false }, estate: { engine: 'six', loud: .48, tyre: 1.1, idle: .45, heavy: false }, hybrid: { engine: 'four', loud: .24, tyre: 1, idle: .15, heavy: false }, electric: { engine: 'whine', loud: .07, tyre: 1.05, idle: 0, heavy: false }, bicycle: { engine: 'pawl', loud: .12, tyre: .2, idle: 0, heavy: false, weight: .25 },
};
export const makeOf = (c: any): Make => MAKE[String(c.kind ?? 'car')] ?? MAKE.car;
export class Vehicle {
  s: Strip; car: any = null; free = 0; private eg: GainNode; private tg: GainNode; private bp: BiquadFilterNode; private engine: Knob; private tyre: Knob; private hiss: Knob; private rate: Knob | null = null; private src: AudioBufferSourceNode[] = []; private m = MAKE.car; private px = 0; private pz = 0; private vx = 0; private vz = 0; private rpm = 1; private fresh = true; private slow = 0; private cried = 0; private doors = 0; private moved = false;
  private side: Strip | null = null;
  constructor(private mix: Mix, private need: (n: string) => boolean,   private sides: Strip[] = []) { this.s = mix.strip(); this.eg = mix.gain(0, this.s.in); this.tg = mix.gain(0, this.s.in); this.bp = mix.filter('bandpass', 900, .42); this.bp.connect(this.tg); this.engine = new Knob(this.eg.gain, .06); this.tyre = new Knob(this.tg.gain, .05); this.hiss = new Knob(this.bp.frequency, .08); }
  take(c: any, t: number) { this.car = c; this.m = makeOf(c); this.px = c.x; this.pz = c.z; this.vx = this.vz = 0; this.rpm = 1; this.fresh = true; this.moved = (c.speed ?? 0) > 1; this.rate = null; this.need(this.m.engine); this.need('puff'); const hiss = this.mix.loop('pink', this.bp, t); if (hiss) this.src.push(hiss); }
  drop(t: number) { this.car = null; if (this.side) { this.side.hush(t); this.sides.push(this.side); this.side = null; this.bp.disconnect(); this.bp.connect(this.tg); } this.free = t + .45; this.s.hush(t); for (const s of this.src) s.stop(t + .4); this.src.length = 0; this.rate = null; }
  frame(n: Now, t: number) {
    const c = this.car; if (!c) return; const m = this.m, e = n.ear, dt = Math.max(n.dt, .004), k = Math.min(1, dt * 7);
    if (!this.rate && this.need(m.engine)) { const s = this.mix.loop(m.engine, this.eg, t); if (s) { this.src.push(s); this.rate = new Knob(s.playbackRate, .05, .003); } }
    let vx = (c.x - this.px) / dt, vz = (c.z - this.pz) / dt; if (vx * vx + vz * vz > 2500) { vx = this.vx; vz = this.vz; } this.px = c.x; this.pz = c.z; const was = Math.hypot(this.vx, this.vz); if (this.fresh) this.fresh = false; else { this.vx += (vx - this.vx) * k; this.vz += (vz - this.vz) * k; }
    const v = Math.hypot(this.vx, this.vz), acc = (v - was) / dt; this.slow += (acc - this.slow) * Math.min(1, dt * 3); const back = m.heavy ? 4.4 : 0, sy = v > .3 ? this.vx / v : Math.sin(c.yaw ?? 0), cy = v > .3 ? this.vz / v : Math.cos(c.yaw ?? 0), loud = clamp(1.45 - this.s.dist / 85) * .8;
    const d = this.s.put(e, c.x - sy * back, (c.y ?? e.y - 1.7) + (m.heavy ? 1 : .5), c.z - cy * back, loud, m.heavy ? 5 : 3.2, 9000, .3, t);
    if (m.heavy && !this.side && d < 32 && this.sides.length) { this.side = this.sides.pop()!; this.bp.connect(this.side.in); } if (this.side) { const u = clamp((e.x - c.x) * sy + (e.z - c.z) * cy, -4, 5); this.side.put(e, c.x + sy * u, (c.y ?? e.y - 1.7) + .4, c.z + cy * u, loud * m.tyre * Math.min(2.2, Math.pow(v / 11, 1.7)) * .62 * (1 + n.wet * .7), 3.6, 9000, .3, t); if (d > 42) { this.side.hush(t); this.bp.disconnect(this.side.in); this.sides.push(this.side); this.side = null; } }
    const vr = ((this.vx - e.vx) * (c.x - e.x) + (this.vz - e.vz) * (c.z - e.z)) / d, dop = C / Math.max(200, C + vr * 1.15), roll = Math.min(2.2, Math.pow(v / 11, 1.7)) * .62;
    this.hiss.to((620 + v * 34 + n.wet * 1700) * dop, t); this.tyre.to(m.tyre * roll * (1 + n.wet * .7) * (this.side ? .25 : 1), t);
    const gear = v < 4 ? v / 4 : v < 8.5 ? .35 + (v - 4) / 7 : v < 14 ? .3 + (v - 8.5) / 8.5 : .4 + (v - 14) / 26;
    const want = m.engine === 'pawl' ? Math.max(.1, v * .32) : m.engine === 'whine' ? .35 + v * .11 : m.heavy ? .65 + gear * .9 : .78 + gear * 1.3; this.rpm += (want - this.rpm) * Math.min(1, dt * 4); this.rate?.to(this.rpm * (m.low ?? 1) * dop, t);
    this.engine.to(m.loud * (m.engine === 'pawl' ? clamp(v / 2) : m.idle * .45 + (1 - m.idle * .45) * clamp(.3 + acc * .06 + gear * .3 + v * .02)), t);
    if (m.heavy) { if (this.slow < -.7 && v < 5.5 && v > 1.2 && d < 70 && t > this.cried) { this.cried = t + 12; const k = 'brake' + (rnd() * 3 | 0); if (this.need(k)) this.mix.once(k, this.s.in, .55, .92 + rnd() * .16, t); }
      if (v < .3 && this.moved && d < 70) { this.moved = false; if (this.need('puff')) this.mix.once('puff', this.s.in, .8, .8 + rnd() * .12, t); if (m !== MAKE.lorry && this.need('dooropen')) { this.mix.once('dooropen', this.s.in, .6, .95 + rnd() * .1, t + 1.1); this.doors = 1; } } else if (v > 2.5) this.moved = true; if (this.doors && v > .4) { this.doors = 0; if (this.need('doorshut')) this.mix.once('doorshut', this.s.in, .6, 1, t); } }
  }
}
