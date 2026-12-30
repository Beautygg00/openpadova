import { add, buf, burst, env, eq, peak, rand, ring, sing, TAU, type Sound } from './raw'; import { R } from './rates';
export const ACTS = ['guitar', 'fiddle', 'sax', 'band', 'pipes', 'drums'] as const;   export const MORE = ['fairground', 'karaoke'] as const; export type Act = typeof ACTS[number] | typeof MORE[number];
export const TUNES: { beat: number; bar: number; lead: number; notes: number[][]; chords: number[] }[] = [
  { beat: .56, bar: 4, lead: 1, chords: [0, 7, 0, 5, 0, 7, 5, 0], notes: [[-5, 1], [0, 1.5], [0, .5], [0, 1], [4, 1], [2, 1.5], [0, .5], [2, 1], [4, 1], [0, 1.5], [0, .5], [4, 1], [7, 1], [9, 3], [9, 1], [7, 1.5], [4, .5], [4, 1], [0, 1], [2, 1.5], [0, .5], [2, 1], [4, 1], [0, 1.5], [-3, .5], [-3, 1], [-5, 1], [0, 3]] },
  { beat: .72, bar: 3, lead: 1, chords: [0, 0, 5, 0, 0, 7, 7, 0], notes: [[-5, 1], [0, 2], [4, .5], [0, .5], [4, 2], [2, 1], [0, 2], [-3, 1], [-5, 2], [-5, 1], [0, 2], [4, .5], [0, .5], [4, 2], [2, 1], [7, 5]] },
  { beat: .36, bar: 4, lead: 0, chords: [0, 0, 0, 0, 5, 0, 7, 7], notes: [[4, 1], [4, 1], [4, 2], [4, 1], [4, 1], [4, 2], [4, 1], [7, 1], [0, 1.5], [2, .5], [4, 4], [5, 1], [5, 1], [5, 1.5], [5, .5], [5, 1], [4, 1], [4, 1], [4, .5], [4, .5], [4, 1], [2, 1], [2, 1], [4, 1], [2, 2], [7, 2]] },
  { beat: .44, bar: 4, lead: 0, chords: [0, 0, 7, 0], notes: [[7, 1.5], [5, .5], [4, 1], [2, 1], [0, 1], [2, 1], [4, 1], [0, 1], [2, .5], [4, .5], [5, .5], [2, .5], [4, 1.5], [2, .5], [0, 1], [-1, 1], [0, 2]] },
];
const hz = (semi: number) => 293.66 * 2 ** (semi / 12);
const pluck = (f: number, s: number, g: () => number, soft = .5) => { const x = buf(s), n = Math.round(R / f), d = new Float32Array(n); let low = 0; for (let i = 0; i < n; i++) d[i] = low += soft * (g() * 2 - 1 - low); for (let i = 0; i < x.length; i++) { const k = i % n, v = d[k]; x[i] = v; d[k] = .4985 * (v + d[(k + 1) % n]); } return env(x, .001, .05); };
function held(what: 'fiddle' | 'sax' | 'voice' | 'pipes', f: number, s: number, g: () => number) {
  const x = buf(s), partials = what === 'fiddle' ? [1, .6, .45, .3, .25, .15, .1] : what === 'sax' ? [1, .7, .65, .3, .25, .1, .08] : what === 'voice' ? [1, .5, .35, .2, .12, .08] : [.7, .25, .8, .12, .5, .08, .3], vib = what === 'pipes' ? 0 : what === 'voice' ? .012 : .006; let ph = g() * TAU;
  for (let i = 0; i < x.length; i++) { const u = i / R; ph += TAU * f * (1 + vib * Math.sin(TAU * 5.4 * u) * Math.min(1, u * 2.5)) / R; let v = 0; for (let h = 0; h < partials.length; h++) v += partials[h] * Math.sin(ph * (h + 1)); x[i] = v * (what === 'sax' ? 1 + (g() - .5) * .18 : 1); }
  if (what === 'voice') { eq(x, 'pk', 750, 3, 8); eq(x, 'lp', 2600); }
  return env(x, what === 'pipes' ? .02 : .06, Math.min(.09, s / 3));
}
function drums(tune: number): Sound {
  const g = rand(760 + tune), beat = .55, x = buf(beat * 32), hit = () => { const y = eq(burst(.14, g, .0006, .028), 'hp', 1400); add(y, ring(.1, [[330, .6, .05], [520, .3, .035]], g), 0, .5); return y; }, one = [hit(), hit(), hit()];
  for (let b = 0; b < 31.5; b++) { const t = b * beat, roll = (b % 8 === 7) || g() < .12; if (roll) for (let k = 0; k < 14; k++) add(x, one[k % 3], t + k * beat / 14, .25 + k * .03); else for (const [at, a] of g() < .5 ? [[0, 1], [.5, .5], [.75, .6]] : [[0, .9], [.33, .35], [.66, .7]]) { add(x, one[g() * 3 | 0], t + at * beat, a); if (g() < .25) add(x, one[g() * 3 | 0], t + at * beat - .03, a * .35); } }
  return [peak(x)];
}
export function busk(act: Act, tune: number): Sound {
  if (act === 'drums') return drums(tune);
  const T = TUNES[tune % TUNES.length], g = rand(700 + tune * 7 + [...ACTS, ...MORE].indexOf(act)), once = T.notes.reduce((s, n) => s + n[1], 0) * T.beat, x = buf(once * 2 + 3), strums = act === 'guitar' || act === 'band' || act === 'karaoke' || act === 'fairground';
  if (act === 'pipes') add(x, env(sing(x.length / R, g, [[hz(-5) / 4, .5, 40], [hz(-5) / 4 * 1.003, .4, 40], [hz(-5) / 2, .6, 50], [hz(2) / 2, .2, 60]]), 1.2, 1.5), 0, .45);
  const thud = ring(.2, [[82, 1, .12], [150, .5, .08]], g, .5, 900, .002), slap = eq(burst(.1, g, .001, .025), 'bp', 2200, 1);
  for (let pass = 0; pass < 2; pass++) {
    const from = .6 + pass * (once + .6); let t = from, beats = -T.lead;
    for (const [semi, len] of T.notes) {
      const d = len * T.beat, at = t + (g() - .5) * .016;
      if (act === 'fairground') { for (const [h, a] of [[12, .5], [24, .3], [19, .12]]) add(x, held('pipes', hz(semi + h - 12), Math.max(.07, d * .72), g), at, a); }
      else if (act === 'karaoke') add(x, held('voice', hz(semi - 12 + (g() - .5) * .9 + (g() < .15 ? -.8 : 0)), d * .98, g), at + g() * .05, .5);
      else if (act === 'guitar') { if (pass) add(x, held('voice', hz(semi - 12), d * .96, g), at, .16); else add(x, pluck(hz(semi), d + .8, g, .6), at, .8 + g() * .2); }
      else { add(x, held(act === 'band' ? 'fiddle' : act as 'fiddle' | 'sax' | 'pipes', hz(semi - (act === 'sax' ? 12 : 0)), d * (act === 'pipes' ? 1.01 : .95), g), at, (act === 'band' ? .22 : .5) + g() * .06); if (act === 'pipes' && g() < .6) add(x, held('pipes', hz(9), .045, g), at - .045, .45); }
      t += d; beats += len;
    }
    if (strums) for (let b = 0; b < beats; b++) { const at = from + (b + T.lead) * T.beat, root = T.chords[Math.floor(b / T.bar) % T.chords.length] - 12, down = b % T.bar === 0; for (const k of down ? [-12] : [7, 12, 16]) add(x, pluck(hz(root + k), 1.2, g, .35), at + Math.max(0, k) * .0005, down ? .6 : .22); if (act === 'band' || act === 'karaoke') { add(x, down ? thud : slap, at, down ? .7 : .35); add(x, slap, at + T.beat / 2, .15); } }
  }
  if (strums) eq(x, 'pk', 190, 1.2, 5); if (act === 'fiddle') { eq(x, 'pk', 480, 2, 6); eq(x, 'pk', 2600, 1.5, 5); } if (act === 'sax') { eq(x, 'pk', 900, 1.5, 6); eq(x, 'lp', 4200); } if (act === 'pipes') eq(x, 'pk', 1400, .8, 4);
  eq(x, 'hp', 85); return [peak(x)];
}
