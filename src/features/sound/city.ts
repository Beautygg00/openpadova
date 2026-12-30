import { clamp, ramp, rnd, Strip, type Mix } from './mix'; import { Bed } from './beds'; import { makeOf, Vehicle } from './traffic'; import { blow, FIRM, hornOf, LONG, pitchOf, polite } from './horns'; import type { Now, Water } from './now'; import { ACTS } from './make-busk'; import { Mouths } from './mouths'; import { Places } from './portraits'; import { Pack } from './cuts'; import { Near } from './near';

 
export const LOTS = { high: [8, 10, 15, 4, 6, 3], low: [5, 5, 8, 3, 0, 0] };
 
export interface Thing { x: number; z: number; up: number; ref: number; range: number; loud: number; dull: number; echo: number; play: string; kind: string;   chain?: string; lap?: number;   door?: boolean;   until: number; turn: number; who?: { x: number; z: number } | null;   kept?: boolean }
const KINDS: Record<string, Partial<Thing>> = {
  pub: { play: 'pub', door: true, up: 1.4, ref: 2.6, range: 34, loud: .55, dull: 850, echo: .25 }, crowd: { play: 'murmur', up: 1.5, ref: 4, range: 48, loud: .42, dull: 3800, echo: .25 }, talk: { play: 'murmur', up: 1.5, ref: 2, range: 25, loud: .3, dull: 4200, echo: .15 },
  busker: { play: 'guitar', up: 1.2, ref: 5, range: 150, loud: .4, dull: 8000, echo: .45 }, pipes: { play: 'pipes', up: 1.5, ref: 26, range: 420, loud: .24, dull: 3200, echo: .8 },
  shop: { play: 'shop0', door: true, up: 1.6, ref: 2.2, range: 24, loud: .3, dull: 1300, echo: .2 }, club: { play: 'club', up: 0, ref: 7, range: 85, loud: .5, dull: 210, echo: .3 }, inside: { play: 'band', door: true, up: 2, ref: 4, range: 48, loud: .4, dull: 700, echo: .3 }, stones: { play: 'organ', up: 6, ref: 16, range: 90, loud: .26, dull: 520, echo: .8 },
  terrace: { chain: 'throng', lap: 1, up: 1.2, ref: 3, range: 45, loud: .5, dull: 6500, echo: .25 }, throng: { chain: 'throng', lap: 1, up: 1.6, ref: 6, range: 62, loud: .4, dull: 8000, echo: .3 }, market: { chain: 'throng', lap: 1.4, up: 1.6, ref: 7, range: 110, loud: .6, dull: 6000, echo: .3 },
  organ: { play: 'fairground', up: 2, ref: 8, range: 150, loud: .36, dull: 5200, echo: .4 }, genny: { play: 'genny', up: .6, ref: 4, range: 70, loud: .26, dull: 2600, echo: .2 }, fan: { play: 'fan0', up: 2.4, ref: 2.2, range: 30, loud: .13, dull: 3800, echo: .4 }, vent: { play: 'vent', up: .5, ref: 4, range: 34, loud: .5, dull: 1600, echo: .3 },
  suitcase: { play: 'suitcase', up: .1, ref: 3, range: 26, loud: .55, dull: 9000, echo: .4 }, radio: { play: 'radio', up: 1.1, ref: 4.5, range: 50, loud: .4, dull: 5000, echo: .4 }, queue: { play: 'doorbass', up: 0, ref: 9, range: 110, loud: .75, dull: 240, echo: .4, door: true },
  hall: { play: 'hall', up: 3, ref: 9, range: 95, loud: .42, dull: 4200, echo: .5 },
  train: { play: 'train', up: 1, ref: 22, range: 420, loud: .55, dull: 6500, echo: .6 }, girder: { play: 'girder', up: 0, ref: 14, range: 300, loud: .65, dull: 5000, echo: .7 }, pips: { play: 'pips', up: 2.4, ref: 3, range: 60, loud: .22, dull: 9000, echo: .3 },
};
 
const KNOCK: Record<string, string> = { wall: 'wall', landmark: 'wall', tree: 'tree', bench: 'tree', car: 'car', bus: 'car', lorry: 'car', van: 'car', taxi: 'car', person: 'soft', dog: 'soft', tent: 'soft', signal: 'pole', stop: 'pole', lamp: 'pole', namesign: 'pole', rail: 'pole', pole: 'pole', bus_stop: 'pole', bike_rack: 'pole' };
 
