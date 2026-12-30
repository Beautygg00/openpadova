import './style.css';
import { put as keep, settings } from '../../core/settings';
import type { Ctx, Feature } from '../../core/types';
import { Air } from './air';
import { Ink } from './ink';
import { cap } from './caps';
import { Done } from './done';
import { Carto, elsewhere } from './carto';
import { Flight, HOLD, Roofs, eyes, near, poseOf, setPose, type Key, type Pose, type Round } from './flight';
import { smooth } from './lift';
import { Hud, afoot, el, facing } from './hud';
import { BigMap, type Pick } from './map';
import { landing, opening } from './opening'; import { across, grandest } from './ways'; import { flight as TOWN } from '../../../places/here.ts';
import { Panel, type Tab } from './panel';
import { Photo } from './photo';
import { Places } from './places';
import { Search } from './search';
import { weather } from '../weather/state';
import { behind, settle, stand, type Stand } from './spots';
import { Touch, finger, lens } from './touch'; import './phone.css';
type State = 'title' | 'fly' | 'ride' | 'panel' | 'drop' | 'photo' |   'turn';

interface Title { movie?: boolean; resume?: boolean; mode?: 'cycle' | 'pigeon';   fly?(t: number, T?: number, name?: string, cut?: boolean): void;   ready?(): void; progress(p: number): void; reveal(): void; leave(quick?: boolean): void;   up?: boolean; tilt?(): boolean; wide?(): void; loud?(): void; turned?: ((up: boolean) => void) | null; none?: boolean; pressed: number; ac: AudioContext | null }
const page = window as any, title = () => page.journeyTitle as Title | undefined, asked = new URLSearchParams(location.search);

const plain = ['shot', 'at', 'll'].some(k => asked.has(k)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!page.journeyTitle && !plain) { const s = document.createElement('script'); s.src = new URL('journey/early.js', document.baseURI).href; document.head.append(s); }

for (const [name, file, more] of [['Archivo', 'archivo', { weight: '400 800', stretch: '75% 125%' }]] as const) if (![...document.fonts].some(f => f.family.includes(name))) { const f = new FontFace(name, `url(${new URL(`journey/${file}.woff2`, document.baseURI).href})`, more); document.fonts.add(f); f.load().catch(e => console.error('journey: no typeface', e)); }


const DAY = [[0, 17.2], [300, 17.8], [560, 18.5], [860, 19.6], [1100, 21.8], [1220, 27], [1340, 30.4], [1540, 31.6], [1780, 33.2], [2100, 36.4], [2400, 39], [2640, 40.6], [2760, 41.2]], ROUND = DAY[DAY.length - 1][0];
const between = (t: number[][], s: number, from: 0 | 1, to: 0 | 1) => { let k = 1; while (k < t.length - 1 && t[k][from] < s) k++; const a = t[k - 1], b = t[k]; return a[to] + (b[to] - a[to]) * Math.min(1, Math.max(0, (s - a[from]) / (b[from] - a[from]))); };

let ctx: Ctx, root: HTMLElement, fog: HTMLElement, state: State = 'title', carto: Carto, places: Places, hud: Hud, map: BigMap, panel: Panel, photo: Photo, touch: Touch, roofs: Roofs | null = null, round: Round | null = null, flight: Flight | null = null;

let place: Stand, focus: { x: number; z: number } | null = null, grounded = false;

let clock = -1, mine = false;
  let quiet = false;   let bound = false, walks = false, steady = 0;
let told: Pick | null = null; const air = new Air(), was = { x: 0, y: 0, z: 0, v: 0 }, head = () => (ctx as any).eyes as { yaw: number; tilt: number; third: boolean }, top = () => roofs ??= new Roofs(ctx);


let sent = plain ? '' : asked.get('place') ?? '', found = !sent;

function standing() { const r = ctx.ride; let k = 0; while (k < 8 && ctx.world.settled(r.x, r.z, 50 + 35 * k)) k++; return .97 * k / 8; }
let counts = plain && !asked.has('shot');

