import type { Ctx, Feature } from '../../core/types'; import { hire, json } from '../../core/net'; import { settings } from '../../core/settings'; import { GRASS, PATH, PLAZA, SAND, WALK, WATER, WOOD } from '../../core/tile';
import type { Lib } from './mix'; import { R } from './rates'; import { take } from './bytes'; import { Now, type Feel } from './now'; import { LOTS } from './city'; import { HANDS } from './feet'; import { Space, type Places } from './space'; import type { Portraits } from './portraits'; import { FILES, slice } from './cuts'; import { kept } from './kept'; import { desk, type Desk } from './desk'; import { keep, type Ac } from './awake';

const lib: Lib = {}, base = new URL('sound/', document.baseURI).href, now = new Now();
let ctx: Ctx, ac: AudioContext | null = null, d: Desk | null = null, space: Space, places: Places | null = null, portraits: Portraits | null = null, calls: Record<string, number[][]> = {}, volume = .8, silent = true, ready = false, aloud = false, worker: Worker | null = null, stop = 0, spent = 0, frames = 0, worst = 0, readying: Promise<void> | null = null;
const making = new Set<string>(), early: any[] = [], files = new Map<string, Promise<void>>();
 
const FIRST = ['pink', 'hiss', 'spray', 'wind', 'crunch', 'slabs', 'setts', 'planks', 'chain', 'pawl', 'rattle', 'squeal', 'lane', 'canyon', 'row', 'open', 'under'].filter(kept);
 
interface Job { name: string; ok: (c: Float32Array[]) => void; no: (e: unknown) => void }
const jobs: Job[] = []; let job: Job | null = null;
function next() {
  if (job || !jobs.length) return; job = jobs.shift()!; const over = () => { const j = job; job = null; next(); return j; };
  if (!worker) { worker = hire(() => new Worker(new URL('./bake.ts', import.meta.url), { type: 'module' })); worker.onmessage = e => over()?.ok(e.data.c); worker.onerror = e => over()?.no(e.message); }
  worker.postMessage({ name: job.name, id: 0 });
}
function bake(name: string): Promise<AudioBuffer> {
  return new Promise<Float32Array[]>((ok, no) => { const j = { name, ok, no }, k = name.includes(' ') ? jobs.findIndex(q => !q.name.includes(' ')) : -1; if (k < 0) jobs.push(j); else jobs.splice(k, 0, j); next(); })
    .then(c => { const b = new AudioBuffer({ length: c[0].length, numberOfChannels: c.length, sampleRate: R }); c.forEach((x, k) => b.copyToChannel(x as Float32Array<ArrayBuffer>, k)); return b; });
}
 
function unpack(file: string) { let p = files.get(file); if (!p) { p = take(`${base}${file}.m4a`).then(a => new OfflineAudioContext(1, 1, 32000).decodeAudioData(a)).then(b => slice(lib, file, b)); p.catch(e => console.error('sound', file, e)); files.set(file, p); } return p; }
 
function need(n: string) {
  if (!kept(n)) return false; if (lib[n]) return true; if (making.has(n)) return false; const file = FILES[n]; if (file) { void unpack(file); return false; }
  making.add(n); bake(n).then(b => { lib[n] = b; making.delete(n); }, e => { console.error('sound', n, e); setTimeout(() => making.delete(n), 2e4); }); return false;
}
function load() {
  return readying ??= (async () => {
    const cullAnimals = ctx.params.has('mobile');
    const list = json(base + 'places.json').catch(() => null) as Promise<Places | null>, rec = cullAnimals ? Promise.resolve({}) : json(base + 'recordings.json').catch(() => ({})) as Promise<any>, own = json(base + 'portraits.json').catch(() => null) as Promise<Portraits | null>;
    await Promise.all(FIRST.map(n => bake(n).then(b => { lib[n] = b; }))); places = await list; portraits = await own; calls = (await rec).calls ?? {};
    ['town', 'thump', 'bang', 'wall', 'car', 'tree', 'pole', 'tin', 'soft', 'shift', 'push', 'far', 'near', 'tower', 'crow'].forEach(need); portraits?.always?.forEach(([act, , , tune]) => need(`${act} ${tune}`)); void unpack('road'); if (!cullAnimals) void unpack('calls');
  })().catch(e => console.error('sound', e));
}
const hidden = () => document.visibilityState === 'hidden', wake = () => { if (ac) (ac as Ac).rest = false; ac?.resume().catch(() => {}); }, rest = () => { if (ac) (ac as Ac).rest = true; ac?.suspend().catch(() => {}); };
 
