import { desk, type Desk } from './desk'; import { Now } from './now'; import { make, sound } from './bake'; import { FILES, slice } from './cuts'; import { seedDice, type Lib } from './mix'; import { rand } from './raw'; import { R } from './rates'; import { ACTS, MORE } from './make-busk';

type Step = [number, (n: Now, d: Desk, send: (name: string, o?: any) => void, t: number) => void];
interface Scene { s: number; set?: (n: Now, d: Desk) => void; each?: (n: Now, d: Desk, t: number) => void; steps: Step[] }
const car = (kind: string, x: number, z: number, vx: number, vz = 0) => ({ kind, x, z, y: 0, id: Math.abs(x * 7 + z) | 0, speed: Math.hypot(vx, vz), vx, vz });
 
const force = (d: Desk, ...keys: string[]) => { for (const k of keys) (d.city as any).due.set(k, 0); };
const FLOORS = ['tarmac', 'setts', 'slabs', 'wood', 'grit', 'soft'] as const;

export const SCENES: Record<string, Scene> = {
   
  floors: { s: 34, set: n => { n.open = .3; n.gas = .6; n.cadence = 65; }, each: (n, _, t) => { if (t < 8) n.speed = t; else if (t < 28) { n.speed = 6; n.feel = FLOORS[Math.min(5, ((t - 8) / 4 | 0) + 1)]; n.rough = n.feel === 'setts' ? .8 : 0; } else { n.feel = 'tarmac'; n.wet = 1; n.speed = 6; } }, steps: [] },
  bits: { s: 26, set: n => { n.speed = 6; n.gas = .7; n.cadence = 70; }, each: (n, _, t) => { n.coasting = t > 6 && t < 12; if (n.coasting) { n.gas = 0; n.cadence = 0; } else if (t >= 12 && t < 16) { n.brake = 1; n.squeal = 1; n.speed = Math.max(0, 6 - (t - 12) * 1.6); n.gas = 0; } else { n.brake = n.squeal = 0; n.speed = 6; n.gas = .7; n.cadence = 70; } },
    steps: [[1, (_, __, e) => e('pedal', { left: true, force: 1 })], [2, (_, __, e) => e('gear', { gear: 4, up: true })], [3, (_, __, e) => e('bell')], [17, (_, __, e) => e('kerb', { hard: .8 })], [18, (_, __, e) => e('jolt', { hard: .5 })], [19, (_, __, e) => e('hit', { with: { kind: 'wall' }, speed: 5, into: 1 })], [20.5, (_, __, e) => e('hit', { with: { kind: 'pole' }, speed: 4 })], [22, (_, __, e) => e('crunch')], [23, (_, __, e) => e('stand', { down: true })], [24, (_, __, e) => e('phone', 'buzz')]] },
   
  street: { s: 50, set: n => { n.close = 1; n.road = .9; n.speed = 0; }, each: (n, _, t) => { n.cars = TRAFFIC; for (const c of TRAFFIC) { const go = c.kind === 'bus' && t > 9 ? Math.max(0, c.vx0 - (t - 9) * 3) : c.vx0; c.x = c.x0 + (c.kind === 'bus' && t > 9 ? c.vx0 * 9 + (c.vx0 * c.vx0 - go * go) / 6 : c.vx0 * t); c.speed = Math.abs(go); } },
    steps: [[.1, (n, d) => { d.city.pubs = [[n.ear.x + 7, n.ear.z - 4]]; }], [3, (_, __, e) => e('honk', { kind: 'taxi', id: 2, x: 8, z: -3 })], [6, (_, __, e) => e('ring', { x: 3, z: 2 })], [8, (_, __, e) => e('shout', { x: 4, z: -5, kind: 'hey' })], [14, (_, __, e) => e('doors', { x: 5, z: -4, open: true })], [17, (_, __, e) => e('doors', { x: 5, z: -4, open: false })], [19, (_, __, e) => e('air-brake', { x: 6, z: -4 })], [21, (_, __, e) => e('beeper', { x: 4, z: -4, id: 'c', on: true })], [27, (_, __, e) => e('beeper', { id: 'c', on: false, x: 4, z: -4 })], [30, (_, __, e) => e('flutter', { x: 2, z: -3, n: 8, kind: 'pigeons' })], [33, (_, d) => force(d, 'coo', 'horn')], [36, (_, __, e) => e('siren', { x: 90, z: -40, vx: -12, vz: 0 })]] },
   
  buskers: { s: 48, set: n => { n.close = .8; n.road = .15; n.speed = 0; }, steps: [...ACTS.map((a, k): Step => [.1 + k * 7, (_, __, e) => { if (k) e('voice', { id: 'b' + (k - 1), on: false }); e('voice', { id: 'b' + k, on: true, x: 2, z: -9, kind: a === 'pipes' || a === 'drums' ? 'pipes' : 'busker', act: a, tune: k }); }]), [42, (n, d, e) => { e('voice', { id: 'b5', on: false }); n.people = [0, 1, 2, 3, 4, 5].map(k => ({ id: k, x: 3 + k * 2.2, z: -3, vx: 0, vz: 0, talking: true, woman: k % 2 === 0 })); }]] },
   
  rain: { s: 32, set: n => { n.speed = 4; n.gas = .5; n.cadence = 55; n.close = .5; }, each: (n, _, t) => { n.rain = t < 8 ? .2 : t < 16 ? .55 : 1; n.wet = 1; if (t > 24) { n.speed = 0; n.shop = 2; n.cadence = n.gas = 0; } }, steps: [] },
   
  park: { s: 48, set: n => { n.open = 1; n.green = 1; n.road = .1; n.speed = 0; n.hour = 16.999; n.river.d = 20; n.river.x = 1; n.river.z = 0; }, each: (n, _, t) => { n.weir.d = t < 10 ? 1e4 : t < 20 ? 40 : 300; },
    steps: [[.2, (n, d) => { d.city.towers = [[n.ear.x + 120, n.ear.z - 90, 1.12, 1]]; }], [4, (_, d) => force(d, 'gull')], [9, (_, d) => force(d, 'crow')], [13, (_, d) => force(d, 'dog')], [16, (_, __, e) => e('crow', { x: 6, z: -8 })], [21, n => { n.hour = 17.001; }]] },
   
  rail: { s: 30, set: n => { n.under = 1; n.road = .5; n.speed = 0; }, each: (_, d, t) => { if (t > 1 && t < 12) d.events.train({ id: 1, x: -60 + (t - 1) * 11, z: -3, on: true, deck: true }, _, t); },
    steps: [[12, (_, __, e) => e('train', { id: 1, x: 0, z: 0, on: false })], [13, n => { n.under = 0; }], [14, (_, __, e) => e('train-horn', { x: 40, z: -30 })], [16, (_, __, e) => e('subway', { x: 2, z: -3 })], [26, (_, __, e) => e('train-doors', { x: 4, z: -5, open: true })]] },
};
const TRAFFIC = ([['bus', -70, -6, 9], ['taxi', -30, -4, 7], ['van', 40, -7, -8], ['lorry', 90, -5, -7], ['hybrid', -110, -6, 11], ['electric', 120, -8, -10], ['single', -150, -5, 9], ['car', -190, -6, 12]] as const).map(([k, x, z, v]) => ({ ...car(k, x, z, v), x0: x, vx0: v }));
 
