import * as THREE from 'three/webgpu'; import { frontFacing, vec3 } from 'three/tsl'; import type { Ctx, Feature } from '../../core/types'; import { hire } from '../../core/net'; import { ofWorld } from '../../core/where'; import type { Solid } from '../../core/world'; import { tier } from '../../core/tiers'; import { still } from '../../core/mesh'; import { lean } from '../../core/image';
import type { Arrays, Landmark } from './kit'; import type { Told } from './worker'; import { make } from './material'; import { neon } from './neon'; import { makeHands, setHands } from './clock';
 
interface State extends Told {   lit?: THREE.Object3D; y: number; group: THREE.Group; mesh: (THREE.Mesh | null)[]; asked: boolean[]; shown: number; solids: Solid[]; reach: number;   keep?: boolean }
const RAD = Math.PI / 180, all: State[] = [], queue: (() => void)[] = [], answers = new Map<number, (m: any) => void>(), floors = import.meta.glob('./places/*.ts'), held = new Set<Solid>(); let mat: ReturnType<typeof make>, spy: THREE.Material | undefined, worker: Worker, root: THREE.Group, ids = 0, tick = 0, base = '', have: string[] = [],   only = -1;
export const stats: any = { ms: {}, tris: {}, bad: [] };
  const told: { name: string; x: number; y: number; z: number; r: number; h: number }[] = [];
const ask = (m: any) => new Promise<any>(ok => { const id = ++ids; answers.set(id, ok); worker.postMessage({ id, ...m }); });
function geometry(a: Arrays) {
  const g = new THREE.BufferGeometry(), put = (n: string, b: any, s: number, norm = false) => g.setAttribute(n, new THREE.BufferAttribute(b, s, norm)); put('position', a.position, 3); put('normal', a.normal, 4, true); put('color', a.color, 4, true); put('kind', a.kind, 4, true); put('win', a.win, 4, true); put('more', a.more, 4, true); put('uv', a.uv, 2); g.setIndex(new THREE.BufferAttribute(a.index, 1));
  const [x, y, z, r] = a.sphere, b = a.box; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r); g.boundingBox = new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5])); return still(g);
}
 
function neons(ctx: Ctx) {
  const night = ctx.night ?? 0; for (const s of all) { if (!s.neon) continue; const near = night > .25 && Math.hypot(ctx.ride.x - s.x, ctx.ride.z - s.z) < 350; if (near && !s.lit && s.mesh.some(m => m)) { const c = Math.cos(s.yaw * RAD), q = Math.sin(s.yaw * RAD); s.lit = neon(s.neon, mat.u.night, ctx.u.time, (x, z) => ctx.world.height(s.x + x * c + z * q, s.z - x * q + z * c) - s.y); s.group.add(s.lit); s.group.updateMatrixWorld(true); } if (s.lit) s.lit.visible = near; }
}
const backs = () => { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.colorNode = frontFacing.select(vec3(.18), vec3(2, 0, 2)); m.fog = false; return m; };
 
async function fetch(ctx: Ctx, n: number, lod: number): Promise<void> {
  const s = all[n], label = `${s.name} ${lod}`; s.asked[lod] = true; const m = await ask({ n, lod, base, have, low: ctx.world.height(s.x, s.z) }); if (m.error) { stats.bad.push(`${s.file}.ts, level ${lod}: ${m.error}`); console.error(`landmark ${s.file}.ts, level ${lod}:`, m.error); return; }
  stats.ms[label] = +m.ms.toFixed(1); stats.tris[label] = m.out.index.length / 3; if (!m.out.index.length) return;
  await new Promise<void>(ok => queue.push(() => {
    if (s.y !== m.y) { s.y = told[n].y = m.y; s.group.position.y = m.y; s.group.updateMatrixWorld(true); }
    const o = new THREE.Mesh(geometry(m.out), mat.material); o.name = label; o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = lod < 2; o.visible = false; o.static = true; s.group.add(o); o.updateMatrixWorld(true); s.mesh[lod] = o;
    if (m.solids) { const c = Math.cos(s.yaw * RAD), q = Math.sin(s.yaw * RAD), a = m.solids as number[]; s.solids = []; for (let k = 0; k < a.length; k += 4) s.solids.push({ x: s.x + a[k] * c + a[k + 1] * q, z: s.z - a[k] * q + a[k + 1] * c, r: a[k + 2], kind: 'landmark', ...(a[k + 3] === a[k + 3] ? { y: s.y + a[k + 3] } : {}) }); s.reach = s.solids.reduce((r, o) => Math.max(r, Math.hypot(o.x - s.x, o.z - s.z)), 0) + 20; }
    (ctx as any).warm?.scan(o); show(s); ok();
  }));
}
 