function touch() { if (!ac) { const C = window.AudioContext ?? (window as any).webkitAudioContext, T = (window as any).journeyTitle; if (!C) return; ac = (T?.ac ?? new C({ latencyHint: .04 })) as AudioContext; if (T) T.ac = ac; keep(ac); if (!hidden() && !ctx.paused) wake(); void start(); } else if (ac.state !== 'running' && !hidden() && !ctx.paused && volume > .001) wake(); }
async function start() {
  if (!ready || !ac || d) return; await load(); if (d || !ac) return;
  d = desk(ac, lib, need, ctx.quality === 'high' ? 10 : ctx.quality === 'mid' ? 4 : 0, ctx.quality === 'low' ? LOTS.low : LOTS.high);
  const c = d.city, g = ctx.graph as any; c.calls = calls; c.street.data = portraits; if (places) { c.pubs = places.pubs; c.stations = places.stations; c.towers = places.towers; } if (g?.ctl) for (let k = 0; k < g.ctl.length; k++) if (g.ctl[k] === 2) c.signals.push([g.nx[k], g.nz[k]]);
  share(); silent = true; for (const v of early) c.voice(v, ac.currentTime); early.length = 0; if (ctx.foot) setTimeout(() => ['s-walk0', ...HANDS].forEach(need), 12e3);
}
function hush(yes: boolean) { if (!ac || !d || yes === silent) return; silent = yes; clearTimeout(stop); if (yes) { d.mix.volume(0); stop = window.setTimeout(() => { if (silent) rest(); }, 700  ); } else { wake(); d.mix.volume(volume, ac.currentTime, .25); } }
 
let flying = false, down = 1; const share = () => d?.mix.share(settings.city * down, settings.rider);
 
const feelOf = (cls: number, deck: boolean): Feel => deck || cls === WOOD ? 'wood' : cls === PATH ? 'grit' : cls === GRASS || cls === SAND || cls === WATER ? 'soft' : cls === WALK || cls === PLAZA ? 'slabs' : 'tarmac';
 
function listen(n: Now, dt: number, t: number) {
  const r = ctx.ride as any, c = ctx.camera, m = c.matrixWorld.elements, e = n.ear, p = c.position, l = Math.hypot(m[8], m[10]), any = ctx as any, f = ctx.foot, walks = !!f?.on; n.t = t; n.dt = dt; n.on = !ctx.cameraman && (!r.locked || walks); n.afoot = f ? f.mix : 0; n.near = f?.near ? f.near.lying ? 2 : 1 : 0;
  if (l > .05) { e.fx = -m[8] / l; e.fz = -m[10] / l; } const k = Math.min(1, dt * 6), i = 1 / Math.max(dt, .004); let vx = (p.x - e.x) * i, vz = (p.z - e.z) * i; if (vx * vx + vz * vz > 3600) vx = vz = 0; e.vx += (vx - e.vx) * k; e.vz += (vz - e.vz) * k; e.x = p.x; e.y = p.y; e.z = p.z;
  n.x = r.x; n.y = r.y; n.z = r.z; n.speed = r.speed; n.vx = e.vx; n.vz = e.vz; n.gas = r.gas ?? 0; n.brake = r.brake ?? 0; n.bump = r.bump ?? 0; n.kicking = r.kicking ?? 0; n.cls = r.cls; n.deck = r.deck;
  n.cadence = r.cadence ?? n.gas * Math.min(95, Math.abs(r.speed) * 14); n.coasting = r.coasting ?? (n.gas < .05 && Math.abs(r.speed) > .5); n.feel = r.feel ?? feelOf(r.cls, r.deck); n.rough = r.rough ?? 0; n.squeal = r.squeal ?? Math.max(0, n.brake - .7) * 2;
  if (walks) { n.gas = n.brake = n.bump = n.kicking = 0; n.cls = f!.cls; n.deck = f!.deck; }
  const sky = any.weather; n.rain = sky?.rain ?? any.rain ?? 0; n.wet = Math.max(sky?.wet ?? 0, r.wet ?? 0, n.rain); n.hour = any.hour ?? 16.5; n.night = any.night ?? 0; n.cars = any.traffic?.cars ?? null; n.people = any.crowd?.people ?? null;
  space.look(n, dt);
}
 
