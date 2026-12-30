import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl';
import type { Ctx, Feature } from '../../core/types'; import { runs, Unseen } from '../../core/unseen'; import { uniform } from '../../core/uniform'; import { tier } from '../../core/tiers';
import { W as SOAK, weather } from '../weather/state'; import { soaked } from '../weather/soak'; import { mirror } from '../weather/mirror';
import { air, airs, sunAt, SW, SH, type Air, type V3 } from './air'; import { noise } from './noise'; import { SunShadow } from './shadow'; import { Veil, TUNE } from './veil'; import { Dome } from './dome'; import { Clouds, SKY } from './clouds'; import { Cast, CAST } from './cast'; import { chain, crisp, develop, dusk, EYE, LOOK, type Chain } from './film'; import { Lamps } from './lamps'; import { FIRST, mood, MOODS } from './moods'; import { Spill } from './spill'; import { THIN } from '../../core/thin';
const { positionWorld } = TSL as any;

const HOUR = MOODS[FIRST].hour, SHEEN = 1.3;
 
const DAY = { key: 11.5, follow: .58, gain: 1.7,   open: 1.45, sky: .1, pale: .12, shade: 1.4, grey: 1.4, haze: .5, halo: .4, noon: [1.12, 1, .82] as V3, warm: [1.28, 1, .64] as V3, ease: .13,   blaze: 1.35,   gold: .45, depth: 1 };
 
const DECK = { thin: .62, thick: .28, tint: [.965, 1, 1.04] as V3 };
 
const NIGHT = { dark: [.0036, .008, .024] as V3, low: [.008, .015, .038] as V3, town: [.026, .0225, .021] as V3, dim: [.019, .03, .058] as V3, moon: .08, mirror: 1, street: new THREE.Vector3(.0125, .0102, .0072) };

const lum = (v: ArrayLike<number>) => v[0] * .2126 + v[1] * .7152 + v[2] * .0722, clip = (v: number) => Math.max(0, Math.min(1, v)), step = (a: number, b: number, v: number) => { const t = clip((v - a) / (b - a)); return t * t * (3 - 2 * t); };
type C = Ctx & { moods: typeof MOODS; u: any; night: number; hour: number; weather: typeof weather };
const ONE = new THREE.Vector3(1, 1, 1); let ctx: C, lamps: Lamps, unseen: Unseen, sun: THREE.DirectionalLight, shade: SunShadow, veil: Veil, dome: Dome, heaps: Clouds | null = null, cast: Cast | null = null, spill: Spill | null = null, film: Chain | null = null, sky: Air;
let want = HOUR, now = -1, from = HOUR, blend = 1, stale = 0, ref = 0, told = -1, toldNight = -1; const s3: V3 = [0, 0, 0], moon = new THREE.Vector3(), key = new THREE.Vector3(), tint: V3 = [1, 1, 1];
 
const brightness = (sun: ArrayLike<number>, flat: ArrayLike<number>, y: number) => lum(sun) * Math.max(.12, Math.min(1, y * 1.1 + .25)) * .8 + lum(flat) * 1.6;

 
function set(h: number, ready?: Air, mirrors = true) {
  now = ctx.hour = ((h % 24) + 24) % 24; sunAt(now, s3); ctx.sun.dir.set(...s3); ctx.u.sunDir.value.copy(ctx.sun.dir); sky = ready ?? air(s3, sky); if (!ref) { const y = sunAt(HOUR), a = air(y); ref = brightness(a.sun, a.flat, y[1]); }
  const tw = step(.03, -.09, s3[1]); tint[0] = 1 - .76 * tw; tint[1] = 1 - .12 * tw; tint[2] = 1 + .62 * tw;  
  const d = veil.sky.image.data as Uint16Array, hf = THREE.DataUtils.toHalfFloat, t = sky.sky, o = 1 - DAY.sky; for (let k = 0; k < SW * SH * 4; k += 4) { const l = (t[k] * .2126 + t[k + 1] * .7152 + t[k + 2] * .0722) * 1.12 * DAY.sky; for (let c = 0; c < 3; c++) d[k + c] = hf((t[k + c] * o + l) * tint[c]); d[k + 3] = hf(t[k + 3]); } veil.sky.needsUpdate = true;
  dress(mirrors); if (!ready || Math.abs(now - told) > .1 || Math.abs(ctx.night - toldNight) > .02) { told = now; toldNight = ctx.night; ctx.emit('light', { hour: now, night: ctx.night }); }
}
 