export type Tower = [number, number, number, number?];
export class Single { s: Strip; until = 0; x = 0; y = 0; z = 0; vx = 0; vz = 0; level = 0; ref = 1; dull = 9000; echo = 0; src: AudioBufferSourceNode[] = []; constructor(m: Mix) { this.s = m.strip(); } }
class Voice {
  s: Strip; it: Thing | null = null; free = 0; private src: AudioBufferSourceNode | null = null; private until = 0; private next = 0; private pack: Pack | null = null; private door = 0; constructor(private m: Mix, private life: () => number, private tunes: () => number) { this.s = m.strip(); }
  take(i: Thing, n: Now) { this.it = i; this.s.lay(!!i.chain || i.kind === 'hall'); this.src = null; this.until = 0; this.next = 0; this.pack = i.chain ? Pack.of(i.chain) : null; this.door = n.t + 3 + rnd() * 14; }
  drop(t: number) { this.it = null; this.free = t + .5; this.s.hush(t); this.src?.stop(t + .4); this.src = null; }
   
  private tune(i: Thing, need: (n: string) => boolean) { const own = `${i.play} ${i.turn % 4}`; if (this.src && this.m.ac.currentTime < this.until || need(own)) return own; for (let k = 1; k < 4; k++) { const o = `${i.play} ${(i.turn + k) % 4}`; if (this.m.lib[o]) return o; } return own; }
  frame(n: Now, t: number, need: (n: string) => boolean) {
    const i = this.it; if (!i) return; if (i.who) { i.x = i.who.x; i.z = i.who.z; }
    const piece = i.kind === 'busker' || i.kind === 'pipes' || i.kind === 'organ' || i.kind === 'inside', name = piece ? this.tune(i, need) : i.play;
    if (this.pack) { if (t >= this.next) { const k = this.pack.next(); if (need(k)) { const v = .94 + rnd() * .12; this.src = this.m.once(k, this.s.in, 1, v, t); this.next = t + this.m.lib[k]!.duration / v - (i.lap ?? 0) - rnd() * .3; } } }
    else if ((!this.src || piece && t >= this.until) && need(name)) { if (piece) { const s = this.m.ac.createBufferSource(), b = this.m.lib[name]!, from = this.src ? 0 : rnd() * b.duration * .5; s.buffer = b; s.connect(this.s.in); s.start(t + .05, from); this.src = s; this.until = t + b.duration - from + 1 + rnd() * 2.5; i.turn++; } else this.src = this.m.loop(name, this.s.in, t); }
    let dull = i.dull, loud = i.loud;
    if (i.door) { if (t > this.door + 2.6) this.door = t + 12 + rnd() * 24; const open = ramp(0, .25, t - this.door) * (1 - ramp(1.9, 2.6, t - this.door)); dull += open * 4200; loud *= 1 + open * .8; }       
    this.s.put(n.ear, i.x, n.ear.y - 1.7 + i.up, i.z, loud * (i.kind === 'throng' ? this.life() : piece || i.kind === 'suitcase' || i.kind === 'radio' ? this.tunes() : 1) * clamp((i.range - this.s.dist) / (i.range * .35)), i.ref, dull, i.echo, t);
  }
}
export class City {
  beds: Record<string, Bed> = {}; private cars: Vehicle[] = []; private voices: Voice[] = []; private singles: Single[] = []; private things = new Map<string, Thing>(); private tick = 0; private top: { score: number; c: any }[] = []; private due = new Map<string, number>(); private hour = -1; private honkAt = 0; private stopped = 0; private pipsAt = 0;
  towers: Tower[] = []; pubs: [number, number][] = []; stations: [number, number][] = []; signals: [number, number][] = [];
    calls: Record<string, number[][]> = {};
  mouths: Mouths; street = new Places(this); near = new Near(this);   mute = new Set<string>();   stationNear = false;   tunes = 1;   busker = { d: 1e4, x: 0, z: 0 }; private sides: Strip[] = [];
    log = new Set<string>();
  constructor(private m: Mix, private need: (n: string) => boolean, lots: number[] = LOTS.high) {
    const [nc, nv, ns, nm, nf, nl] = lots; this.mouths = new Mouths(m, need, nm, nf); for (let k = 0; k < ns; k++) this.singles.push(new Single(m)); for (let k = 0; k < nl; k++) this.sides.push(m.strip()); for (let k = 0; k < nc; k++) this.cars.push(new Vehicle(m, need, this.sides)); for (let k = 0; k < nv; k++) this.voices.push(new Voice(m, () => .15 + .85 * this.near.life, () => this.tunes));
    const bed = (n: string, trim: number, echo = 0, slow = .6) => { this.beds[n] = new Bed(m, n, b => void need(b), trim, slow, echo); };
    bed('far', .3); bed('near', .4); bed('drizzle', .7); bed('downpour', .62, .1); bed('hood', .55); bed('awning', .7); bed('gutter', .5); bed('river', .8); bed('weir', 1.3); bed('branches', .7, 0, 1.2);
    bed('town', .1); bed('green', .16); bed('quay', .15); bed('nightair', .1); bed('mway', .42, 0, 1.5); bed('roofrain', .7);
  }
  frame(n: Now, t: number) {
    if (this.tick++ % 6 === 0) this.slow(n, t);
    if (!this.mute.has('cars')) for (const c of this.cars) c.frame(n, t); if (!this.mute.has('things')) for (const v of this.voices) v.frame(n, t, this.need); if (!this.mute.has('mouths')) this.mouths.frame(n, t); this.m.tend(t);
    for (const s of this.singles) if (t < s.until) { s.x += s.vx * n.dt; s.z += s.vz * n.dt; s.s.put(n.ear, s.x, s.y, s.z, s.level, s.ref, s.dull, s.echo, t); }
  }
   