function show(s: State) { const w = only < 0 ? s.shown : only, best = [w, w + 1, w - 1, w + 2, w - 2].find(k => s.mesh[k]); s.mesh.forEach((m, k) => { if (m) m.visible = k === best; }); }
 
function bump(ctx: Ctx) {
  const { x, z } = ctx.ride, W = ctx.world.moving; for (const o of held) if (Math.abs(o.x - x) > 16 + o.r || Math.abs(o.z - z) > 16 + o.r) { held.delete(o); W.delete(o); }
  for (const s of all) { if (!s.solids.length || Math.hypot(x - s.x, z - s.z) > s.reach) continue; for (const o of s.solids) if (Math.abs(o.x - x) < 11 + o.r && Math.abs(o.z - z) < 11 + o.r && !held.has(o)) { held.add(o); W.add(o); } }
}
 
const waiting = (ctx: Ctx, s: State) => { const c = ctx as any; return c.staged && !c.here && !c.tour && Math.hypot(s.x - ctx.ride.x, s.z - ctx.ride.z) > 2600; };
 
const MOST = 5e5, full = new Set<number>(), off = (ctx: Ctx, s: State) => { const c = ctx.camera.position; return Math.max(0, Math.hypot(c.x - s.x, c.z - s.z, Math.max(0, c.y - s.y - s.h)) - s.r); };
function ration(ctx: Ctx) {
  const q = tier(ctx).marks, l = all.map((s, n) => ({ n, s, d: off(ctx, s) - (full.has(n) ? 4 : 0)   })).filter(o => o.d < o.s.near * q * 1.12).sort((a, b) => a.d - b.d); let sum = 0; full.clear();
  for (const { n, s } of l) { const w = stats.tris[`${s.name} 0`] ?? 1.5e5; if (full.size && sum + w > MOST) continue; sum += w; full.add(n); }
}
function choose(ctx: Ctx, n: number) {
  const s = all[n], c = ctx.camera.position, d = Math.max(0, Math.hypot(c.x - s.x, c.z - s.z, Math.max(0, c.y - s.y - s.h)) - s.r), q = tier(ctx).marks, a = s.near * q, b = s.mid * q, k = s.shown, slack = 1.12, lod = s.keep && d < 135 || d < a * (k === 0 ? slack : 1) && (!lean.on || full.has(n)) ? 0 : d < b * (k <= 1 ? slack : 1) ? 1 : 2;
  if (lod !== k && !(s.mesh[lod] && (ctx as any).warm?.holds(s.mesh[lod])  )) { s.shown = lod; show(s); } if (!s.asked[lod]) fetch(ctx, n, lod); else if (lod === 0 && d > 0 && !s.asked[1]) fetch(ctx, n, 1);
  if (only >= 0) return;  
  if (!s.keep && (lean.on ? !full.has(n) && s.mesh[1] : d > a * 2.2) && s.mesh[0]) { s.group.remove(s.mesh[0]); s.mesh[0].geometry.dispose(); s.mesh[0] = null; s.asked[0] = false; }
}
 
