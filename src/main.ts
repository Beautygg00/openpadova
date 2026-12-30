import './core/still'; import * as THREE from 'three/webgpu'; import { uniform } from './core/uniform';
import { Graph } from './core/graph'; import { Input } from './core/input'; import { Ride } from './core/ride'; import { Eyes } from './core/eyes'; import { Foot } from './core/foot'; import { World } from './core/world'; import type { Ctx, Feature } from './core/types'; import { loadPacked, soon } from './core/pack'; import { Warm } from './core/warm'; import { first, Governor } from './core/governor'; import { cannot, losing } from './core/lost'; import { CityEnd } from './core/edge'; import { part, start as begin } from './core/begin'; import { picked, spare, sparing, suit } from './core/tiers'; import { settings, STORE } from './core/settings'; import { lean } from './core/image'; import { code, json } from './core/net'; import { ofWorld } from './core/where';
 
const found = import.meta.glob(['./features/*/index.ts', '!./features/{bridges,freeway,fuel,rail,blocks,homes,tenements,shops,yards,ornament,skyline,landmarks,far,vehicles,wear,buildings}/index.ts']); const FIRST = ['light', 'far', 'ground', 'buildings'];
 
const FLIGHT = ['light', 'far', 'bridges', 'journey', 'landmarks', 'rail'],   STREET = ['blocks', 'ornament', 'ground', 'tenements', 'shops', 'furniture', 'rider', 'weather'],   NEEDED = ['journey', 'ground'], LAST = ['homes', 'yards', 'trees', 'cars', 'vehicles', 'people', 'freeway', 'guide', 'trail', 'wheels', 'wear', 'life', 'fuel', 'sound'];
  const START = [45.39985, 11.87615, 170];
 
function picture(params: URLSearchParams) {
  // A graphics restart reloads the frame URL. Keep the embedded quality cap.
  if (params.has('cityOnly') && !params.has('q')) params.set('q', 'low');
  if (params.has('q')) { const rest = new URLSearchParams(params); rest.delete('q'); history.replaceState(null, '', location.pathname + (String(rest) && `?${rest}`) + location.hash); }
  else try { const kept = JSON.parse(localStorage.getItem(STORE) ?? '{}').quality; if (kept) params.set('q', kept); } catch {   }
  try { if ((window as any).journeyTitle?.webgl || sessionStorage.getItem(`${STORE}-webgl`)) params.set('webgl', '1'); } catch {   }
   
  if (!params.has('webgpu') && (/iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform))) params.set('webgl', '1');
  picked.q = params.get('q') ?? ''; return params;
}
 