function go(s: State) {
  if ((s === 'ride' || s === 'fly') && !quiet && title()?.tilt?.()) { left = s; s = 'turn'; hold(); } state = s; if (s !== 'ride') touch.release(); root.classList.toggle('ride', s === 'ride' && !quiet); root.classList.toggle('fly', s === 'fly' && !quiet); ctx.input.enabled = s === 'ride';
  if (s === 'ride') setTimeout(() => { if (!caught) loose(); }, 700); else { hud.said('mouse'); if (document.pointerLockElement) document.exitPointerLock(); ctx.input.keys.clear(); }
  ctx.paused = s === 'panel' && panel.tab !== 'map' || s === 'photo' || s === 'turn';   ctx.emit('journey', s === 'panel' ? panel.tab === 'map' ? 'map' : 'pause' : s);
}


  let left: 'ride' | 'fly' = 'ride', mover: Ctx['cameraman'] = null; const wait_ = () => {};
function hold() { if (ctx.cameraman && ctx.cameraman !== wait_) { mover = ctx.cameraman; ctx.cameraman = wait_; } rest(true); }
  function rest(on: boolean) { const a = title()?.ac as (AudioContext & { rest?: boolean }) | null | undefined; if (!a || on && left !== 'fly') return; a.rest = on; void (on ? a.suspend() : a.resume()).catch(() => {}); }
function turned(up: boolean) {
  if (up) { if (state === 'ride' || state === 'fly') go(state); return; }

  if (state === 'turn') setTimeout(() => { if (state !== 'turn' || title()?.up) return; if (ctx.cameraman === wait_) ctx.cameraman = mover; mover = null; rest(false); go(left); }, 800);
}


function hour(h: number, how: object) { mine = true; ctx.emit('daytime', { hour: h % 24, ...how }); mine = false; }
const day = { get: () => clock >= 0, set: (on: boolean) => { let h = (ctx as any).hour ?? DAY[0][1]; if (h < DAY[0][1]) h += 24; clock = on ? between(DAY, h, 1, 0) : -1; keep('day', on); } };


let thin = 0; function clear() {
  const p = ctx.camera.position, y = p.y - Math.max(0, ctx.world.height(p.x, p.z)), k = ctx.cameraman ? Math.max(smooth(170, 520, y), smooth(.55, .95, map.lift.u) * .85, state === 'fly' ? smooth(20, 80, y) * .5 : 0) : 0; if (!k && !thin) return; const l = features().light, v = l?.veil; if (!v) return; spare(l.shade); thin = k; const fog = asked.get('fog') === '0' ? 0 : 1; v.thick.value = fog * (1 - .94 * k); v.hazy.value = l.DAY.haze * (1 - .8 * k);
}

function spare(shade: any) {
  if (!shade?.draw || shade.spared) return; shade.spared = true; const draw = shade.draw.bind(shade), at = { x: 1e9, y: 0, z: 0 }; let due = 0, last = 0;
  shade.draw = (dir: unknown) => { const p = ctx.camera.position, now = performance.now(); if (!ctx.cameraman || !map.lift.flat) { at.x = 1e9; draw(dir); return; } if (Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) > p.y * .14 || now - last > 5000) { Object.assign(at, { x: p.x, y: p.y, z: p.z }); last = now; due = 4; } if (due > 0) { due--; draw(dir); } };
}
const features = () => (sky ??= Object.fromEntries((page.scoot?.features ?? []).map((f: any) => [f.name, f]))); let sky: any = null;



function hear(dt: number) { const p = ctx.camera.position; if (dt > 0) { const v = Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z) / dt; if (v < 1500) was.v += (v - was.v) * Math.min(1, dt * 9); } was.x = p.x; was.y = p.y; was.z = p.z; air.fly(was.v, p.y - Math.max(0, ctx.world.height(p.x, p.z))); }

function put(p: Stand, look?: number, top?: number) { place = p; ctx.ride.put(p.x, p.z, p.yaw); ctx.ride.lean = ctx.ride.pitch = 0; up.by = top === undefined ? 0 : Math.max(0, (top + 1.5 - ctx.camera.fov / 2) * Math.PI / 180 + .12); up.t = 0; head().tilt = up.tilt = -.12 + up.by; head().yaw = look === undefined ? 0 : Math.max(-1.25, Math.min(1.25, near(look, p.yaw) - p.yaw)); up.yaw = head().yaw; grounded = false; }