export const CUES = ['bell', 'kerb', 'hit', 'horn', 'oi', 'trill', 'dooropen', 'doorshut', 'puff', 'pips', 'wings', 'coo', 'siren', 'pub', 'busker', 'pipes', 'throng', 'man', 'woman', 'gull', 'crow', 'dog', 'tower', 'train', 'girder', 'horn2tone', 'tube', 'glass', 'far', 'near', 'drizzle', 'downpour', 'hood', 'awning', 'gutter', 'river', 'weir', 'branches', 'stand', ...ACTS.map(a => 'busk ' + a)];

const lib: Lib = {};
 
export async function fill(lib: Lib, base: string) {
  for (const f of ['road', 'steps', 'calls', 'folk', 'passes', 'rails', 'rare', 'air']) slice(lib, f, await new OfflineAudioContext(1, 1, 32000).decodeAudioData(await (await fetch(`${base}${f}.m4a`)).arrayBuffer()));
  for (const n of [...Object.keys(make), ...[...ACTS, ...MORE].flatMap(a => [0, 1, 2, 3].map(k => `${a} ${k}`))]) { const c = sound(n), b = new AudioBuffer({ length: c[0].length, numberOfChannels: c.length, sampleRate: R }); c.forEach((x, k) => b.copyToChannel(x as Float32Array<ArrayBuffer>, k)); lib[n] = b; }
}
 
export function wav(b: AudioBuffer) { const n = b.length, d = new DataView(new ArrayBuffer(44 + n * 4)), l = b.getChannelData(0), r = b.getChannelData(1), str = (at: number, s: string) => { for (let i = 0; i < s.length; i++) d.setUint8(at + i, s.charCodeAt(i)); }; str(0, 'RIFF'); d.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true); d.setUint32(24, b.sampleRate, true); d.setUint32(28, b.sampleRate * 4, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); str(36, 'data'); d.setUint32(40, n * 4, true); for (let i = 0; i < n; i++) { d.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i])) * 32767, true); d.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i])) * 32767, true); } const u = new Uint8Array(d.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }
export async function render(name: string, base: string) {
  if (!lib.pink) await fill(lib, base);
  const S = SCENES[name], rate = 32000, ac = new OfflineAudioContext(2, S.s * rate, rate), restore = seedDice(rand(7)), missing = new Set<string>(), need = (n: string) => !!lib[n] || (!FILES[n] && missing.add(n), false);
  const calls = (await (await fetch(base + 'recordings.json')).json()).calls, d = desk(ac, lib, need, 0), n = new Now(), heard = new Set<string>(), step = .05, steps = [...S.steps].sort((a, b) => a[0] - b[0]);
  const once = d.mix.once.bind(d.mix); d.mix.once = (...a) => { const s = once(...a); if (s) heard.add(a[0].replace(/\d+$/, '')); return s; };
  d.city.calls = calls; d.mix.volume(.8, 0, .01); n.on = true; n.ear.y = 1.6; S.set?.(n, d); let k = 0;
  const run = (t: number) => {
    n.t = t; n.dt = step; S.each?.(n, d, t); while (k < steps.length && steps[k][0] <= t) steps[k++][1](n, d, (e, o) => d.events[e](o ?? {}, n, t), t); d.frame(n, t);
    for (const [b, v] of Object.entries(d.city.beds)) if (v.level > .02) heard.add(b);
    for (const i of (d.city as any).voices) if (i.it && (i.it.kind === 'busker' || i.it.kind === 'pipes')) heard.add('busk ' + i.it.play);
  };
  run(0); for (let t = step; t < S.s - step; t += step) void ac.suspend(t).then(() => { run(t); void ac.resume(); });
  const out = await ac.startRendering(); restore(); for (const x of d.city.log) heard.add(x.replace(/\d+$/, '')).add(x);
  return { wav: wav(out), heard: [...heard], missing: [...missing] };
}