function spill(renderer: any) {
  const card = renderer.backend.device, T = (globalThis as any).GPUTextureUsage?.TRANSIENT_ATTACHMENT; if (!card || !T || !/^Apple/.test(navigator.vendor)) return;
  const make = card.createTexture; card.createTexture = (t: any) => { if (t.usage & T) t.usage &= ~T; return make.call(card, t); };
}
async function boot() {
  if ((window as any).noRide) return;   begin()?.got('code'); await (window as any).journeyTitle?.card;  
  const params = picture(new URLSearchParams(location.search)), t0 = performance.now(), canvas = document.getElementById('view') as HTMLCanvasElement, ui = document.getElementById('ui')!, only = params.get('only')?.split(',') ?? null, skip = params.get('skip')?.split(',') ?? [];
  const names = Object.keys(found).map(p => p.split('/').at(-2)!).filter(n => (!only || only.includes(n)) && !skip.includes(n)).sort((a, b) => (FIRST.indexOf(a) + 1 || 99) - (FIRST.indexOf(b) + 1 || 99) || a.localeCompare(b));
  const guess = await first(params), quality = guess.quality; lean.on = (guess.small || params.has('cityOnly')) && quality === 'low'; if (quality === 'low') { sparing(params); if (spare.on) if (names.includes('wear')) names.splice(names.indexOf('wear'), 1);   } suit();
   
  const fly = names.includes('journey') && !['at', 'll', 'shot'].some(k => params.has(k)), features: Feature[] = [], order = (f: Feature) => names.indexOf(f.name), load = async (list: string[]) => { const got: Feature[] = []; await Promise.all(list.map(n => part(`${n}_code`, code(found[`./features/${n}/index.ts`])).then((m: any) => { got.push(m.feature); }, e => { console.error(`feature ${n}: index.ts does not load`, e); if (NEEDED.includes(n)) begin()?.fail(e); }))); got.sort((a, b) => list.indexOf(a.name) - list.indexOf(b.name)); features.push(...got); features.sort((a, b) => order(a) - order(b)); return got; };
  if (fly && names.includes('far')) soon('far/things.bin'); const loading = load(fly ? names.filter(n => FLIGHT.includes(n)) : names);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: params.get('aa') !== '0' && !spare.on, powerPreference: 'high-performance', forceWebGL: params.has('webgl'), reversedDepthBuffer: !params.has('webgl') && 'gpu' in navigator } as any); losing(renderer); renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1;
   
  let wide = 0, high = 0, turned = () => {}; const fit = () => { if (innerWidth === wide && innerHeight === high) return; wide = innerWidth; high = innerHeight; renderer.setSize(wide, high); turned(); }; addEventListener('resize', fit); fit();
  const [index, graph, far] = await Promise.all([part('index', json(ofWorld('index.json'))), part('graph', Graph.load(ofWorld('graph.bin'))), part('distance', loadPacked(ofWorld('far.bin'))), part('card', renderer.init())]); if (begin()) begin()!.engine = (renderer as any).backend.isWebGPUBackend ? 'webgpu' : 'webgl2'; spill(renderer);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(settings.fov, wide / high, .08, 40000), heard = new Map<string, ((v?: any) => void)[]>(), waits: Promise<any>[] = []; let whose = ''; scene.matrixWorldAutoUpdate = false;
  const sun = new THREE.Vector3(.55, .62, .56).normalize(), ctx = { renderer, scene, camera, canvas, ui, graph, quality, params, time: 0, paused: false, index, far, sun: { dir: sun }, u: { time: uniform(0), sunDir: uniform(sun), eye: uniform(new THREE.Vector3()), wind: uniform(new THREE.Vector2(1, .25)), built: uniform(1) }, cameraman: null, render: () => renderer.render(scene, camera),
    wait: (p: Promise<any>) => { waits.push(part(whose ? `${whose}_files` : 'files', p).catch(e => console.error('waiting for', e))); }, on: (e: string, f: any) => { heard.get(e)?.push(f) ?? heard.set(e, [f]); }, emit: (e: string, v?: any) => { for (const f of heard.get(e) ?? []) try { f(v); } catch (x) { console.error('on', e, x); } } } as unknown as Ctx & { render: () => void; far: any };
  const past = params.has('built') ? (await import('./core/built')).rewind(ctx) : null; if (past) (ctx as any).rewind = past;
  turned = () => { camera.aspect = wide / high; camera.updateProjectionMatrix(); ctx.emit('resize'); }; if (fly) { ctx.on('start', () => begin()?.wait('landing')); ctx.on('journey', (s: string) => { if (s === 'ride') begin()?.here(); }); } const street = new Promise(ok => ctx.on('street', ok));
  ctx.input = new Input(canvas, free => ctx.emit('mouse', free)); ctx.ride = new Ride(ctx);
  ctx.world = new World(ctx, features, index, only || skip.length || spare.on ? names : null); {   const n = far.meta.xz ?? 4; for (const k of ['x', 'z']) far.a[k] = Float32Array.from(far.a[k] as Int16Array, v => v / n); } const q = far.meta.hills; ctx.world.hills = { a: far.a.hills, w: q[0], h: q[1], s: q[2], x0: q[3], z0: q[4] }; const governor = new Governor(ctx, guess); scene.add(ctx.world.root); if (fly) for (const n of names) if (!FLIGHT.includes(n))   if (names.includes(n)) ctx.world.late.add(n); const eyes = new Eyes(); (ctx as any).eyes = eyes; ctx.foot = new Foot(ctx); const warm = new Warm(ctx); Object.assign(ctx, { warm, governor, curtain: !fly, titled: fly, here: false, flyable: false, staged: fly });
  const end = new CityEnd(ctx);
  if (params.has('figures')) void import('./core/figures').then(m => m.figures(ctx));  
   
  const rest0 = eyes.tilt, place = () => { ctx.cameraman = null; eyes.tilt = rest0; eyes.yaw = 0; const at = params.get('at')?.split(',').map(Number) ?? (([la, lo, y]) => [(lo - index.origin[0]) * index.k[0], -(la - index.origin[1]) * index.k[1], y])(params.get('ll')?.split(',').map(Number) ?? index.start ?? START); 
  if (!params.has('at') && !params.has('eye')) { const s = graph.street(at[0], at[1]); if (s) { const way = Math.atan2(s.dx, -s.dz) * 180 / Math.PI, turned = at[2] !== undefined && !Number.isNaN(at[2]) && Math.cos((at[2] - way) * Math.PI / 180) < 0 ? -1 : 1, p = graph.lane(s.edge, s.s, turned); at[0] = p.x; at[1] = p.z; at[2] ??= way; } }
  ctx.ride.put(at[0], at[1], (at[2] ?? 0) * Math.PI / 180); if (params.has('tilt')) eyes.tilt = Number(params.get('tilt')) * Math.PI / 180;
  if (params.has('eye')) { const e = Number(params.get('eye')), y = (at[2] ?? 0) * Math.PI / 180, t = Number(params.get('tilt') ?? -10) * Math.PI / 180; ctx.cameraman = (_, c) => { c.camera.position.set(at[0], c.world.height(at[0], at[1]) + e, at[1]); c.camera.up.set(0, 1, 0); c.camera.lookAt(at[0] + Math.sin(y) * Math.cos(t), c.camera.position.y + Math.sin(t), at[1] - Math.cos(y) * Math.cos(t)); }; } }; place();
  const live: Feature[] = [], state = ctx as Ctx & { curtain: boolean;   titled: boolean; here: boolean; flyable: boolean;   hurry?: boolean }, rest1 = () => new Promise<void>(ok => { const c = new MessageChannel(), t = setTimeout(ok, 250)  ; c.port1.onmessage = () => { clearTimeout(t); ok(); }; requestAnimationFrame(() => c.port2.postMessage(0)); });
    let turn = Promise.resolve(); const nap = () => turn = turn.then(rest1); let woke = performance.now(); /** The city is still behind the loading pages: nobody sees a late picture, so each one may do much more. */ const veiled = () => { const T = (window as any).journeyTitle; return !!(state.titled && T?.el && !T.can && !T.pressed); }; let veil = false, lift = () => {}; const lifted = new Promise<void>(ok => { lift = ok; }); Object.defineProperty(ctx, 'veiled', { get: veiled });
    ctx.rest = () => state.curtain || performance.now() - woke < (veiled() ? 50 : state.titled ? 12 : 4) ? Promise.resolve() : nap().then(() => { woke = performance.now(); });
    const mine = new Map<string, Promise<any>[]>();
  const start = async (f: Feature) => { const n = waits.length; let p: any, own: Promise<any>[] = []; try { whose = f.name; p = f.init?.(ctx); whose = ''; own = waits.slice(n); await part(`${f.name}_start`, p); } catch (e) { whose = ''; console.error(`feature ${f.name}: init`, e); if (p === undefined) begin()?.got(`${f.name}_start`, e); if (NEEDED.includes(f.name)) begin()?.fail(e); } mine.set(f.name, own); live.push(f); live.sort((a, b) => order(a) - order(b)); ctx.world.join(f); return own; };
   
  const enter = async (list: Feature[], slow: boolean) => { if (!slow) return void await Promise.all(list.map(start)); const q = [...list]; await Promise.all(Array.from({ length: 6 }, async () => { for (let f; f = q.shift();) { await nap(); woke = performance.now(); const own = await start(f); if (q.length && !state.curtain && !state.titled) await Promise.all(own); } })); };
  const rank = (n: string) => (STREET.indexOf(n) + 99) % 99, mark = (n: string) => performance.mark(`scoot ${n}`);
  // Phones only need the player from the people module. Have it ready at landing.
  const late = params.has('mobile') ? LAST.filter(n => n !== 'people') : LAST;
  // Spread the mobile launch over the flight. The traffic mesh is large and
  // should not compete with the first street, crowd and audio allocations.
  const delayCars = fly && params.has('mobile') && params.has('cityOnly') && names.includes('cars');
  const traffic = delayCars ? new Promise<void>(resolve => {
    ctx.on('start', () => setTimeout(resolve, 6000));
    ctx.on('journey', (s: string) => { if (s === 'ride') resolve(); });
  }) : null;
  let all = false; const sky = await loading, streets = fly ? load(names.filter(n => !FLIGHT.includes(n) && !late.includes(n)).sort((a, b) => rank(a) - rank(b))) : null; await enter(sky, fly); mark('sky'); const rest = (async () => {   const first = Promise.all(fly ? ['light', 'far'].flatMap(n => mine.get(n) ?? []) : waits).then(() => { (ctx as any).sent = warm.since(['bridges', 'landmarks', 'rail']); state.flyable = true; mark('flyable'); begin()?.clear(); }); if (!fly) await first; else await enter(await streets!, true); await first; ctx.world.open = ctx.world.whole = true; if (!fly) ctx.world.wide = true; mark('open'); await Promise.all(waits); state.here = true; mark('here'); begin()?.clear(true); if (!fly) begin()?.here();   if (fly) { await Promise.race([street, new Promise(ok => setTimeout(ok, 15000))]); mark('street'); } ctx.world.wide = true; if (fly) { const with_ = late.filter(n => names.includes(n) && !(traffic && n === 'cars')), before = with_.filter(n => n === 'trees');
      /* The trees belong to the first picture; cars, people and sounds come in behind the title and the flight, so that nobody waits for them. */ await enter(await load(before), true); void Promise.all(mine.get('trees') ?? []).then(() => { (ctx as any).treed = true; }); await lifted; await enter(await load(with_.filter(n => n !== 'trees')), true); }
    if (traffic) { await traffic; await enter(await load(['cars']), true); }
    await Promise.all(waits); all = true; })();
  if (!features.some(f => f.name === 'light')) { const l = new THREE.DirectionalLight(0xfff1dd, 3.2); l.position.copy(sun).multiplyScalar(100); scene.add(l, new THREE.HemisphereLight(0xbcd3ee, 0x8d8577, 1.5)); scene.background = new THREE.Color(0xa9bccb); scene.fog = new THREE.Fog(0xa9bccb, 600, 14000); }
  turned();
  let landed = false, frames = 0, look = { x: ctx.ride.x, z: ctx.ride.z }; const times: number[] = [], more = (dt: number) => { if (!api.freeze) end.step(dt);   for (const f of live) f.step?.(dt, ctx); };
  const api = { ctx, features, THREE, ready: false, times, step: (n = 1) => { for (let k = 0; k < n; k++) { ctx.ride.step(1 / 120); more(1 / 120); } }, freeze: false, error: 0,
     
    view(to: Record<string, string>) { for (const k of ['ll', 'at', 'eye', 'tilt', 'hour', 'weather']) if (to[k] === undefined) params.delete(k); else params.set(k, to[k]); api.ready = warm.settled = landed = false; state.curtain = true; governor.pause(1e9); place(); look = { x: ctx.ride.x, z: ctx.ride.z }; ctx.world.update(look.x, look.z, ctx.cameraman ? Math.max(0, Number(to.eye) - 40) : 0);   if (to.hour) ctx.emit('daytime', { hour: Number(to.hour), now: true }); if (to.weather) ctx.emit('weather', { kind: to.weather, now: true }); } }; (window as any).scoot = api;
   
  let tapped = false, takes = 0; for (const e of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(e, k => { if (!(k as KeyboardEvent).repeat && takes > 20) tapped = true; }, { capture: true, passive: true });
  /** The time of the picture itself, not the moment our code got its turn: the camera then moves by even steps. */ let shown = 0;
  const frame = (at?: number) => {
    if (tapped) { tapped = false; return; } const now = performance.now(), pic = typeof at === 'number' ? at : now, dt = Math.min(Math.max(0, shown ? pic - shown : 0) / 1000, .1); shown = pic; times.push(now); if (times.length > 240) times.shift(); const go = !ctx.paused && !api.freeze; if (go) { ctx.time += dt * ((ctx as any).tempo ?? 1); ctx.u.time.value = ctx.time; }
    past?.frame(dt); if (landed && go && !ctx.cameraman) ctx.ride.advance(dt, more); if (ctx.cameraman) ctx.cameraman(dt, ctx); else eyes.frame(dt, ctx); ctx.u.eye.value.copy(camera.position);
    if (ctx.cameraman) { look.x = camera.position.x; look.z = camera.position.z; } else { const f = ctx.ride.forward, v = ctx.ride.speed; look.x = ctx.ride.x + f.x * v * 5; look.z = ctx.ride.z + f.z * v * 5; }
    if (fly && !ctx.world.open && state.flyable && (ctx as any).sent()) ctx.world.open = true;   if (frames % 20 === 0) fit(); if ((frames++ % 6 === 0 || veil) && !api.freeze) ctx.world.update(look.x, look.z, ctx.cameraman ? Math.max(0, camera.position.y - ctx.world.height(look.x, look.z) - 40) : 0); ctx.world.settle(state.curtain || veil ? 30 : state.titled ? 8 : state.hurry ? 4 : 2);
    if (!landed && ctx.world.settled(ctx.ride.x, ctx.ride.z, 120)) { landed = true; ctx.ride.put(ctx.ride.x, ctx.ride.z, ctx.ride.yaw); }
    const own = dt * ((ctx as any).tempo ?? 1);   for (const f of live) try { f.frame?.(own, ctx); } catch (e) { if (api.error++ < 20) console.error(`feature ${f.name}: frame`, e); }
    scene.updateMatrixWorld();  
    const v = veiled(); if (v !== veil) { veil = v; governor.burn = v ? .4 : 1; } if (!v && ctx.world.open) lift();
    governor.frame(now, api.ready && go); if (state.curtain) warm.begin(12, 4e7); else warm.begin(1, veil ? 6e7 : state.titled && !lean.on ? 2e7 : state.hurry ? 4e6 : state.titled ? 8e6 : 1.5e6, performance.now() - now); ctx.render(); warm.end(); takes += (performance.now() - now - takes) * .2;
    if (!api.ready && landed && all && ctx.world.settled(look.x, look.z, 300) && !ctx.world.busy && warm.idle && !warm.left) { api.ready = warm.settled = true; if (!fly) state.curtain = false; console.log(`ready after ${((performance.now() - t0) / 1000).toFixed(1)} s`); ctx.emit('ready'); }
  };
  renderer.setAnimationLoop(frame); await rest;
}
boot().catch(e => { console.error(e); const none = cannot(e); if (none || !begin()) (window as any).noGame?.(none); else begin()!.fail(e); });