const up = { by: 0, t: 0, tilt: 0, yaw: 0 };
function level(dt: number) {
  if (!up.by) return; const h = head(), foot = ctx.foot?.on ? ctx.foot.look : null; if (foot && !up.t) up.tilt = foot.pitch;
  const now = foot ? foot.pitch : h.tilt; if (!up.t && !foot && now === up.tilt && h.yaw === up.yaw && Math.abs(ctx.ride.speed) < .15) return;
  const left = Math.max(0, up.by + Math.min(0, now - up.tilt)), a = smooth(0, 1, up.t); up.t = Math.min(1, up.t + dt / 1.3); up.by = up.t >= 1 ? 0 : left * (1 - smooth(0, 1, up.t)) / (1 - a); up.tilt = now - left + up.by; if (foot) foot.pitch = up.tilt; else h.tilt = up.tilt;
}
  const NEAR_BY = 220;

function ready() {
  const c = ctx as any, ok = c.here && ctx.world.settled(place.x, place.z, NEAR_BY); if (ok && !grounded) { const y = head().yaw; place = settle(ctx, place); ctx.ride.put(place.x, place.z, place.yaw); head().yaw = y; grounded = true; ctx.emit('street'); }
  c.hurry = !ok && !!flight; return ok && grounded;
}

function fly(v0?: [number, number, number]) { const w = across(ctx, top(), () => place, poseOf(ctx), v0); flight = new Flight(ctx, { ...w, ready, done: ride }); if (w.high) focus = place; pilot(w.total); }

type TownHold = NonNullable<(typeof TOWN.TOUR)[number][5]>;
let ink: Ink | null = null;
const tourHolds = TOWN.TOUR.flatMap(p => p[5] ? [p[5]] : []);

function prime(first: number, count: number) {
  (ctx as any).keepNear?.(tourHolds.slice(first, first + count).flatMap(h => h.of));
}
const primed = () => !asked.has('cityOnly') || (ctx as any).nearReady?.() !== false;

function pilot(T: number, marks: number[] = [], holds: TownHold[] = []) {
  air.begin(settings.volume, T, marks); let held = -1, until = 0, released = -1;
  ctx.cameraman = dt => {
    if (!focus && flight && flight.t > T * .2) focus = place; const f = flight;
    if (f) {
      f.frame(dt); if (flight === f) lookAhead(f.t); air.at(f.clock);
      if (flight === f && holds.length) {
        const s = f.shot;
        if (s && s.k !== held) {
          held = s.k; until = f.clock + 3.2; ink?.show({ look: holds[held].page, ...holds[held] });
          if (asked.has('cityOnly') && finger.phone) prime(held, 2);
        } else if (!s && held > released && asked.has('cityOnly') && finger.phone) {
          released = held; prime(held + 1, 1);
        }
        if (ink) ink.amount = s?.on ?? 0; (ctx as any).tempo = f.tempo;
        title()?.fly?.(f.clock, T, f.clock < until ? holds[held].name : '', !!s);
      }
    }
    hear(dt);
  };
}

function unhold() { (ctx as any).keepNear?.([]); (ctx as any).tempo = 1; if (ink) ink.amount = 0; }

const LONGEST = 90000;
const mobileTour = asked.has('mobile') && asked.has('cityOnly');
let upcoming: Key[] = [], nextLook = 0;
function lookAhead(time: number) {
  if (!mobileTour || time < nextLook) return;
  nextLook = time + .55;
  const path = upcoming.filter((key, i) => key.t >= time - 1 && (!i || upcoming[i - 1].t < time + 4.5));
  const visible = [ctx.camera.position, ...path];
  ctx.world.along(visible.map(p => [p.x,p.z]), 205);
  ctx.world.ahead(visible);
}

function path() {
  const city = asked.has('cityOnly');
  if (!mobileTour) ctx.world.along([[TOWN.LINE[1][0], TOWN.LINE[1][1]], ...TOWN.TOUR.map(p => [p[0], p[1]] as const), [place.x, place.z]],
    city && !finger.on ? 490 : 210, city && !finger.on ? 250 : 0);
  if (city && tourHolds.length) {
    if (mobileTour) {
      // The landing already stays resident. Stream a moving section of the
      // flight instead of holding every street along the full route.
      const first = TOWN.TOUR.slice(0, 3).map(([x,z])=>({x,z}));
      ctx.world.along(first.map(p => [p.x,p.z]), 205);
      ctx.world.ahead(first);
    }
    prime(0, finger.phone ? 1 : tourHolds.length);
    ink ??= new Ink(ctx);
  }
}