const EVENTS = ['bell', 'hit', 'kerb', 'jolt', 'gear', 'pedal', 'honk', 'ring', 'shout', 'crow', 'gullcall', 'thunder', 'flutter', 'crunch', 'doors', 'train-doors', 'air-brake', 'beeper', 'train', 'train-horn', 'subway', 'siren', 'step', 'jump', 'landed', 'stand', 'foot', 'phone'];
export const feature: Feature & Record<string, any> = {
  name: 'sound',
  init(c) {
    ctx = c; space = new Space(c, () => places); for (const e of ['keydown', 'pointerdown', 'pointerup', 'touchend']) addEventListener(e, touch, { passive: true }); {   const T = (window as any).journeyTitle; if (T && !T.none ? T.ac : (navigator as any).userActivation?.hasBeenActive) touch(); }
    document.addEventListener('visibilitychange', () => { if (hidden()) hush(true); });
    c.on('volume', (v: number) => { volume = Math.min(1, Math.max(0, Number(v) || 0)); if (d && !silent) d.mix.volume(volume); }); c.on('set', (n: string) => { if (n === 'city' || n === 'rider') share(); }); c.on('aloud', (v: boolean) => { aloud = v; }); const begin = () => { if (ready) return; ready = true; setTimeout(() => { void load(); if (ac) void start(); }, 300); };
    if (!c.params.has('streetStart')) c.on('ready', begin);
    // The flight has its own music and wind. Decode street sounds later on phones.
    if (!c.params.has('mobile') || !c.params.has('cityOnly')) c.on('start', begin);
    c.on('journey', (s: string) => { flying = s === 'fly'; if (s === 'ride') begin(); });
    c.input.press('KeyB', () => { if (ctx.paused || ctx.cameraman || ctx.ride.locked || ctx.foot?.on) return; c.emit('bell', { x: ctx.ride.x, z: ctx.ride.z, yaw: ctx.ride.yaw }); });
    for (const name of EVENTS) c.on(name, o => { if (d && ac && !silent && !flying) d.events[name](o ?? {}, now, ac.currentTime); });       
    c.on('voice', v => { if (d && ac) d.events.voice(v, now, ac.currentTime); else if (v && early.length < 64) early.push({ ...v }); });
    const api = {   cost: () => ({ avg: spent / (frames || 1), worst, frames, state: ac?.state ?? 'none', silent, voices: d?.mix.strips ?? 0, at: d?.mix.busy ?? null, busy: d?.city.busy() ?? null, have: Object.keys(lib).length }), now, lib,   desk: () => d }; Object.assign(feature, { api });
    const hook = () => { const s = (window as any).scoot; if (s) s.sound = api; else setTimeout(hook, 50); }; hook();
  },
  frame(dt) {
    if (!d || !ac) return; if (hidden() || ctx.paused && !aloud || volume < .001) { hush(true);   return; } hush(false); d.mix.sleep(flying); if (flying) { down = .1; return; } const want = 1; if (down !== want) { down += Math.max(-dt / 3, Math.min(dt / 12, want - down)); d.city.tunes = Math.max(0, (down - .75) / .25); share(); } if (ctx.paused || ac.state !== 'running') return;
    const a = performance.now(), t = ac.currentTime; listen(now, dt, t); d.frame(now, t); const b = performance.now() - a; spent += b; frames++; if (b > worst) worst = b;
  }
};