  private slow(n: Now, t: number) {
    this.near.frame(n, t, this.street.data); this.mouths.life = this.near.life; const e = n.ear, b = this.beds, L = this.mute.has('beds') ? 0 : .16 + .84 * this.near.life, quiet = (1 - n.night * .6) * L, shelter = 1 - n.under, walls = 1 - .45 * n.close;
    b.far.set((.32 + .2 * (1 - n.open)) * quiet * walls, t); b.near.set(n.road * quiet * (.3 + .3 * n.wet) * (1 - .35 * n.close), t);       
    const air = Places.air(n); for (const k in air) b[k].set(air[k as keyof typeof air] * (1 - .35 * n.close) * L, t); const w = n.mway; b.mway.set(clamp((900 - w.d) / 500) * 70 / (70 + w.d) * (1 - .55 * n.close) * (.8 + .5 * n.wet) * (this.mute.has('beds') ? 0 : 1), t, e, w.x, w.z, clamp(w.d / 60) * .85, 9000 / (1 + w.d / 90));
     
    const r = n.rain, stops = ramp(6, 2.5, n.shop) * (1 - ramp(.3, 2, Math.abs(n.speed))), out = shelter * (1 - .7 * stops);
    b.drizzle.set(clamp(r * 4) * (1 - ramp(.45, .9, r)) * out, t); b.downpour.set(ramp(.25, 1, r) * (.3 + .7 * shelter), t); b.hood.set(r > .01 && n.on ? (.12 + r * .5 + clamp(Math.abs(n.speed) / 12) * r * .3) * out : 0, t);
    b.awning.set(clamp(r * 1.6) * ramp(8, 2.5, n.shop) * .6, t); b.roofrain.set(clamp(r * 1.4) * Math.max(n.under, ramp(8, 2.5, n.shop) * .5), t); b.gutter.set(Math.max(r, n.wet * .03) * (1 - n.open * .7), t);
    const water = (name: string, w: Water, ref: number, far: number) => b[name].set(ref / (ref + w.d) * clamp((far - w.d) / (far * .3)) * 1.6, t, e, w.x, w.z, clamp(w.d / 30) * .8, 15000 / (1 + w.d / 90));
    water('river', n.river, 16, 160); water('weir', n.weir, 40, 520);
    b.branches.set(n.green * (.45 + .55 * n.open) * (1 - .6 * n.close) * shelter, t);
     
    const lane = ramp(13, 7, n.width) * n.close, out_ = 1 - n.under; this.m.room([1.7 * lane * out_, 1.0 * n.close * (1 - lane) * out_, .55 * (1 - n.close) * (1 - n.open) * out_, (.12 + .5 * n.open) * out_, 1.0 * n.under], .08 + .28 * n.close + .7 * n.under, t); this.m.vault(n.under, t); this.m.walls(n.left, n.right, t);
    this.places(n, t); this.choose(n, t); if (!this.mute.has('street')) this.street.frame(n, t); if (!this.mute.has('chance')) this.chance(n, t); this.bells(n, t);
  }
   