function grand(v0: [number, number, number]) {
  path(); const w = grandest(ctx, top(), () => place, poseOf(ctx), v0), t0 = performance.now();


  if (mobileTour) { upcoming = w.way; nextLook = 0; lookAhead(0); }
  const framing = asked.has('cityOnly') ? Math.min(1, Math.tan(ctx.camera.fov * Math.PI / 360) / Math.tan(68 * Math.PI / 360)) : 1;
  const holds: TownHold[] = [], stops: { t: number; zoom: number }[] = []; TOWN.TOUR.forEach((p, k) => { if (p[5]) { holds.push(p[5]); stops.push({ t: w.way[k].t, zoom: p[5].zoom * framing }); } });
  if (holds.length) ink ??= new Ink(ctx);
  if (!asked.has('cityOnly')) (ctx as any).keepNear?.(holds.flatMap(h => h.of));
  flight = new Flight(ctx, { ...w, stops, done: ride,   ready: () => ready() && (mobileTour || ctx.world.laid >= 1 || performance.now() - t0 > LONGEST) });
  pilot(w.total + stops.length * HOLD.adds, stops.map((q, k) => q.t + k * HOLD.adds), holds);
}

function ride() { if (sent) { sent = ''; title()?.progress(1); title()?.leave(true); } title()?.fly?.(-1); unhold(); ctx.world.along(); ctx.cameraman = null; if (ctx.camera.zoom !== 1) { ctx.camera.zoom = 1; ctx.camera.updateProjectionMatrix(); } focus = null; flight = round = null; (ctx as any).hurry = false; ctx.ride.locked = false; go('ride'); hud.size(); setTimeout(tell, 500); air.land(); air.rest(() => page.scoot?.sound?.desk?.()?.mix.loud > -42);   }

function cut(then?: () => void) {
  fog.classList.add('on'); unhold(); air.hold(settings.volume); const t0 = performance.now(); let clear = 0;
  setTimeout(() => { const c = ctx as any; c.curtain = true; then?.(); flight = round = null; ctx.cameraman = () => { const ok = ready() || c.here && performance.now() - t0 > 20000; eyes(ctx); if (ok && ++clear > 4) { c.curtain = false; fog.classList.remove('on'); ride(); } }; }, 460);
}



// The phone film ends at this same spot. Only prepare the playable street,
// without a second camera, the airborne tiles or the landmark render passes.
function waitOnStreet(T: Title) {
  const c = ctx as any;
  go('title');
  c.eyes.third = true;
  c.curtain = false;
  let frames = 0;
  ctx.cameraman = () => {
    eyes(ctx);
    if (!ready() || ++frames < 5) return;
    if (!T.pressed && !T.resume) { T.ready?.(); return; }
    if (T.movie) return;
    c.emit('start');
    c.titled = false;
    T.leave(true);
    ride();
  };
}