function dress(mirrors: boolean) {
  const S = ctx.sun.dir, w = weather.now, v = veil, u = ctx.u, whole = step(.5, .95, w.deck)  , low = 1 - step(.1, .3, S.y), gap = w.gap * low, dark = step(.035, -.13, S.y), tall = step(.2, .55, S.y);
   
  const night = ctx.night = step(.03 + whole * (.02 + .34 * w.gloom), -.11, S.y); u.night.value = dusk.value = mirror.dark.value = night;
   
  const clear: V3 = [0, 0, 0], grey: V3 = [0, 0, 0], share = DECK.thin + (DECK.thick - DECK.thin) * w.gloom, up = Math.max(S.y, 0), f = sky.flat, all = (lum(f) + lum(sky.sun) * up * .75) * share, soft = lum(f) * 1.12 * DAY.pale;
  for (let c = 0; c < 3; c++) { clear[c] = f[c] * (1 - DAY.pale) + soft; grey[c] = all * DECK.tint[c]; }
  const through = 1 - whole * (1 - gap * .6), under = [0, 1, 2].map(c => clear[c] + (grey[c] - clear[c]) * whole), lit = brightness(sky.sun.map(c => c * (1 - whole)), under, S.y), g = DAY.key * (1 - DAY.ease * tall) * Math.pow(ref / Math.max(lit, ref * 2e-4), DAY.follow) * (1 - .35 * step(-.06, -.2, S.y)), free = (1 - whole) * step(0, .06, S.y), G = g * (DAY.gain + (DAY.open - DAY.gain) * free); dome.blue.value = .5 + .28 * free;
   
  moon.set(.52, .62, .45).normalize(); const m = step(-.06, -.16, S.y); key.copy(m > 0 ? moon : S); if (m <= 0 && key.y < .012) { key.y = .012; key.normalize(); }
  if (m > 0) { sun.color.setRGB(.6, .74, 1); sun.intensity = NIGHT.moon * m * (1 - whole * .9); } else { const t = Math.max(...sky.sun, 1e-6), W = (i: number) => DAY.warm[i] + (DAY.noon[i] - DAY.warm[i]) * tall; sun.color.setRGB(sky.sun[0] / t * W(0), sky.sun[1] / t * W(1), sky.sun[2] / t * W(2)); {   const C = sun.color, k = .4 * (1 - tall) * low, l = lum([C.r, C.g, C.b]); C.setRGB(C.r + (l - C.r) * k, C.g + (l - C.g) * k, C.b + (l - C.b) * k); } sun.intensity = t * g * step(-.012, .012, S.y) * through * (1 + DAY.blaze * (1 - step(.12, .3, S.y))); }
  sun.position.copy(key).multiplyScalar(500); sun.target.position.set(0, 0, 0); sun.updateMatrixWorld(); dome.moon.value.copy(moon); v.keyDir.value.copy(key);
  const q = sun.intensity; v.sun.value.set(sun.color.r * q, sun.color.g * q, sun.color.b * q); {   const tw = step(.01, -.06, S.y), l = lum(sky.high), o = .6 + .32 * tw, c = (i: number, b: number) => (sky.high[i] * (1 - o) + l * o) * (1 + b * tw);   v.high.value.set(c(0, -.62), c(1, -.04), c(2, .6)); } v.high.value.multiplyScalar(g).addScaledVector(v.sun.value, m); v.glow.value.set(...sky.glow).lerp(ONE, .4); v.gain.value = G; v.night.value = dark;
  const D = NIGHT.dim, glow = 1 + w.deck * .8  ; v.flat.value.set(under[0] * tint[0] * G + D[0] * dark * glow, under[1] * tint[1] * G + D[1] * dark * glow, under[2] * tint[2] * G + D[2] * dark * glow); v.dark.value.set(...NIGHT.dark).multiplyScalar(dark * (1 - whole * .6)); v.low.value.set(...NIGHT.low).multiplyScalar(dark); v.town.value.set(...NIGHT.town).multiplyScalar(dark * glow);
  v.rim.value.set(grey[0] * tint[0], grey[1] * tint[1], grey[2] * tint[2], 0).multiplyScalar(G * .32); v.rim.value.w = step(.25, .95, w.deck); v.gap.value = gap; v.hazy.value = DAY.haze; v.halo.value = DAY.halo; v.gold.value = DAY.gold * step(.02, .06, S.y) * (1 - .55 * tall) * (1 - night) * (1 - .5 * w.deck); v.depth.value = DAY.depth * (1 - night); v.murk.value = w.murk;   lamps.sheen.value = SHEEN * (1 - .8 * weather.wet); v.mist.value = w.mist;
   
  v.river.value = Math.max(w.mist * w.mist * .8, step(6, 8, now) * (1 - step(9.6, 11.2, now)) * .8 * (1 - clip(w.rain * 3)) * (1 - clip(w.wind - .9)));
  dome.deck.value = w.deck; dome.high.value = w.high; if (heaps) { const T = heaps.told; T.deck = w.deck; T.gloom = w.gloom; T.gap = gap; T.cover = SKY.cover + w.heaps; } if (cast) cast.most = 1 - gap * .85;
  const e = v.sun.value, y = Math.max(0, key.y), F = v.flat.value; dome.ground.value.set((e.x * y * .55 + F.x * .8) * .15 / Math.PI, (e.y * y * .55 + F.y * .8) * .15 / Math.PI, (e.z * y * .55 + F.z * .8) * .148 / Math.PI).addScaledVector(NIGHT.street, night);
  u.sunColor.value.copy(e); u.skyColor.value.copy(F); const fill = DAY.shade + (DAY.grey - DAY.shade) * whole; (ctx.scene as any).environmentIntensity = v.fill.value = (fill + (NIGHT.mirror - fill) * dark) * (1 + .7 * step(.01, -.05, S.y) * (1 - dark)); if (mirrors) reflect();
}
function reflect() { try { ctx.scene.environment = dome.capture(); } catch (e) { if (!stale++) console.error('light: no reflections', e); } }

 
const STEP = .012; let pace = STEP, goal = -1, work: Generator<void, Air> | null = null, due = 0, spare: Air | undefined, turns = 0;
function glide() {
  if (!work) { let d = goal - now; if (d < -12) d += 24; if (d < .0025) return; due = now + Math.min(d, pace); work = airs(sunAt(due), spare); }
  const far = ((goal - now) % 24 + 24) % 24; for (let k = far > pace * 3 ? 28 : far > pace ? 8 : 3; k > 0; k--) { const r = work.next(); if (r.done) { work = null; spare = sky; set(due, r.value, ++turns % 6 === 0); return; } }
}
  const WIND = new THREE.Vector2(...SKY.from as [number, number]); let since = 0, seen = 0, stirred = false;
