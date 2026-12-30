import { clamp, ramp, rnd } from './mix'; import type { City, Thing } from './city'; import type { Now } from './now'; import { Pack } from './cuts';
export interface Portraits { doors: [number, number, number][]; clubs: [number, number][]; terraces: [number, number][]; lanes: [number, number, number][]; motorway: [number, number][]; over: [number, number][]; spots: [string, number, number, number][]; pitches: [string, number, number][];   always?: [string, number, number, number][] }
const open = (h: number, from: number, until: number) => until > 24 ? h >= from || h < until - 24 : h >= from && h < until;
const hash = (x: number, z: number) => (Math.imul(Math.round(x * 10) ^ Math.round(z * 7) << 9, 2654435761) >>> 0) / 4294967296;
export class Places {
  data: Portraits | null = null; private tick = 0; private due = new Map<string, number>(); private over = new Pack('over'); private pass = new Pack('pass'); private deep = new Pack('deep'); private man = new Pack('man'); private woman = new Pack('woman'); private laugh = new Pack('laugh');
    told = { busker: -1e9, train: -1e9, x: 1e9, z: 1e9 };
  private slow_ = 0; private set = rnd(); private playing: number[] = []; private swapAt = 0;
  constructor(private c: City) {}
  private every(key: string, t: number, least: number, most: number, first = .5) { const at = this.due.get(key); if (at === undefined) { this.due.set(key, t + most * first * rnd()); return false; } if (t < at) return false; this.due.set(key, t + least + (most - least) * rnd() ** 1.5); return true; }
  frame(n: Now, t: number) {
    this.c.stationNear = this.slow_ > 0; if (this.slow_ > 0) this.slow_--; const D = this.data, c = this.c, e = n.ear, h = n.hour; if (!D) return; const near = (l: readonly (readonly any[])[], r: number, f: (p: any, d: number, k: number) => void, at = 0) => { for (let k = 0; k < l.length; k++) { const p = l[k], dx = p[at] - e.x, dz = p[at + 1] - e.z; if (dx > r || dx < -r || dz > r || dz < -r) continue; const d = Math.hypot(dx, dz); if (d < r) f(p, d, k); } };
    const put = (id: string, kind: string, x: number, z: number, more: Partial<Thing> = {}) => { const i = c.thing(id, kind, x, z, t, 1.4); Object.assign(i, more); return i; }, slow = this.tick++ % 5 === 0;
    if (slow) {
      if (open(h, 9, 18.5)) near(D.doors, 24, ([x, z, v]: any, _, k) => { const q = hash(x, z); if (q < .72) put('shop ' + k, 'shop', x, z, { play: 'shop' + (q * 40 | 0) % 3, loud: .32 * v }); });
      if (open(h, 20.5, 27)) near(D.clubs, 85, ([x, z]: any, _, k) => put('club ' + k, 'club', x, z));
      if (n.rain < .3 && open(h, 11.5, 23.5)) near(D.terraces, 45, ([x, z]: any, _, k) => { put('terrace ' + k, 'terrace', x, z); });
      near(D.lanes, 30, ([x, z, q]: any, _, k) => { if (q < 3 && open(h, q === 1 ? 0 : 10, q === 1 ? 24 : 25)) put('lane ' + k, 'fan', x, z, { play: 'fan' + q, up: q === 2 ? 3.5 : 2.2, loud: q === 1 ? .08 : .13 }); });
      near(D.spots, 150, ([kind, x, z, up]: any, d, k) => this.spot(n, t, kind, x, z, up, d, k, put), 1);
      this.pitches(n, t, D, put);
      let best = 1e9; const w = n.mway; for (const [x, z] of D.motorway) { const q = (x - e.x) ** 2 + (z - e.z) ** 2; if (q < best) { best = q; w.x = x - e.x; w.z = z - e.z; } } w.d = Math.sqrt(best); w.x /= w.d || 1; w.z /= w.d || 1;
    }
    if (this.every('clink', t, .7, 4)) near(D.terraces, 28, ([x, z]: any, d) => { if (n.rain < .3 && open(h, 11.5, 23.5) && rnd() < .6) c.shot(n, 'clink' + (rnd() * 3 | 0), x + rnd() * 4 - 2, z + rnd() * 4 - 2, 1, .2, 2.2, 9500, .25, t, .92 + rnd() * .2); });
    if (this.every('drop', t, .5, 2.4)) near(D.lanes, 16, ([x, z, q]: any) => { if (q === 3 || n.wet > .4) c.shot(n, 'drop' + (rnd() * 3 | 0), x, z, .2, .16 + .1 * n.wet, 1.4, 9000, .7, t, .85 + rnd() * .3); });
    if (this.every('back', t, 22, 60)) { let one: any = null; near(D.lanes, 40, (p: any, d) => { if (d > 6 && (!one || rnd() < .3)) one = p; }); if (one) c.shot(n, open(h, 17, 19.5) || rnd() < .3 ? 'shutter' : 'keg', one[0], one[1], .4, .34, 3, 6000, .8, t, .93 + rnd() * .14); }
    if ((t - this.told.train > 150 || Math.hypot(this.told.x - e.x, this.told.z - e.z) > 180) && open(h, 5.5, 24)) { let b: any = null, bd = 130; near(D.over, 130, (p: any, d) => { if (d < bd) { bd = d; b = p; } }); if (b && c.needs('over0') && this.every('train', t, 11, 30, .08)) { const a = rnd() * 6.28, v = 4; c.shot(n, this.over.next(), b[0] - Math.sin(a) * v * 5, b[1] - Math.cos(a) * v * 5, 9, .55, 16, 6500, .6, t, .94 + rnd() * .1, 0, 0, Math.sin(a) * v, Math.cos(a) * v); } }
    const R = n.roads; if (R.length && this.every('pass', t, .9, 6.5 - 3.5 * n.road + 9 * n.night)) { const p = R[rnd() * R.length | 0], a = rnd() * 6.28, v = 6; const q = c.shot(n, this.pass.next(), p[0] - Math.sin(a) * v * 3, p[1] - Math.cos(a) * v * 3, 1, (.55 + .5 * p[2]) * (.3 + .7 * c.near.life), 13, 6000, .5, t, .88 + rnd() * .24, 0, 0, Math.sin(a) * v, Math.cos(a) * v); q?.s.lay(true); }
  }
  private spot(n: Now, t: number, kind: string, x: number, z: number, up: number, d: number, k: number, put: (id: string, kind: string, x: number, z: number, more?: Partial<Thing>) => Thing) {
    const c = this.c, h = n.hour, id = kind + k;
    if (kind === 'hall') { if (!open(h, 5, 24.5)) return; if (d < 90) this.slow_ = 12; put(id, 'hall', x, z, { up }); if (d < 40 && this.every(id + 'd', t, 3, 9)) c.shot(n, 'shopdoor', x, z, 1.4, .7, 6, 7000, .7, t, 1.12 + rnd() * .1); if (d < 95 && c.needs('chime') && c.needs('man0') && this.every(id, t, 13, 34, .12)) { c.shot(n, 'chime', x, z, up + 2, .8, 9, 5200, 1.1, t); this.say(n, x, z, up + 2, t + 1.9, 2 + (rnd() * 3 | 0), 9); } }
    else if (kind === 'fair') { if (!open(h, 10, 23)) return; put(id + 'm', 'market', x, z); put(id + 'o', 'organ', x + 9, z - 7, { play: 'fairground' }); put(id + 'g', 'genny', x - 12, z + 9); if (this.every(id, t, 4, 14)) c.shot(n, this.laugh.next(), x + rnd() * 16 - 8, z + rnd() * 16 - 8, 5 + rnd() * 7, .4, 4, 7000, .6, t, 1.12 + rnd() * .25); }
    else if (kind === 'hawker') { if (!open(h, 10, 24)) return; put(id + 'm', 'market', x + 4, z - 3, { loud: .3 }); put(id + 'r', 'radio', x - 5, z + 4, { turn: k }); const own = k % 2 ? this.woman : this.man; if (d < 90 && this.every(id, t, 1.6, 6)) { const v = c.shot(n, own.next(), x + rnd() * 3 - 1.5, z + rnd() * 3 - 1.5, up, 1.5, 6, 6500, .8, t, 1.1 + rnd() * .06); if (v && rnd() < .5) { const nm = own.next(); if (c.needs(nm)) c.also(v, nm, t + 1.6, 1.12); } } if (d < 80 && this.every(id + 's', t, 7, 24, .3)) c.shot(n, rnd() < .55 ? 'shutter' : 'barrow', x + rnd() * 20 - 10, z + rnd() * 20 - 10, 1.5, .8, 5, 7500, .7, t, .9 + rnd() * .18); }
    else if (kind === 'queue') { if (!open(h, 21, 27)) return; put(id, 'queue', x, z, { up: 1.5 }); put(id + 'q', 'terrace', x + 5, z + 2, { loud: .4 }); if (d < 100 && this.every(id, t, 2.5, 8, .3)) { const v = c.shot(n, (rnd() < .5 ? this.man : this.woman).next(), x + rnd() * 8 - 4, z + rnd() * 4 - 2, 1.6, 1.5, 6, 8500, .9, t, 1.02 + rnd() * .1); if (v && rnd() < .4) { const nm = this.laugh.next(); if (c.needs(nm)) c.also(v, nm, t + 1.3); } } }
    else if (kind === 'karaoke') { if (open(h, 20, 24)) put(id, 'inside', x, z, { play: 'karaoke', up, dull: 900, loud: .34, turn: h * 3 | 0 }); }
    else if (kind === 'band') { if (open(h, 20, 24.5)) put(id, 'inside', x, z, { play: 'band', up, dull: 620, loud: .4 }); }
    else if (kind === 'piping') { if (open(h, 9, 21)) put(id, 'inside', x, z, { play: 'pipes', up, dull: 1500, loud: .2, ref: 9, range: 110 }); }
    else if (kind === 'organ') { if (d < 90 && (open(h, 9.5, 16.5) || open(h, 22.5, 24.5))) put(id, 'stones', x, z, { up }); }
    else if (kind === 'ambulance') { if (d < 150 && c.needs('siren0') && this.every(id, t, 150, 420, .15)) c.siren({ x, z, vx: rnd() < .5 ? 3 : -3, vz: 11 }, t, n); }
    else if (kind === 'steamer') { if (d < 130 && (h < 8 || h > 16) && c.needs('steamer') && this.every(id, t, 240, 600, .06)) c.shot(n, 'steamer', x + 10, z + 45, 1, .3, 24, 1700, 1.6, t, 1, 0, 0, 2.2, 0); }
  }
  private say(n: Now, x: number, z: number, up: number, t: number, many: number, ref: number) { let at = t; const who = rnd() < .6 ? this.woman : this.man, rate = .97 + rnd() * .06; const v = this.c.shot(n, who.next(), x, z, up, .3, ref, 2700, 1.4, at, rate); if (!v) return; for (let k = 1; k < many; k++) { at += 1.9 + rnd() * .5; const nm = who.next(); if (this.c.needs(nm)) { this.c.also(v, nm, at, rate); } } }
  private pitches(n: Now, t: number, D: Portraits, put: (id: string, kind: string, x: number, z: number, more?: Partial<Thing>) => Thing) {
    const fixed = D.always ?? []; if (open(n.hour, 9, 20.5)) fixed.forEach(([act, x, z, tune], k) => { if (this.c.plays(x, z, 60)) return; const i = put('always ' + k, 'busker', x, z, { play: act }); if (!i.kept) { i.kept = true; i.turn = tune; } });
    if (!open(n.hour, 10, 21.5) || n.rain > .5 || t - this.told.busker < 600) return; const l = D.pitches;
    if (t > this.swapAt) { this.swapAt = t + 150 + rnd() * 120; this.playing.length = 0; const s = this.set = (this.set + .381966) % 1; for (let k = 0; k < l.length; k++) { const q = (k * 3 + (s * l.length | 0)) % l.length, p = l[q]; if (this.playing.every(o => Math.hypot(l[o][1] - p[1], l[o][2] - p[2]) > 110)) this.playing.push(q); } }
    for (const k of this.playing) { const [act, x, z] = l[k]; if (fixed.some(f => Math.hypot(f[1] - x, f[2] - z) < 60)) continue; put('pitch ' + k, act === 'pipes' || act === 'drums' ? 'pipes' : 'busker', x, z, { play: act, turn: (this.set * 40 | 0) + k + (t / 90 | 0) }); }
  }
  static air(n: Now) { const green = n.green * n.open, quay = clamp(1 - n.river.d / 90) * (1 - n.under * .5), dark = ramp(.4, .95, n.night); return { town: (1 - green) * (1 - quay * .7) * (1 - dark * .75), green: green * (1 - quay) * (1 - dark * .5), quay, nightair: dark * (1 - quay * .5) }; }
}