  private places(n: Now, t: number) {
    const e = n.ear; if (this.tick % 60 === 1) { for (const [k, v] of this.things) if (v.kind === 'pub' && Math.hypot(v.x - e.x, v.z - e.z) > 70) this.things.delete(k); for (let k = 0; k < this.pubs.length; k++) { const [x, z] = this.pubs[k]; if (Math.abs(x - e.x) < 45 && Math.abs(z - e.z) < 45) this.thing('pub ' + k, 'pub', x, z, t); } }
     
     
    if (this.tick % 5 === 0) { const S = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (const p of n.people ?? []) { if (p.on === false) continue; const dx = p.x - e.x, dz = p.z - e.z, d = dx * dx + dz * dz; if (d < 64 || d > 3000) continue; const k = Math.floor((Math.atan2(dx, dz) + Math.PI) / 2.0945) % 3 * 3; S[k] += p.x; S[k + 1] += p.z; S[k + 2]++; } for (let k = 0; k < 3; k++) { const c = S[k * 3 + 2]; if (c > 2) this.thing('crowd ' + k, 'throng', S[k * 3] / c, S[k * 3 + 1] / c, t, 1.2).loud = .08 + .03 * Math.min(18, c); } }
     
    if (this.tick % 20 === 2) this.stations.forEach(([x, z], k) => { if (Math.hypot(x - e.x, z - e.z) < 40) this.thing('vent ' + k, 'vent', x, z, t, 5); });
     
    const sig = this.signals.find(s => Math.abs(s[0] - e.x) < 16 && Math.abs(s[1] - e.z) < 16); this.stopped = sig && Math.abs(n.speed) < .5 ? this.stopped + .1 : 0; if (sig && this.stopped > 6 && t > this.pipsAt) { this.pipsAt = t + 70; this.beeper({ x: sig[0] + 3, z: sig[1] + 3, id: 'own', for: 7 }, t); }
    for (const [k, v] of this.things) if (v.until < t) this.things.delete(k);
  }
   
  plays(x: number, z: number, r: number) { for (const [k, v] of this.things) if ((v.kind === 'busker' || v.kind === 'pipes') && k.startsWith('voice ') && Math.hypot(v.x - x, v.z - z) < r) return true; return false; }
   
  thing(id: string, kind: string, x: number, z: number, t: number, keep = 1e9) {
    let i = this.things.get(id); if (!i) { this.things.set(id, i = { x, z, up: 1, ref: 4, range: 60, loud: .5, dull: 9000, echo: .2, play: '', kind, turn: Math.abs(x * 3 + z | 0), until: 0, ...KINDS[kind] }); if (!i.chain && !['busker', 'pipes', 'organ', 'inside'].includes(kind)) this.need(i.play); }
    i.x = x; i.z = z; i.until = t + keep; return i;
  }
  private rank(score: number, c: any, size: number) { const l = this.top; if (l.length >= size && score <= l[l.length - 1].score) return; let k = l.length; while (k > 0 && l[k - 1].score < score) k--; l.splice(k, 0, { score, c }); if (l.length > size) l.pop(); }
   
  private deal<V extends { free: number; drop(t: number): void }>(l: V[], of: (v: V) => any, take: (v: V, c: any) => void, t: number) { for (const v of l) { const c = of(v); if (c && !this.top.some(q => q.c === c)) v.drop(t); } for (const { c } of this.top) { if (l.some(v => of(v) === c)) continue; const v = l.find(v => !of(v) && t > v.free); if (v) take(v, c); } this.top.length = 0; }
  private choose(n: Now, t: number) {
    const e = n.ear, B = this.busker; B.d = 1e4; for (const c of n.cars ?? []) { if (!c || c.parked || c.on === false || c.gone) continue; const d = (c.x - e.x) ** 2 + (c.z - e.z) ** 2; if (d < 13000) this.rank((this.cars.some(v => v.car === c) ? 1.5 : 1) * (makeOf(c).weight ?? 1) / (d + 12), c, this.cars.length); }
    this.deal(this.cars, v => v.car, (v, c) => v.take(c, t), t);
    for (const i of this.things.values()) { const d = Math.hypot(i.x - e.x, i.z - e.z); if ((i.kind === 'busker' || i.kind === 'pipes') && d < B.d) { B.d = d; B.x = i.x; B.z = i.z; } if (d < i.range) { this.rank(i.loud * i.ref / (d + i.ref) * (i.kind === 'busker' || i.kind === 'pipes' ? 4 : 1)  , i, this.voices.length); this.log.add(i.kind); } }
    this.deal(this.voices, v => v.it, (v, c) => v.take(c, n), t);
  }
   