function wait() {
  const gate = title();
  if (gate && asked.has('streetStart') && asked.has('cityOnly')) return waitOnStreet(gate);
  const c = ctx as any, T = title(), t0 = performance.now(); let shown = false, over = 0, laying = false, pressed = 0, since = 0, calmly = 0, sure = false, /** Laid but still without trees since then: a slow machine does not wait for them. */ bare = 0; const short = () => calm || T?.resume || !!sent || (asked.has('mobile') && !mobileTour); c.curtain = false; round = opening(ctx, top(), place); setPose(ctx, round.at(0)); go('title');
  ctx.cameraman = dt => {
    if (state !== 'title') return; steady = c.flyable && c.sent() && dt ? steady + 1 : 0;   if (sent) { if (found) T?.progress(standing()); } else if (laying) T?.progress(elsewhere(ctx) || short() ? 1 : c.world.laid); else if (grounded) T?.progress(.05);
    if (!shown) { if (steady < 2 && performance.now() - t0 < 15000) { setPose(ctx, round!.at(0)); return; } shown = true; T?.reveal(); }
    if (!found) return; round!.frame(Math.min(dt, .05), ctx); hear(dt); over += dt;
    if (!grounded) ready(); else if (!laying) { laying = true; if (!elsewhere(ctx) && !short()) path(); }
    if (T && !T.none && !T.pressed) {   const now = performance.now(), whole = grounded && (short() || elsewhere(ctx) || laying && (mobileTour || c.world.laid >= 1 && (c.treed || now - (bare ||= now) > 4000))); c.hurry = !whole; if (whole && (mobileTour || c.warm.idle && primed())) calmly++; else calmly = 0; if (whole && (calmly > 2 || now - (since ||= now) > 1500) || now - t0 > LONGEST) { sure = true; c.hurry = false; if (sent || T.resume) T.pressed = now; else T.ready?.(); } return; }
    if (!sure && !asked.has('shot') && !short()) {   const from = pressed ||= performance.now(), whole = laying && c.world.laid >= 1; if (whole && c.warm.idle && primed()) calmly++; else calmly = 0; if (!(calmly > 5 || whole && (since ||= performance.now()) < performance.now() - 8000) && performance.now() - from < LONGEST) { c.hurry = true; return; } }
    if (T?.up) return; if (over < .6) return;
    c.emit('start'); c.titled = false; if (!sent) T?.leave(short()); focus = place; grounded = false; state = 'fly'; if (short()) { ctx.world.along(); cut(); return; } elsewhere(ctx) ? fly(round!.speed()) : grand(round!.speed()); go('fly');
  };
}


function show(tab: Tab) {
  if (asked.has('cityOnly')) return;
  if (state !== 'ride' && state !== 'panel' && state !== 'drop') return; hud.used(tab === 'map' ? 'map' : ''); hud.hush(); panel.show(tab); go('panel');
  if (tab === 'map') { map.show(); ctx.cameraman = above; }
}

function above(dt: number) { map.fly(dt); const v = map.lift.v, r = ctx.ride; focus = state === 'panel' && map.lift.flat && v.d < 1000 && Math.hypot(v.x - r.x, v.z - r.z) > 800 ? { x: v.x, z: v.z } : { x: r.x, z: r.z }; }

function resume() { if (state !== 'panel') return; if (title()?.pressed) title()?.wide?.();   panel.hide(); if (map.lift.u > 0) { go('drop'); map.drop(() => { ctx.cameraman = null; focus = null; go('ride'); }); } else go('ride'); }

function again() {
  if (state !== 'panel' && state !== 'ride') return; panel.hide(); go('fly'); fog.classList.add('on'); const at = landing(ctx);
  setTimeout(() => { map.leave(); if (at) { put(at); focus = place; } round = opening(ctx, top(), place); setPose(ctx, round.at(0)); at ? grand(round.speed()) : fly(round.speed()); setTimeout(() => fog.classList.remove('on'), 350); }, 460);
}

function spot(p: Pick): [at: Stand, toward?: number, top?: number] {
  const q = p.place, x = q?.at?.[0] ?? p.x, z = q?.at?.[1] ?? p.z, look = q?.look === undefined ? undefined : q.look * Math.PI / 180;
  const at: Stand = q?.free ? { ...stand(ctx, x, z, look, true), x, z, yaw: look ?? 0, clear: true }   : stand(ctx, x, z, look ?? (q ? Math.atan2(q.x - x, z - q.z) : undefined)), toward = q && Math.hypot(q.x - at.x, q.z - at.z) > 6 && q.look === undefined ? Math.atan2(q.x - at.x, at.z - q.z) : look; return [at, toward, q?.top];
}

function travel(p: Pick) {
  const [at, toward, top] = spot(p), from = poseOf(ctx); map.leave(); panel.hide(); told = p; ctx.emit('picked', p); if (calm) { go('fly'); cut(() => { focus = at; put(at, toward, top); }); return; } put(at, toward, top); setPose(ctx, from); state = 'fly'; fly(); go('fly');
}

