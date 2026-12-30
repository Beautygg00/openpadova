import * as THREE from 'three/webgpu'; import { uniform } from '../../core/uniform';
export type Kind = 'clear' | 'broken' | 'clearing' | 'dusk' | 'overcast' | 'drizzle' | 'rain' | 'mist';
export interface Sky {
    heaps: number;
    deck: number;
    high: number;
    gloom: number;
    gap: number;
  rain: number; mist: number;
    murk: number;
    wind: number;
    damp: number;
}
export const KINDS: Record<Kind, Sky> = {
  clear:    { heaps: -.16, deck: .06, high: .07, gloom: .2,  gap: 1,   rain: 0,   mist: .16, murk: .00012, wind: .7,  damp: 0 },
  broken:   { heaps: -.3, deck: .54, high: .45,  gloom: .42, gap: .9,  rain: 0,   mist: .5,  murk: .0002,  wind: 1.1, damp: 0 },
  clearing: { heaps: -.3, deck: .42, high: .28, gloom: .6,  gap: 1,   rain: 0,   mist: .5,  murk: .00018, wind: 1.2, damp: .8 },
  overcast: { heaps: -.3, deck: .92, high: .9,  gloom: .45, gap: .3,  rain: 0,   mist: .55, murk: .0003,  wind: 1,   damp: 0 },
  drizzle:  { heaps: -.3, deck: 1,   high: 1,   gloom: .6,  gap: .15, rain: .3,  mist: .6,  murk: .0008,  wind: .8,  damp: .85 },
  rain:     { heaps: -.3, deck: 1,   high: 1,   gloom: .8,  gap: .1,  rain: .85, mist: .4,  murk: .001,   wind: 1.6, damp: 1 },
  dusk:     { heaps: -.3, deck: .5,  high: .4,  gloom: .5,  gap: 1,   rain: 0,   mist: .45, murk: .0002,  wind: .8,  damp: .9 },
  mist:     { heaps: -.3, deck: .8,  high: .8,  gloom: .1,  gap: .5,  rain: 0,   mist: 1,   murk: .0003,  wind: .25, damp: .3 },
};
const NEXT: Record<Kind, [Kind, number][]> = {
  clear: [['broken', 4], ['mist', .3], ['overcast', .5]], clearing: [['broken', 3], ['rain', 1], ['clear', .8]], dusk: [['drizzle', 1.5], ['overcast', 1], ['broken', 1]], broken: [['overcast', 1], ['rain', .4], ['clear', 4], ['drizzle', .3]], overcast: [['drizzle', .8], ['rain', .7], ['broken', 3]],
  drizzle: [['rain', 1.6], ['overcast', 1.2], ['clearing', 1.2]], rain: [['clearing', 2.8], ['drizzle', 1.4], ['overcast', .6]], mist: [['clear', 1.4], ['overcast', 1.4], ['drizzle', .5]],
};
const FIRST: [Kind, number][] = [['broken', 420], ['clear', 420], ['overcast', 160], ['drizzle', 90], ['clearing', 200], ['clear', 300]];
export const PACE = { turn: 55, stay: [130, 280], soak: 16, fill: 70, dry: 230, drain: 420 };
export const W = { wet: uniform(0), puddle: uniform(0), rain: uniform(0), mist: uniform(0), gust: uniform(new THREE.Vector2(3, 1)) };
  export const now: Sky = { ...KINDS.broken };
const KEYS = Object.keys(now) as (keyof Sky)[], ease = (k: number) => k * k * (3 - 2 * k);
let from: Sky = { ...now }, kind: Kind = 'broken', turn = 1, left = FIRST[0][1], step = 0, alone = true;
const is = (k: any): k is Kind => typeof k === 'string' && k in KINDS;   const ALSO: Record<string, Kind> = { cloud: 'overcast', fog: 'mist' };
function go(to: Kind, at = false) { from = { ...now }; kind = to; turn = at ? 1 : 0; if (at) Object.assign(now, KINDS[to]); weather.told?.(kind); }
function settle() { W.wet.value = Math.max(now.damp, now.mist * .2); W.puddle.value = now.rain > .02 ? Math.min(1, .5 + now.rain * .6) : now.damp > .5 ? now.damp * .82 : 0; publish(); }
function publish() { W.rain.value = now.rain; W.mist.value = now.mist; const s = 4.6 * now.wind; W.gust.value.set(s * .9, s * -.42);   }
export const weather = {
    told: null as ((k: Kind) => void) | null,
  get kind() { return kind; },   get auto() { return alone; }, get turning() { return turn < 1; }, now,
  get wet() { return W.wet.value as number; }, set wet(v: number) { W.wet.value = v; }, get puddle() { return W.puddle.value as number; }, set puddle(v: number) { W.puddle.value = v; },
  set(to: Kind | 'auto' | string, at = false) { to = ALSO[to] ?? to; if (to === 'auto') { alone = true; left = 5; weather.told?.(kind); return true; } if (!is(to)) return false; alone = false; go(to, at); if (at) settle(); return true; },
  open(to: Kind, seconds: number) { go(to, true); settle(); alone = true; step = FIRST.length; left = seconds; },
  begin(asked: string | null, still: boolean) { asked = ALSO[asked ?? ''] ?? asked; if (is(asked)) this.set(asked, true); else { go('broken', true); alone = !still; settle(); } },
  step(dt: number) {
    if (alone && turn >= 1 && (left -= dt) <= 0) { step++; if (step < FIRST.length) { go(FIRST[step][0]); left = FIRST[step][1]; } else { const n = NEXT[kind], sum = n.reduce((a, b) => a + b[1], 0); let r = Math.random() * sum; go(n.find(q => (r -= q[1]) <= 0)?.[0] ?? n[0][0]); left = PACE.stay[0] + Math.random() * (PACE.stay[1] - PACE.stay[0]); } }
    if (turn < 1) { turn = Math.min(1, turn + dt / PACE.turn); const to = KINDS[kind], k = ease(turn); for (const q of KEYS) {   const e = q === 'rain' ? (to.rain > from.rain ? ease(Math.max(0, turn * 2 - 1)) : ease(Math.min(1, turn * 2))) : k; now[q] = from[q] + (to[q] - from[q]) * e; } }
    const r = now.rain, w = W.wet, p = W.puddle, full = Math.min(1, .5 + r * .6); w.value = r > .02 ? Math.min(1, w.value + dt / PACE.soak * Math.sqrt(r)) : Math.max(now.mist * .2, w.value - dt / PACE.dry * (.6 + now.wind * .4)); p.value = r > .02 ? p.value + (full - p.value) * (1 - Math.exp(-dt * r / PACE.fill)) : Math.max(0, p.value - dt / PACE.drain); publish();
  },
};
