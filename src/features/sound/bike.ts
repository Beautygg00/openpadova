import { clamp, Knob, rnd, type Mix } from './mix'; import { PER_M, R } from './rates'; import { CHAIN_RPM, PAWL } from './make-bike'; import type { Feel, Now } from './now';
const TYRE: Record<Feel, number[]> = { tarmac: [.2, 380, 95, 0, .16], setts: [.36, 190, 40, 0, .9], slabs: [.2, 320, 80, 0, .34], soft: [.34, 190, 45, .3, .45], wood: [.3, 210, 60, 0, .5], grit: [.3, 240, 60, .8, .6] };
const SHAPED: [string, Feel, number, number, number, number][] = [['slabs', 'slabs', 150, 1.1, 1150, .62], ['setts', 'setts', 210, .9, 1400, .6], ['planks', 'wood', 150, 1.3, 520, .55]];
export class Bike {
  private hiss: Knob; private hissHz: Knob; private spray: Knob; private grit: Knob; private gritRate: Knob | null = null; private floors: { g: Knob; r: Knob | null }[] = [];
  private chain: Knob; private chainRate: Knob | null = null; private pawl: Knob; private pawlRate: Knob | null = null; private rattle: Knob; private squeal: Knob; private rub: Knob; private wind: Knob[] = []; private cut: Knob[] = []; private bump = 0; private air = 0; private gust = .5; private aim = .5;
  constructor(private m: Mix) {
    const tame = m.filter('highshelf', 2300, .6, -11); tame.connect(m.own);
    const out = (to: AudioNode = m.own) => { const g = m.gain(0, to); return [g, new Knob(g.gain, .07)] as const; };
    const [hg, hiss] = out(tame), h = m.filter('bandpass', 400, .55); m.loop('pink', h); h.connect(hg); this.hiss = hiss; this.hissHz = new Knob(h.frequency, .08);
    const [sg, spray] = out(tame); m.loop('spray', sg); this.spray = spray;
    const [cg, grit] = out(), c = m.loop('crunch', cg); this.grit = grit; if (c) this.gritRate = new Knob(c.playbackRate, .06);
    for (const [name, , f1, q1, f2] of SHAPED) { const [g, k] = out(), s = m.loop(name, m.gain(0), undefined, 0), a = m.filter('bandpass', f1, q1), b = m.filter('bandpass', f2, 1); s?.connect(a); s?.connect(b); a.connect(m.gain(.7, g)); b.connect(m.gain(.75, g)); this.floors.push({ g: k, r: s ? new Knob(s.playbackRate, .04) : null }); }
    const [ch, chain] = out(), l = m.loop('chain', ch); this.chain = chain; if (l) this.chainRate = new Knob(l.playbackRate, .08, .004);
    const [pw, pawl] = out(), p = m.loop('pawl', pw); this.pawl = pawl; if (p) this.pawlRate = new Knob(p.playbackRate, .03, .004);
    const [rg, rattle] = out(); m.loop('rattle', rg); this.rattle = rattle;
    const [qg, squeal] = out(); m.loop('squeal', qg); this.squeal = squeal;
    const [bg, rub] = out(), band = m.filter('bandpass', 2900, .8); m.loop('hiss', band); band.connect(bg); this.rub = rub;
    const sp = m.ac.createChannelSplitter(2), mg = m.ac.createChannelMerger(2); m.loop('wind', sp);
    for (let k = 0; k < 2; k++) { const lp = m.filter('lowpass', 500, .5), g = m.gain(0); sp.connect(lp, k); lp.connect(g).connect(mg, 0, k); this.wind.push(new Knob(g.gain, .12)); this.cut.push(new Knob(lp.frequency, .12)); }
    mg.connect(m.gust);
  }
  frame(n: Now, t: number) {
    const rides = n.on && n.afoot < .5, v = rides ? Math.abs(n.speed) : 0, s = v / 8, f = TYRE[n.feel] ?? TYRE.tarmac, roll = clamp(v / 1.2);
    this.hiss.to(f[0] * Math.pow(s, 1.2) * (1 - .25 * n.wet), t); this.hissHz.to(f[1] + f[2] * v, t); this.spray.to(n.wet * Math.pow(s, 1.1) * .13, t);
    this.grit.to(f[3] * Math.pow(s, .8) * .5, t); this.gritRate?.to(.45 + .55 * s, t);
    for (let k = 0; k < SHAPED.length; k++) { const j = this.floors[k], mine = SHAPED[k][1] === n.feel; j.g.to(mine ? SHAPED[k][5] * Math.min(1.3, Math.pow(s, .8)) : 0, t); if (mine) j.r?.to(v * PER_M / R, t); }
    const pushing = rides && !n.coasting && n.cadence > 1;
    this.chain.to(pushing ? roll * (.05 + .2 * n.gas) : 0, t); if (pushing) this.chainRate?.to(clamp(n.cadence / CHAIN_RPM, .25, 1.9), t);
    this.pawl.to(n.coasting && v > .4 ? clamp(v / 2) * .17 : 0, t); this.pawlRate?.to(Math.max(.02, 12.7 * v / PAWL), t);
    const rose = n.bump - this.bump; this.bump = n.bump; const shake = Math.max(f[4] * f[4], n.rough * n.rough);
    this.rattle.to(clamp(shake * s * s * .6, 0, .32) + (rides ? n.bump * .25 : 0), t); if (rides && rose > .035) this.thump(rose, t);
    this.squeal.to(n.squeal * clamp(v / .7) * .09, t); this.rub.to(rides ? n.brake * (.05 + .05 * n.wet) * clamp(v / 4) : 0, t);
    if (Math.abs(this.gust - this.aim) < .04) this.aim = rnd(); this.gust += (this.aim - this.gust) * Math.min(1, n.dt * .8);
    const day = (1.2 + 2.4 * this.gust) * (.4 + .9 * n.open) * (1 - .7 * n.under), w = v + day; this.air += (w - this.air) * Math.min(1, n.dt * 5);
    const q = this.air * this.air, level = 0.003 * q / (1 + q * .0026), cut = 190 + this.air * 62 + q * 1.3;
    for (let k = 0; k < 2; k++) { const side = 1 + (k ? .14 : -.14) * Math.sin(t * .7); this.wind[k].to(level * side, t); this.cut[k].to(cut * side, t); }
  }
  thump(a: number, t: number) { this.m.once(a > .45 ? 'bang' : 'thump', this.m.own, Math.min(.6, .1 + a * .7), .94 + rnd() * .12, t); }
}