function tell() { const p = told; told = null; if (p?.kind !== 'place') return; const r = ctx.ride, a = near(Math.atan2(p.x - r.x, r.z - p.z), r.yaw) - r.yaw, d = Math.hypot(p.x - r.x, p.z - r.z); if (d > 12) hud.say(`${p.title}, ${d > 160 ? 'non lontano da qui' : Math.abs(a) < .35 ? 'dritto davanti a te' : Math.abs(a) > 2.6 ? 'alle tue spalle' : a > 0 ? 'alla tua destra' : 'alla tua sinistra'}`, 7, 'found'); }


let caught = false, freed = -1e9;
function loose() { if (!quiet && state === 'ride' && !finger.on) hud.say('Clicca per guardarti intorno. Esc per mappa e impostazioni', 6, 'mouse'); }
function mouse(on: boolean) { caught = on; if (on) { hud.said('mouse'); return; } freed = performance.now(); setTimeout(() => { if (!caught && !document.hidden) loose(); }, 80); }



function step() { const f = ctx.foot; if (state !== 'ride' || !f) return; if (f.on) { if (!f.mount() && f.mix > .9 && !f.near) hud.say('La bici è segnata sulla mappa in basso', 5, 'reach'); } else if (!f.act && !f.leave()) hud.say('Qui non c’è spazio per scendere', 3); }

function road() { if (state !== 'ride') return; const f = ctx.foot as any; if (f?.on) f.rescue?.(); else ctx.ride.rescue(); }

const LIGHTS: [string, number][] = [['Mattina', 9.2], ['Pomeriggio', 15], ['Tramonto', 18.7], ['Notte', 21.5]], SKIES: [string, string][] = [['Sereno', 'clear'], ['Nuvole sparse', 'broken'], ['Coperto', 'overcast'], ['Pioggerella', 'drizzle'], ['Pioggia', 'rain'], ['Foschia', 'mist']]; let sort = 1;
function light() { if (state !== 'ride') return; hud.used('light'); const h = ((ctx as any).hour ?? 17) % 24, n = LIGHTS.find(l => l[1] > h + .3) ?? LIGHTS[0]; ctx.emit('daytime', { hour: n[1], now: true }); hud.say(n[0], 2.5, 'light'); }
function sky_() { if (state !== 'ride') return; hud.used('weather'); sort = (sort + 1) % SKIES.length; ctx.emit('weather', { kind: SKIES[sort][1], now: true }); hud.say(SKIES[sort][0], 2.5, 'weather'); }

let mute = false; function hush() { hud.used('sound'); mute = !mute; if (!mute && settings.volume < .02) keep('volume', .8); (ctx as any).mute = mute; ctx.emit('volume', mute ? 0 : settings.volume); air.hush(mute, settings.volume, settings.music); hud.say(mute ? finger.on ? 'Audio spento' : `Audio spento. ${cap('O')} per riaccenderlo` : 'Audio acceso', 3, 'sound'); }
function view() { if (state !== 'ride') return; hud.used('camera'); const f = ctx.foot; if (f?.on) { f.third = !f.third; hud.used('own'); } else { head().third = !head().third; keep('behind', head().third); } }
function snap() { if (state === 'panel') resume(); if (state !== 'ride') return; hud.used('photo'); go('photo'); photo.start(); ctx.cameraman = dt => photo.frame(dt); for (const e of Array.from(ctx.ui.children)) if (e !== root) (e as HTMLElement).style.visibility = 'hidden'; }
function unsnap() { if (state !== 'photo') return; photo.stop(); for (const e of Array.from(ctx.ui.children)) if (e !== root) (e as HTMLElement).style.visibility = ''; ctx.cameraman = null; go('ride'); }
function bind() {
  bound = true; const I = ctx.input, on = (c: string, f: () => void) => I.press(c, f); on('KeyM', () => show('map')); on('KeyE', step); on('KeyF', snap); on('KeyC', view); on('KeyR', road); on('KeyB', () => hud.used('bell')); on('KeyT', light); on('KeyY', sky_); on('KeyP', () => show('city'));
  on('Escape', () => { if (!caught && performance.now() - freed > 300) show('city'); });
}

function skip() { if (state === 'fly' && flight && !flight.over && flight.t > .5 && !fog.classList.contains('on')) cut(); }