async function ground(ctx: Ctx, s: State) {
  const L = ((await floors[`./places/${s.file}.ts`]()) as any)[s.key] as Landmark, c = Math.cos(s.yaw * RAD), q = Math.sin(s.yaw * RAD), R = s.r * 1.5, at = (x: number, z: number) => { const a = x - s.x, b = z - s.z, h = Math.abs(a) > R || Math.abs(b) > R ? null : L.floor!(a * c - b * q, a * q + b * c); return h === null ? h : s.y + h; };
  { const u = (L as { under?: (x: number, z: number, y: number) => number | null }).under; if (u) ctx.world.unders.push(u); }  
  ctx.world.squares.push(at); ctx.world.floors.push((x, z, y) => { const h = at(x, z); return h !== null && h < y + .8 ? h : null; });
}
async function begin(ctx: Ctx) {
  const lm = ctx.params.get('lm')?.split(',') ?? null, r = await ask({ list: lm }) as { list: Told[]; bad: string[] }; for (const b of r.bad) { stats.bad.push(b); console.error('landmark', b); }
  for (const L of r.list) { const g = new THREE.Group(), y = ctx.world.height(L.x, L.z); g.position.set(L.x, y, L.z); g.rotation.y = L.yaw * RAD; g.name = L.name; root.add(g); g.updateMatrixWorld(true); all.push({ ...L, y, group: g, mesh: [null, null, null], asked: [false, false, false], shown: 2, solids: [], reach: 0 }); told.push({ name: L.name, x: L.x, y, z: L.z, r: L.r, h: L.h }); if (L.clocks) makeHands(L.name, L.clocks, g); }
  const waits: Promise<void>[] = all.filter(s => s.floor).map(s => ground(ctx, s).catch(e => console.error('landmark', s.file, 'floor:', e)));
  all.forEach((s, n) => { if (!waiting(ctx, s)) waits.push(fetch(ctx, n, 2)); if (!lean.on && Math.hypot(ctx.ride.x - s.x, ctx.ride.z - s.z) - s.r < s.near * tier(ctx).marks) { s.shown = 0; const near = fetch(ctx, n, 0);   if (!(ctx as any).staged) waits.push(near); } });
  await Promise.all(waits);
}
export const feature: Feature = {
  name: 'landmarks', init(ctx) {
    mat = make(ctx); base = ofWorld('tiles/'); have = [...ctx.world.have]; worker = hire(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })); worker.onmessage = e => { const f = answers.get(e.data.id); answers.delete(e.data.id); f?.(e.data); }; worker.onerror = e => console.error('landmarks worker', e.message);
    // On a quick skip the first street is visible before the camera has
    // travelled there. Prime the middle-distance silhouettes at the spawn.
    if (ctx.params.has('mobile') && ctx.params.has('cityOnly')) {
      ctx.on('street', () => {
        const marks = tier(ctx).marks;
        all.forEach((s, n) => {
          const distance = Math.hypot(ctx.ride.x - s.x, ctx.ride.z - s.z) - s.r;
          if (distance < Math.min(160, s.mid * marks) && !s.asked[1]) fetch(ctx, n, 1);
        });
      });
    }
    (ctx as any).keepNear = (names: readonly string[]) => all.forEach((s, n) => {
      s.keep = (!lean.on || ctx.params.has('cityOnly')) && names.includes(s.name);
      if (s.keep && !s.asked[0]) fetch(ctx, n, 0);
    });
    (ctx as any).nearReady = () => all.length > 0 && all.every(s => !s.keep || (s.mesh[0] && !(ctx as any).warm?.holds(s.mesh[0])));
    root = new THREE.Group(); root.name = 'landmarks'; ctx.scene.add(root); (ctx as any).landmarks = told; ctx.wait(mat.ready); ctx.wait(begin(ctx)); Object.assign(feature, { stats, states: all, mat,   behind(on: boolean) { const m = on ? spy ??= backs() : mat.material; for (const s of all) for (const o of s.mesh) if (o) { o.material = m; o.static = false; } }, level(k: number) { only = k; all.forEach((s, n) => { if (k >= 0 && !s.asked[k]) fetch(ctx, n, k); show(s); }); } });
  },
  frame(_, ctx) {
    const c = ctx as any; mat.u.night.value = ctx.night ?? 0; mat.u.bare.value = ctx.scene.environment ? 0 : 1; do { const f = queue.shift(); if (f) f(); } while (c.curtain && queue.length); if (tick % 30 === 0) { setHands(ctx); neons(ctx); } if (tick % 12 === 5) bump(ctx); if (tick++ % 8 === 0 || tick < 3) { if (lean.on && !ctx.params.has('mobile')) ration(ctx); for (let n = 0; n < all.length; n++) if (!waiting(ctx, all[n])) choose(ctx, n); }
  }
};