  grab(x: number, y: number, z: number, level: number, ref: number, dull: number, echo: number, t: number, vx = 0, vz = 0) {
    let v = this.singles.find(s => t >= s.until) ?? null;
    if (!v) { let best = level * ref / 20; for (const s of this.singles) { const q = s.level * s.ref / Math.max(s.ref, s.s.dist) * Math.min(1, s.until - t); if (q < best) { best = q; v = s; } } if (!v) return null; for (const s of v.src) try { s.stop(t + .03); } catch {   } }
    v.s.lay(false); v.src.length = 0; Object.assign(v, { x, y, z, vx, vz, level, ref, dull, echo }); return v;
  }
   
  shot(n: Now, name: string, x: number, z: number, up: number, level: number, ref: number, dull: number, echo: number, t: number, rate = 1, from = 0, len = 0, vx = 0, vz = 0) {
    if (!this.need(name)) return null; const b = this.m.lib[name]!, v = this.grab(x, n.ear.y - 1.7 + up, z, level, ref, dull, echo, t, vx, vz); if (!v) return null;
    const s = this.m.once(name, v.s.in, 1, rate, t, from, len); if (s) v.src.push(s); v.until = t + (len || b.duration) / rate + .1; this.log.add(name); return v;
  }
  needs(n: string) { return this.need(n); }
   
  also(v: Single, name: string, t: number, rate = 1) { const s = this.m.once(name, v.s.in, 1, rate, t); if (s) { v.src.push(s); v.until = Math.max(v.until, t + this.m.lib[name]!.duration / rate + .1); this.log.add(name); } }
  private call(n: Now, kind: string, x: number, z: number, up: number, level: number, ref: number, dull: number, echo: number, t: number, vx = 0, vz = 0) { const l = this.calls[kind]; if (!l?.length || !this.need('calls')) return; const a = l[rnd() * l.length | 0]; if (this.shot(n, 'calls', x, z, up, level, ref, dull, echo, t, .93 + rnd() * .14, a[0], a[1], vx, vz)) this.log.add(kind.replace('big', '')); }
   
  private now_(key: string, t: number, every: number) { const at = this.due.get(key); if (at !== undefined && t < at) return false; this.due.set(key, t + every * (-Math.log(1 - rnd() * .95) * .8 + .3)); return at !== undefined; }
  private chance(n: Now, t: number) {
    const e = n.ear, a = rnd() * 6.283, sa = Math.sin(a), ca = Math.cos(a), day = n.night < .6, wet = n.rain > .5;
    const at = (d: number) => [e.x + sa * d, e.z + ca * d] as const;
    if (this.now_('gull', t, 160) && day) { const [x, z] = at(18 + rnd() * 50); this.gull({ x, z, up: 9 + rnd() * 16, vx: -ca * 6, vz: sa * 6 }, t, n); }
    if (this.now_('crow', t, 34 - 18 * n.green) && day && !wet) { const [x, z] = at(25 + rnd() * 45); this.shot(n, 'crow', x, z, 11, .2, 7, 6500, .35, t, .92 + rnd() * .16); }
    if (this.now_('dog', t, 30) && n.green > .4) { const [x, z] = at(45 + rnd() * 70); this.call(n, rnd() < .5 ? 'dog' : 'dogbig', x, z, .5, .4, 7, 3200, .7, t); }
    if (this.now_('coo', t, 30) && day && n.close > .3) { const [x, z] = at(5 + rnd() * 8); this.shot(n, 'coo' + (rnd() * 3 | 0), x, z, 3 + rnd() * 6, .1, 2.2, 3000, .2, t, .93 + rnd() * .14); }
     
    if (this.now_('siren', t, 260)) this.siren({ x: e.x + sa * 450, z: e.z + ca * 450, vx: ca * 14, vz: -sa * 14 }, t, n);
    if (this.now_('horn', t, 110) && n.road > .3 && day) { const [x, z] = at(80 + rnd() * 120); this.toot(n, '', rnd() * 1e4 | 0, x, z, .8, 9, 2400, 1, polite(), t); }
     
    if (this.stations.some(([x, z]) => Math.hypot(x - e.x, z - e.z) < 35) && this.now_('tube', t, 90)) this.subway({ x: e.x + sa * 6, z: e.z + ca * 6 }, t, n);
  }
   