function keys() {
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const c = ctx.input.code(e), mine = () => { e.stopImmediatePropagation(); e.preventDefault(); }; if (c === 'KeyO' && !e.repeat && !(e.target as HTMLElement)?.matches?.('input') && !(state === 'panel' && panel.waiting) && !(state === 'title' && !title()?.ac)) { mine(); hush(); return; }
    if (state === 'title' || state === 'fly') { if (!e.repeat && !/^(F\d+|Tab|Shift|Caps)/.test(e.key) && !(state === 'title' && /^(Enter| )$/.test(e.key))) { mine(); skip(); } }
    else if (state === 'drop') { mine(); if (!e.repeat && (c === 'KeyM' || e.code === 'Escape')) show('map'); }
    else if (state === 'panel') { if (e.code === 'Escape') { mine(); if (!panel.escape()) resume(); } else if (panel.press(e)) e.stopImmediatePropagation(); else if (c === 'KeyM' && !e.repeat) { mine(); panel.tab === 'map' ? resume() : show('map'); } else if (c === 'KeyP' && !e.repeat) { mine(); resume(); } else e.stopImmediatePropagation(); }
    else if (state === 'photo') { if (e.code === 'Escape' || c === 'KeyF') { mine(); unsnap(); } else if (c !== 'Tab' && !((e.target as HTMLElement)?.tagName === 'BUTTON' && /^(Enter|Space)$/.test(c))) { mine(); if (!e.repeat) photo.key(/^Key[QE]$/.test(e.code) ? e.code : c, true); } else e.stopImmediatePropagation(); }
  }, true);
  addEventListener('keyup', e => { if (state === 'photo') photo.key(/^Key[QE]$/.test(e.code) ? e.code : ctx.input.code(e), false); }, true);
  addEventListener('pointerdown', () => skip()); document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'ride' && !plain) show('city');   });
}

function quality(q: string) {
  keep('quality', q as '' | 'low' | 'mid' | 'high'); if ((ctx as any).governor.pick(q || null)) return; const r = ctx.ride, h = (ctx as any).hour, u = new URLSearchParams({ q, at: [r.x.toFixed(1), r.z.toFixed(1), (r.yaw * 180 / Math.PI).toFixed(0)].join() });
  if (h !== undefined) u.set('hour', h.toFixed(2)); for (const k of ['only', 'skip', 'webgl', 'world']) if (asked.has(k)) u.set(k, asked.get(k)!); location.search = u.toString();
}