function sail(dt: number) {
  const w = weather.now.wind, was = weather.turning || stirred; weather.step(dt); WIND.x -= dt * 9 * w; WIND.y += dt * 4 * w; veil.drift.value.x += dt * TUNE.drift[0] * w; veil.drift.value.y += dt * TUNE.drift[1] * w; dome.wind.value.set(-ctx.time * 14, ctx.time * 5);
  if (was) { since += dt; seen += dt; stirred = weather.turning; if (since > .1 || !stirred) { since = 0; const r = seen > 1.5 || !stirred; if (r) seen = 0; dress(r); } }
}

export const feature: Feature = {
  name: 'light', async init(c) {
    ctx = c as C; const { scene, params, quality } = c, r = c.renderer as any, u = c.u as any, low = quality === 'low', plain = low || params.get('heaps') === '0'; u.night = uniform(0); u.sunColor = uniform(new THREE.Vector3(4, 3.5, 3)); u.skyColor = uniform(new THREE.Vector3(.3, .4, .6)); Object.assign(u, SOAK); ctx.night = 0;
    ctx.weather = weather; const asked = mood(params.get('mood')); ctx.moods = MOODS; weather.begin(params.get('weather') ?? asked?.weather ?? null, params.has('shot')); c.on('mood', (k: any) => { const m = mood(String(k?.mood ?? k)); if (m) { c.emit('weather', { kind: m.weather, now: true }); c.emit('daytime', { hour: m.hour, now: true }); } }); weather.told = kind => c.emit('weather-now', { kind, auto: weather.auto }); c.on('weather', (k: any) => { const at = !!k?.now; if (!weather.set(String(k?.kind ?? k), at)) return; stirred = true; if (at) { set(now); heaps?.anew(); } });
    const N = noise(low ? 256 : 512, !plain); veil = new Veil(u.sunDir, N.grain); soaked(c, veil);  
     
    if (r.reversedDepthBuffer === false && !r.backend.isWebGLBackend) { r.reversedDepthBuffer = true; if (r.backend.parameters) r.backend.parameters.reversedDepthBuffer = true; }
    r.drawingPipeline = unseen = (c as any).unseen = new Unseen(c); runs(r); if (params.has('only') || params.has('skip') || params.get('unseen') === '0') unseen.on = false;
    develop(r); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    heaps = plain ? null : new Clouds(veil, r, quality, N.space); if (heaps && params.get('cast') !== '0') { cast = new Cast(heaps, r); veil.cast = cast.through; } dome = new Dome(veil, r, heaps); if (heaps) heaps.ready = reflect; c.wait(N.flat.then(() => { if (plain) reflect(); })); scene.add(dome.mesh); if (params.get('fog') === '0') veil.thick.value = 0;
    sun = new THREE.DirectionalLight(0xffffff, 1); sun.name = 'sun'; sun.castShadow = true; shade = new SunShadow(sun, c, quality); sun.shadow.shadowNode = shade as any; (sun as any).colorNode = u.sunColor.mul(cast ? veil.sunIn(positionWorld).mul(cast.through(positionWorld)) : veil.sunIn(positionWorld)); scene.add(sun, sun.target); lamps = new Lamps(c, u.night); if (!low && params.get('thin') !== '0') THIN.from = lamps.thin; spill = params.get('spill') === '0' ? null : new Spill(); lamps.spill = spill; if (params.get('lamps') !== '0') { scene.add(lamps.light); veil.lit = lamps.haze; if (!low && params.get('shafts') !== '0') veil.shafts = lamps.shafts; }
    const sharp = () => { const s = (c as any).share ?? 1; crisp.value = s > .99 ? 0 : Math.min(.9, .25 + (1 - s) * 1.5); }; sharp(); c.on('share', sharp); c.on('quality', () => { shade.tune(c.quality); const k = post(); if (k !== made) passes(); }); scene.fogNode = veil.fog(c.params.has('cityOnly') ? c.index : undefined) as any; scene.fog = null; scene.background = null; r.setClearColor(0x8f9aa4, 1);
    c.on('daytime', (h: any) => { const t = Number(typeof h === 'object' ? h.hour : h); if (!Number.isFinite(t)) return; if (h?.glide) { goal = t % 24; pace = Math.max(STEP, Number(h.glide === true ? 0 : h.glide)); return; } goal = -1; work = null; want = t; from = now; blend = params.has('shot') || h?.now ? 1 : 0; if (blend) set(t); });
    want = Number(params.get('hour') ?? asked?.hour ?? HOUR); if (!Number.isFinite(want)) want = HOUR; set(want, undefined, false); passes(); Object.assign(feature, { set, dress, NIGHT, DAY, DECK, veil, dome, shade, sun, lamps, EYE, LOOK, TUNE, SKY, CAST, passes, unseen, weather, get heaps() { return heaps; }, get cast() { return cast; }, get film() { return film; } }); await c.rest(); reflect();
  },
  tile(t) { return spill?.tile(t); },
  frame(dt) {
    lamps.frame(ctx.camera); if (!ctx.paused) sail(dt);
    if (blend < 1) { blend = Math.min(1, blend + dt / 2.2); const k = blend * blend * (3 - 2 * blend); let d = want - from; if (d > 12) d -= 24; if (d < -12) d += 24; set(from + d * k); } else if (goal >= 0) glide();
    if (heaps) try { heaps.frame(ctx.camera.position.x, ctx.camera.position.z, WIND); } catch (e) { console.error('light: no clouds', e); heaps = null; cast?.end(); } if (cast && heaps) cast.frame(dt, ctx.camera.position.x, ctx.camera.position.z, WIND, ctx.sun.dir.y, veil.keyDir.value);
  }
};
let made = '', falls = 0; const post = () => { const q = tier(ctx); return `${q.bloom} ${q.ao}`; };
 
function passes(o: any = {}) {
  film?.dispose(); film = null; made = post(); const { params } = ctx, q = tier(ctx), r = ctx.renderer as any, on = params.get('post') !== '0' && o.post !== false, plain = () => r.render(ctx.scene, ctx.camera); let bad = false;
  if (on) try { film = chain(ctx, { bloom: q.bloom && params.get('bloom') !== '0' && o.bloom !== false, ao: q.ao && params.get('ao') !== '0' && o.ao !== false, cheap: !q.ao && params.get('bloom') !== 'full', eye: params.get('eyes') !== '0' && o.eye !== false }); } catch (e) { console.error('light: no passes', e); film = null; }
  mirror.from(ctx, on ? film?.picture ?? null : null); ctx.render = () => { unseen.look(); ctx.emit('look'); shade.draw(key); if (!film || bad) return plain(); try { film.render(); mirror.take(); (ctx as any).ink?.(film);   } catch (e) { bad = true; mirror.from(ctx, null); console.error('light: passes failed, drawing plainly', e); r.setRenderTarget(null); plain(); if (falls++ < 3) setTimeout(() => passes(o), 1500);   } };
}