  private bells(n: Now, t: number) { const h = Math.floor(n.hour), first = this.hour < 0; if (first ? n.hour - h < .04 : h !== this.hour) this.strike(n, t + (first ? 4 : 0), h); this.hour = h; }
  strike(n: Now, t: number, hour: number) {
    const e = n.ear, near = this.towers.map(q => ({ q, d: Math.hypot(q[0] - e.x, q[1] - e.z) })).filter(o => o.d < 900).sort((a, b) => a.d - b.d).slice(0, 2);
    near.forEach(({ q: [x, z, pitch, chimes], d }, k) => {
      const v = this.grab(x, e.y + 35, z, .42 - k * .14, 70, 5200 - d * 3, .6, t); if (!v) return; let at = .3 + k * 1.35; this.log.add('tower');
      const note = (r: number, l = 1) => { const s = this.m.once('tower', v.s.in, l, r, t + at); if (s) v.src.push(s); };
      if (chimes) { for (const l of [[1.888, 1.682, 1.498, 1.122], [1.498, 1.888, 1.682, 1.122], [1.498, 1.682, 1.888, 1.498]]) { for (const r of l) { note(r, .7); at += .7; } at += .5; } }
      for (let i = 0; i < ((hour + 11) % 12) + 1; i++) { note(pitch); at += 2; } v.until = t + at + 5;
    });
  }
   
  private toot(n: Now, kind: string, id: number, x: number, z: number, level: number, ref: number, dull: number, echo: number, how: number[], t: number) { const h = hornOf(kind, id); if (!this.need(h)) return; const v = this.grab(x, n.ear.y - 1, z, level, ref, dull, echo, t); if (!v) return; const b = blow(this.m, h, v.s.in, 1, pitchOf(id), how, t); if (!b) return; v.src.push(b.s); v.until = b.end + .05; this.log.add('horn'); }
  honk(c: any, t: number, n: Now) { if (c.x === undefined || t < this.honkAt) return; this.honkAt = t + 4; this.toot(n, String(c.kind ?? ''), Number(c.id ?? 0) | 0, c.x, c.z, 1.1, 6, 9000, .45, c.long ? LONG : rnd() < .5 ? polite() : FIRM, t); }
   
  beeper(o: any, t: number) { const id = 'pips ' + (o.id ?? (o.x | 0)); if (o.on === false) this.things.delete(id); else this.thing(id, 'pips', o.x, o.z, t, o.for ?? (o.on ? 30 : 7)); }
   
  train(o: any, t: number) { Object.assign(this.street.told, { train: t, x: o.x ?? 1e9, z: o.z ?? 1e9 }); const id = 'train ' + o.id; if (o.on === false) { this.things.delete(id); this.things.delete(id + ' g'); return; } this.thing(id, 'train', o.x, o.z, t, 3).up = o.deck ? 7 : 1; if (o.deck) this.thing(id + ' g', 'girder', o.x, o.z, t, 3); else this.things.delete(id + ' g'); }
  subway(o: any, t: number, n: Now) { this.shot(n, 'tube', o.x, o.z, -1, .6, 6, 2400, .35, t, .94 + rnd() * .1); }
  siren(o: any, t: number, n: Now) { const v = this.shot(n, 'siren' + (rnd() * 3 | 0), o.x, o.z, 3, .5, 30, 3600, .6, t, .98 + rnd() * .04, 0, 0, o.vx ?? 0, o.vz ?? 0); if (v) this.log.add('siren'); }
   