export const feature: Feature & Record<string, any> = {
  name: 'journey',
  init(c) {
    ctx = c; root = el('div', 'j'); ctx.ui.append(root); quiet = c.params.has('eye') || c.params.get('ui') === '0';
    places = new Places(); carto = new Carto(c); const done = new Done(c, elsewhere(c)); hud = new Hud(c, carto, places, done); map = new BigMap(c, carto, places, done); photo = new Photo(c, unsnap, (x, z) => top().over(x, z, x, z));
    touch = new Touch(c); touch.step = step; touch.view = view; touch.pause = () => show('city'); touch.looking = () => state === 'ride'; const skipper = el('p', 'j-skip'), size = () => { lens(c); hud.size(); panel?.size(); map.resize(); }; touch.change = () => { root.classList.toggle('touch', finger.on); skipper.textContent = finger.on ? 'Tocca per saltare' : 'Un tasto qualsiasi per saltare'; size(); };
    panel = new Panel(c, map, places, new Search(c, carto, places), { ride: resume, go: travel, tab: show, photo: snap, road: () => { resume(); road(); }, again, quality, day });
    map.go = travel; map.way = p => { resume(); ctx.emit('guide', p); }; fog = el('div', 'j-fog'); root.append(hud.root, photo.root, map.root, panel.root, panel.rate, skipper, fog); hud.root.before(touch.root); hud.dial.onclick = () => show('map');

    const w = c.world as any, old = w.update.bind(w); w.update = (x: number, z: number, high = 0) => focus ? old(focus.x, focus.z, 0) : old(x, z, high);
    const bare = () => root.classList.toggle('bare', !settings.hud); bare(); c.on('set', (n: string) => { bare(); if (n === 'fov') lens(c); if (n === 'units' || n === 'keys' || n === 'hints') hud.renew(); }); c.on('volume', (v: number) => { if (v > 0 && mute) { mute = (c as any).mute = false; air.hush(false, settings.volume, settings.music); } }); void Promise.all([carto.ready, places.ready, done.ready]).then(() => { hud.repaint(); map.redraw(); }); void document.fonts.load("13px 'Archivo'").catch(() => {}).then(() => { map.names.fresh(); map.warm(); });
    touch.change(); c.on('resize', size); const T = title(); if (T) T.turned = turned; c.on('daytime', () => { if (!mine) clock = -1; }); c.on('mouse', mouse); c.on('edge', () => hud.say('La mappa finisce qui', 5, 'edge')); c.on('foot', () => { root.classList.toggle('foot', afoot(ctx)); }); keys();
    if (asked.has('cityOnly')) Object.assign(c, {
      streetLens: () => { lens(c); return c.camera.fov; },
      musicLevel: () => settings.music,
      setMusic: (v: number) => { keep('music', Math.min(1, Math.max(0, v))); c.emit('set', 'music'); }
    });
    Object.assign(feature, {
      streetAt: (x: number, z: number) => stand(c, x, z, undefined, true),
      async moveToStreet(at: Stand, walking: boolean) {
        const old = { x: c.ride.x, z: c.ride.z, yaw: c.ride.yaw };
        const put = (p: typeof old) => {
          c.ride.put(p.x, p.z, p.yaw);
          const eyes = (c as any).eyes;
          eyes.yaw = 0; eyes.tilt = -.12; eyes.third = true;
          if (walking && c.foot) { c.foot.leave(); c.foot.third = true; c.foot.look.yaw = p.yaw; }
        };
        c.world.along();
        c.ride.put(at.x, at.z, at.yaw);
        c.world.update(at.x, at.z, 0);
        const start = performance.now();
        while (!c.world.settled(at.x, at.z, 80)) {
          if (performance.now() - start > 12000) { put(old); return false; }
          await new Promise(resolve => setTimeout(resolve, 40));
        }
        put(settle(c, at));
        c.emit('street');
        for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
        return true;
      },
      pigeon: async () => {
      const { soar } = await import('./soar');
      touch.release();
      return soar(ctx, top(), hud);
    }, touch, finger, done, go, travel, show, resume, offOn: step  , road, snap, unsnap, hud, map, panel, places, photo, carto, facing: () => facing(ctx),   land: () => { if (state === 'title' || state === 'fly') { title()?.leave(true); (ctx as any).titled = false; focus = place; cut(); } }, showMap: () => show('map'), hideMap: resume, stop: () => show('city') });
    Object.defineProperties(feature, { state: { get: () => state }, flight: { get: () => flight }, round: { get: () => round },   clock: { get: () => clock, set: (v: number) => { clock = v; } } });
    if (plain) { c.input.enabled = true; go('ride'); c.on('ready', () => { if (!counts) return; counts = false; title()?.progress(1); title()?.leave(); }); return; }
    if (!asked.has('hour')) { hour(DAY[0][1], { now: true }); clock = settings.day ? 0 : -1; } if (!asked.has('weather')) { weather.open('broken', 420); } put(landing(c) ?? stand(c, c.ride.x, c.ride.z, c.ride.yaw)); focus = place; if (sent) void places.ready.then(() => { const q = places.all.find(p => p.id === sent); if (q) { put(...spot({ kind: 'place', title: q.n, x: q.x, z: q.z, place: q } as Pick)); focus = place; } else sent = ''; found = true; }); wait();
  },
  frame(dt) {
    if (counts) title()?.progress(standing()); if (!bound) bind(); panel.frame(dt); map.frame(dt); clear(); if (afoot(ctx) !== walks) { walks = !walks; root.classList.toggle('foot', walks); if (walks) { hud.used('off'); hud.say(finger.on ? 'Sali ti rimette in sella' : `${cap('E')} accanto alla bici per risalire`, 7, 'foot'); } else hud.said('foot'); }
    if (state !== 'ride') return; level(dt); if (clock >= 0) { clock += dt; hour(between(DAY, clock % ROUND, 0, 1), { glide: true }); } if (!quiet) hud.frame(dt); if (finger.on) touch.tell(ctx.ride.speed, walks, hud.near);
  }
};
