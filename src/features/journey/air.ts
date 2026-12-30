const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const title = () => (window as any).journeyTitle as { ac: AudioContext | null; first?: number; lead?: GainNode } | undefined;
export function turns(tour: readonly (readonly [number, number, number, number, readonly number[], unknown?])[], way: readonly { t: number }[]): number[] {
  const out: number[] = []; for (let k = 1; k < tour.length; k++) if (tour[k][4] === tour[k - 1][4] && (k < 2 || tour[k - 2][4] !== tour[k][4])) out.push(way[k].t); return out;
}
export class Air {
  private ac: BaseAudioContext | null = null; private out!: GainNode; private deep!: GainNode; private hiss!: GainNode; private low!: BiquadFilterNode; private high!: BiquadFilterNode; private last = -1; private loud = .8; private mute = false;
  get on() { return !!this.ac; }
  hush(on: boolean, volume: number, music: number) {
    this.mute = on; void music; const t = title() as any, ac = t?.ac as AudioContext | undefined; if (!ac) return; const at = (g: AudioParam, v: number) => { g.cancelScheduledValues(ac.currentTime); g.setTargetAtTime(v, ac.currentTime, .06); };
    if (t.lead) { t.bars ??= t.lead.gain.value; at(t.lead.gain, on ? 0 : t.bars); } if (this.ac) at(this.out.gain, on ? 0 : this.loud);
  }
  private gain(v: number, to: AudioNode | AudioParam) { const g = this.ac!.createGain(); g.gain.value = v; g.connect(to as AudioNode); return g; }
  private filter(type: BiquadFilterType, hz: number, q: number, to: AudioNode) { const f = this.ac!.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; f.frequency.automationRate = 'k-rate'; f.connect(to); return f; }
  start(ac: BaseAudioContext, volume: number) {
    if (this.ac) return; this.ac = ac; this.last = -1; this.loud = volume; const t = ac.currentTime + .03; this.out = this.gain(0, ac.destination); this.out.gain.setValueAtTime(0, t); this.out.gain.linearRampToValueAtTime(this.mute ? 0 : volume, t + 1.4);
    const n = ac.createBuffer(2, ac.sampleRate * 5, ac.sampleRate); for (let c = 0; c < 2; c++) { const x = n.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(); s.buffer = n; s.loop = true; s.start(t); this.deep = this.gain(.2, this.out); this.hiss = this.gain(.01, this.out);
    this.low = this.filter('lowpass', 320, .4, this.filter('highpass', 60, .7, this.deep)); this.high = this.filter('bandpass', 700, .55, this.hiss); s.connect(this.low); s.connect(this.high);
    for (const [hz, a, b] of [[.13, 90, .1], [.31, 60, .07]]) { const o = ac.createOscillator(); o.frequency.value = hz; o.connect(this.gain(a, this.low.frequency)); o.connect(this.gain(a * 2.4, this.high.frequency)); o.connect(this.gain(b * .5, this.deep.gain)); o.start(t); }
  }
  begin(volume: number, T: number, marks: number[] = []) {
    const t = title(); if (!t?.ac) return; this.start(t.ac, volume * .4); void T; void marks;
  }
  at(_: number) { }
  hold(volume: number) { const t = title(); if (t?.ac) this.start(t.ac, volume * .4); this.fly(7, 40); }
  land() { const t = title(); if (t) { t.first = undefined; const g = t.lead; if (g) { t.lead = undefined; g.gain.setTargetAtTime(0, g.context.currentTime, 3); } } }
  fly(v: number, high: number, now = this.ac?.currentTime ?? 0) {
    const ac = this.ac; if (!ac) return; if (now - this.last < .045) return; this.last = now; const set = (p: AudioParam, x: number) => p.setTargetAtTime(x, now, .16), k = clamp(Math.log10(1 + v) / 2.7), near = clamp(1 - high / 130);
    set(this.deep.gain, .12 + .42 * k * k); set(this.low.frequency, 240 + 420 * k); set(this.hiss.gain, .008 + (.05 + .14 * near) * k * k * k); set(this.high.frequency, 480 + 1250 * k + 500 * near * k);
  }
  rest(heard: () => boolean) { this.fly(7, 40); const ac = this.ac, till = performance.now() + 4e4, look = () => { if (this.ac !== ac) return; if (heard() || performance.now() > till) this.stop(3); else setTimeout(look, 500); }; look(); }
  stop(seconds: number) { const ac = this.ac; if (!ac) return; const g = this.out.gain, t = ac.currentTime, o = this.out; this.ac = null; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, seconds / 4); setTimeout(() => o.disconnect(), seconds * 1000 + 400); }
}