  private cry = Pack.of('cry'); private cried = 0;
  gull(o: any, t: number, n: Now) { if (t < this.cried) return; this.cried = t + (n.river.d < 200 ? 5 : 9) * (.6 + rnd()) * (1 + 4 * n.night); const v = this.shot(n, this.cry.next(), o.x, o.z, o.up ?? 9, .34, 7, 9500, .4, t, .92 + rnd() * .16, 0, 0, o.vx ?? 0, o.vz ?? 0); if (!v) return; this.log.add('gull'); for (let k = 1 + rnd() * 3 | 0, at = t; k > 0; k--) { at += .5 + rnd() * .8; const c = this.cry.next(); if (this.need(c)) this.also(v, c, at, .94 + rnd() * .12); } }
  thunder(_: any, t: number, n: Now) { const a = rnd() * 6.28; this.shot(n, 'thunder0', n.ear.x + Math.sin(a) * 900, n.ear.z + Math.cos(a) * 900, 90, .5, 300, 2400, .8, t, .85 + rnd() * .2); }
  trainHorn(o: any, t: number, n: Now) { this.shot(n, 'horn2tone', o.x, o.z, 8, .7, 30, 3500, 1, t); }
  doors(o: any, t: number, n: Now) { if (Math.hypot(o.x - n.ear.x, o.z - n.ear.z) < 60) this.shot(n, o.open ? 'dooropen' : 'doorshut', o.x, o.z, 1.5, .34, 5, 9000, .2, t); }
  airBrake(o: any, t: number, n: Now) { this.shot(n, 'puff', o.x, o.z, 1, .6, 5, 9000, .25, t, .85); }
  ring(c: any, t: number, n: Now) { this.shot(n, rnd() < .5 ? 'trill0' : 'trill1', c.x, c.z, 1, .3, 3, 11000, .35, t, .9 + rnd() * .1); }
  shout(c: any, t: number, n: Now) { this.shot(n, 'oi', c.x, c.z, 1.6, c.kind === 'cheer' ? .3 : .45, 2.6, 6500, .4, t, (c.child ? 1.5 : c.woman ? 1.3 : .92) * (.95 + rnd() * .1)); }
  crow(c: any, t: number, n: Now) { this.shot(n, 'crow', c.x, c.z, 8, .22, 6, 6500, .35, t, .92 + rnd() * .16); }
  flutter(c: any, t: number, n: Now) { const big = c.kind === 'gull' || c.kind === 'duck' || c.kind === 'swan'; this.shot(n, 'wings', c.x, c.z, 1.2, big ? .14 : .2 + .03 * Math.min(6, c.n ?? 3), 3, 7500, .2, t, big ? .74 : c.kind === 'starlings' ? 1.3 : .95 + rnd() * .1); }
  crunch(c: any, t: number, n: Now) { this.shot(n, 'glass' + (rnd() * 3 | 0), c.x ?? n.x, c.z ?? n.z, 0, .35, 2, 11000, .15, t, .9 + rnd() * .22); }
   
  voice(o: any, t: number) { if (!o || o.id === undefined) return; const id = 'voice ' + o.id; if (!o.on || !KINDS[o.kind]) { this.things.delete(id); return; } if (o.kind === 'busker' || o.kind === 'pipes') this.street.told.busker = t; const i = this.thing(id, o.kind, o.x, o.z, t); i.who = o.who ?? null; if (ACTS.includes(o.act)) i.play = o.act; if (o.tune !== undefined) i.turn = o.tune; }
  hit(h: any, t: number) { const o = h?.with ?? {}, k = String(o.kind ?? 'wall'), a = clamp((h.speed ?? 4) * (h.into ?? 1) / 9, .12, 1), name = KNOCK[k] ?? (o.vx !== undefined ? 'car' : 'tin'), soft = name === 'soft'; this.m.once(name, this.m.own, (.25 + .6 * a) * (soft ? .5 : 1), (.93 + rnd() * .14) * (1.06 - a * .1), t); if (a > .3 && !soft) this.m.once(a > .6 ? 'bang' : 'thump', this.m.own, .14 + a * .3, 1, t + .012); this.log.add('hit'); }
   
  busy() { return { cars: this.cars.filter(c => c.car).map(c => `${c.car.kind} ${c.s.dist.toFixed(0)}`), things: this.voices.filter(v => v.it).map(v => `${v.it!.kind} ${v.s.dist.toFixed(0)}`), known: this.things.size, people: this.mouths.busy() }; }
}
