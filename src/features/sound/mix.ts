import { calm } from './awake'; import type { Walls } from './paths';
export type Lib = Record<string, AudioBuffer | undefined>;
export class Knob { private v = NaN; constructor(private p: AudioParam, private tau = .05,   private fine = .012) {} to(v: number, t: number) { if (Math.abs(v - this.v) <= Math.abs(this.v) * this.fine + 1e-5) return; this.v = v; this.p.setTargetAtTime(v, t, this.tau); } }
export class Ear { x = 0; y = 0; z = 0; fx = 0; fz = -1; vx = 0; vz = 0;   walls: Walls | null = null; }
export const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, ramp = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const dice = { f: Math.random }; export const rnd = () => dice.f(), seedDice = (f: () => number) => { const o = dice.f; dice.f = f; return () => { dice.f = o; }; };
const   OWN = .8, VOICES = 52, ROOMS = ['lane', 'canyon', 'row', 'open', 'under'] as const;
const fit = (b: AudioBuffer, rate: number) => { if (b.sampleRate === rate) return b; const k = b.sampleRate / rate, o = new AudioBuffer({ length: Math.max(1, Math.floor(b.length / k)), numberOfChannels: b.numberOfChannels, sampleRate: rate }); for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c), y = o.getChannelData(c); for (let i = 0; i < y.length; i++) { const p = i * k, q = p | 0, f = p - q; y[i] = (x[q] * (1 - f) + (x[q + 1] ?? 0) * f) * k; } } return o; };
export class Mix {
    dry: GainNode;   back: GainNode; wet: GainNode; own: GainNode; out: GainNode;   gust: GainNode; private town: GainNode; private rooms: { k: Knob; v: GainNode; c: ConvolverNode | null; on: boolean; low: number }[] = []; private all: Strip[] = []; private vol: GainNode; private ownSend: Knob;   private shell: BiquadFilterNode; private shut: Knob; private low: Knob; private taps: { d: Knob; g: Knob }[] = []; private again: Knob; strips = 0; private step: Knob; private lid: Knob; private boom: Knob; private ears: AnalyserNode[] = []; private near_: AnalyserNode; private hear = new Float32Array(2048); private e3: number[] = []; private at = -1; private fore = 0; private cap = 1;   loud = -70;   last: AudioNode; private meter: AudioNode;
  constructor(public ac: BaseAudioContext, public lib: Lib, private hrtf: number) {
    const g = (v: number) => { const n = ac.createGain(); n.gain.value = v; return n; }; this.dry = g(1); this.back = g(1); this.wet = g(1); this.own = g(OWN); this.out = g(1); this.vol = g(0); this.gust = g(1); this.town = g(1); this.gust.connect(this.out); this.town.connect(this.out);
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 28; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 5; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .16;
    const soft = ac.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < c.length; i++) { const v = i / 1024 - 1, a = Math.abs(v); c[i] = a < .75 ? v : Math.sign(v) * (.75 + .2 * Math.tanh((a - .75) / .2)); } soft.curve = c; this.last = soft;
    const deep = this.filter('peaking', 135, .8, 0); this.boom = new Knob(deep.gain, .4, .05);
    this.shell = this.filter('highshelf', 700, .7, 0); this.shut = new Knob(this.shell.gain, .09); const less = g(1); this.low = new Knob(less.gain, .09); this.shell.connect(deep).connect(less).connect(this.town); this.dry.connect(this.shell); this.back.connect(this.shell); this.step = new Knob(this.back.gain, .12, .03); this.near_ = ac.createAnalyser(); this.near_.fftSize = 2048; this.dry.connect(this.near_); this.own.connect(this.out); const send = g(0); this.own.connect(send).connect(this.wet); this.ownSend = new Knob(send.gain, .3); this.out.connect(hp).connect(this.vol); const lid = g(1); this.lid = new Knob(lid.gain, .35, .02); this.vol.connect(lid).connect(lim).connect(soft).connect(ac.destination);
    const ks = this.filter('highshelf', 1500, .7, 4), kh = this.filter('highpass', 38, .5), sp = ac.createChannelSplitter(2); this.meter = ks; soft.connect(ks).connect(kh).connect(sp); for (const k of [0, 1]) { const a = ac.createAnalyser(); a.fftSize = 2048; sp.connect(a, k); this.ears.push(a); }
    const stone = this.filter('lowpass', 4600, .4), rub = this.filter('highpass', 170, .4), again = g(0); this.wet.connect(stone).connect(rub); this.again = new Knob(again.gain, .4);
    for (const side of [-.85, .85, 0]) { const l = ac.createDelay(.6), v = g(0), p = ac.createStereoPanner(); p.pan.value = side; rub.connect(l).connect(v).connect(p).connect(this.shell); if (!side) l.connect(again).connect(l); this.taps.push({ d: new Knob(l.delayTime, .35, .004), g: new Knob(v.gain, .3) }); }
    for (const r of ROOMS) { const v = g(0), b = lib[r]; let conv: ConvolverNode | null = null; if (b) { conv = ac.createConvolver(); conv.normalize = false; conv.buffer = fit(b, ac.sampleRate); v.connect(conv); } this.rooms.push({ k: new Knob(v.gain, .35), v, c: conv, on: false, low: 0 }); }
  }
  private asleep = false;
  sleep(on: boolean) { if (on === this.asleep) return; this.asleep = on; if (on) { this.last.disconnect(); this.dry.disconnect(this.near_); } else { this.last.connect(this.ac.destination); this.last.connect(this.meter); this.dry.connect(this.near_); this.e3.length = 0; } }
  volume(v: number, t = this.ac.currentTime, tau = .06) { this.vol.gain.setTargetAtTime(v * v * .9, t, tau); }
  share(city: number, rider: number, t = this.ac.currentTime) { this.town.gain.setTargetAtTime(city * city, t, .06); this.own.gain.setTargetAtTime(OWN * rider * rider, t, .06); this.gust.gain.setTargetAtTime(rider * rider, t, .06); }
  room(how: number[], mine: number, t: number) {   const two = [...how].sort((a, b) => b - a)[1]; how.forEach((v, k) => { const r = this.rooms[k], on = v > .03 && v >= two; r.k.to(on ? v : 0, t); if (on) { r.low = t; if (r.c && !r.on) { r.on = true; this.wet.connect(r.v); r.c.connect(this.shell); } } }); this.ownSend.to(mine, t); }
  private idle(t: number) { for (const s of this.all) s.idle(t); for (const r of this.rooms) if (r.on && t - r.low > 3) { r.on = false; this.wet.disconnect(r.v); r.c!.disconnect(); } }
    get busy() { return [this.all.filter(s => s.on).length, this.rooms.filter(r => r.on).length]; }
  tend(t: number) {
    if (t - this.at < .08) return; this.idle(t); const dt = this.at < 0 ? .1 : t - this.at; this.at = t; const pow = (a: AnalyserNode) => { a.getFloatTimeDomainData(this.hear); let s = 0; for (let k = 0; k < 2048; k++) s += this.hear[k] * this.hear[k]; return s / 2048; };
    const f = Math.sqrt(pow(this.near_)); this.fore = f > this.fore ? this.fore + (f - this.fore) * Math.min(1, dt * 9) : this.fore + (f - this.fore) * Math.min(1, dt * 1.8); this.step.to(1 / (1 + 1.8 * clamp((this.fore - .012) / .06)), t);
    const e = pow(this.ears[0]) + pow(this.ears[1]), l = this.e3; l.push(e / (this.cap * this.cap)); if (l.length > 30) l.shift(); const m3 = l.reduce((a, b) => a + b, 0) / Math.max(12, l.length), last = l.slice(-6).reduce((a, b) => a + b, 0) / Math.max(4, Math.min(6, l.length)), db = -.691 + 10 * Math.log10(Math.max(m3, last * .55) + 1e-9); this.loud = db + 20 * Math.log10(this.cap);
    const want = Math.min(1, 10 ** ((-17 - db) / 20)); this.cap += (want - this.cap) * Math.min(1, dt * (want < this.cap ? 3 : .7)); this.lid.to(this.cap, t);
  }
    state() { return [+this.loud.toFixed(1), +this.cap.toFixed(2), +this.fore.toFixed(3)]; }
    vault(k: number, t: number) { this.boom.to(4.5 * k, t); }
  walls(left: number, right: number, t: number) {
    const say = (k: number, way: number, much: number) => { this.taps[k].d.to(clamp(way / 343, .004, .55), t); this.taps[k].g.to(way > 110 ? 0 : much * clamp((110 - way) / 40) / (1 + way / 22), t); }; const tight = clamp((30 - left - right) / 20); say(0, left * 2, 1.1 + .9 * tight); say(1, right * 2, 1.1 + .9 * tight); say(2, (left + right) * 2, .8 + .6 * tight); this.again.to(left + right < 40 ? .58 * clamp((40 - left - right) / 30) : 0, t);
  }
    cabin(k: number, t: number) { this.shut.to(-19 * k, t); this.low.to(1 - .38 * k, t); }
  gain(v = 0, to?: AudioNode) { const n = this.ac.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }
  filter(type: BiquadFilterType, f: number, q = .7, db = 0) { const n = this.ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = db; calm(n.frequency, n.Q, n.gain, n.detune); return n; }
  loop(name: string, to: AudioNode, t = this.ac.currentTime, rate = 1) { const b = this.lib[name]; if (!b) return null; const s = this.ac.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(t, rnd() * b.duration); return s; }
  once(name: string, to: AudioNode, level: number, rate = 1, t = this.ac.currentTime, from = 0, len = 0) { const b = this.lib[name]; if (!b || level < .0004) return null; const s = this.ac.createBufferSource(), g = this.gain(level, to); s.buffer = b; s.playbackRate.value = rate; s.connect(g); if (len) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + .012); g.gain.setValueAtTime(level, t + Math.max(.02, len / rate - .06)); g.gain.linearRampToValueAtTime(0, t + len / rate); s.start(t, from, len + .05); } else s.start(t); return s; }
  strip() { if (this.strips >= VOICES) throw new Error('sound: more than 24 voices'); const s = new Strip(this, this.strips++ < this.hrtf ? 'HRTF' : 'equalpower'); this.all.push(s); return s; }
}
export class Strip {
  in: GainNode; private m: Mix; private behind = false; private lp: BiquadFilterNode; private pan: PannerNode; private gain: Knob; private cut: Knob; private send: Knob; private px: Knob; private py: Knob; private pz: Knob; dist = 0;   hid = 0; private fresh = true; private last = 0;   on = false;   private low = 0; private ox = 0; private oz = 0; private og = 1; private oc = 2e4;
  constructor(m: Mix, model: PanningModelType) {
    this.m = m;
    this.in = m.gain(0); this.lp = m.filter('lowpass', 8000, .4); const p = this.pan = m.ac.createPanner(); p.panningModel = model; p.distanceModel = 'linear'; p.rolloffFactor = 0; p.positionZ.value = -1; calm(p.positionX, p.positionY, p.positionZ, p.orientationX, p.orientationY, p.orientationZ); const s = m.gain(0, m.wet); this.lp.connect(p).connect(m.dry); this.lp.connect(s);
    this.gain = new Knob(this.in.gain, .035); this.cut = new Knob(this.lp.frequency, .06); this.send = new Knob(s.gain, .1); this.px = new Knob(p.positionX, .03); this.py = new Knob(p.positionY, .05); this.pz = new Knob(p.positionZ, .03);
  }
  lay(back: boolean) { if (back === this.behind) return; this.behind = back; this.pan.disconnect(); this.pan.connect(back ? this.m.back : this.m.dry); }
  put(e: Ear, x: number, y: number, z: number, level: number, ref: number, dull: number, echo: number, t: number) {
    const w = e.walls?.to(x, z, y - e.y + 1.7, e.x, e.z), k0 = this.fresh ? 1 : 1 - Math.exp(-Math.max(0, t - this.last) * 6), dx0 = x - e.x, dz0 = z - e.z; this.last = t; this.fresh = false;
    if (w) { this.ox += (w.x - dx0 - this.ox) * k0; this.oz += (w.z - dz0 - this.oz) * k0; this.og += (w.g - this.og) * k0; this.oc += (w.cut - this.oc) * k0; this.hid += (w.hid - this.hid) * k0; }
    const dx = dx0 + this.ox, dy = (y - e.y) * (1 - this.hid * .7), dz = dz0 + this.oz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) + .001, k = 1 / Math.max(d, 1.2), f = (dx * e.fx + dz * e.fz) * k, r = (dz * e.fx - dx * e.fz) * k; this.dist = d;
    this.px.to(r, t); this.py.to(dy * k, t); this.pz.to(-f - (d < 1.2 ? .3 : 0), t); const loud = level * this.og * ref / Math.max(ref, d); if (loud > .0004) { this.low = t; if (!this.on) { this.on = true; this.in.connect(this.lp); } } this.gain.to(loud, t); this.cut.to(Math.max(220, Math.min(dull, this.oc, 20000 / (1 + d / 80)) * (f < 0 ? 1 + f * .35 : 1)), t); this.send.to(echo * Math.sqrt(Math.max(ref, d) / ref) * (1 + this.hid), t); return d;
  }
  hush(t: number) { this.gain.to(0, t); this.fresh = true; }
    idle(t: number) { if (this.on && t - this.low > .6) { this.on = false; this.in.disconnect(); } }
}
