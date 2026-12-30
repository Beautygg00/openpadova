import * as THREE from 'three/webgpu'; import type { Ctx, Feature } from '../../core/types'; import { hire } from '../../core/net'; import type { Edge } from '../../core/graph'; import type { Part } from './shape'; import type { Way } from './chain'; import type { Many, Mark } from './kit'; import { materials, type Mats } from './mat'; import { glow } from '../../core/glow'; import { NAMED } from './named'; import { Guard } from './guard'; import { uniform } from '../../core/uniform';
 
interface Shown { o: THREE.Object3D; x: number; z: number; from: number; to: number; shade: number }
let M: Mats, guard: Guard | null = null, lights: THREE.Mesh | null = null, C: Ctx; const root = new THREE.Group(), shown: Shown[] = [], eyes: { g: THREE.Group; e: any }[] = [], points: number[] = [], tmp = new THREE.Vector3(); root.name = 'bridges';
const url = (f: string) => new URL(`bridges/${f}`, document.baseURI).href;
function geo(p: Part) { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(p.attrs)) g.setAttribute(k, new THREE.BufferAttribute(a.array, a.size, !!a.norm)); g.setIndex(new THREE.BufferAttribute(p.index, 1)); if ((p as any).parts) g.userData.parts = (p as any).parts; g.computeBoundingSphere(); g.computeBoundingBox(); for (const [k, a] of Object.entries(p.attrs)) (g.attributes[k] as any).still = a; (g.index as any).still = p; return g; }
function show(to: THREE.Object3D, o: THREE.Mesh, from: number, reach: number, shade: number) { const s = (o as any).boundingSphere ?? o.geometry.boundingSphere!; tmp.copy(s.center).add(o.position).applyMatrix4(to.matrixWorld); shown.push({ o, x: tmp.x, z: tmp.z, from: from ? from + s.radius : 0, to: reach + s.radius, shade: shade ? shade + s.radius : 0 }); }
function put(to: THREE.Object3D, p: Part, m: THREE.Material, reach = 1e9, shade = 700) { const o = new THREE.Mesh(geo(p), m); o.position.set(...p.at as [number, number, number]); o.castShadow = shade > 0; o.receiveShadow = true; o.name = `${p.name} ${p.tag ?? ''}`; o.matrixAutoUpdate = false; o.static = true; o.updateMatrix(); to.add(o); show(to, o, 0, reach, shade); return o; }
 
function crowd(to: THREE.Object3D, q: Many, m: THREE.Material) { const g = geo(q.part), e = new THREE.Matrix4(), r = new THREE.Euler(0, 0, 0, 'YXZ'), at = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), t = new THREE.Quaternion(); for (const run of q.runs) { const n = run.at.length / 5, o = new THREE.InstancedMesh(g, m, n); for (let k = 0; k < n; k++) { const [x, y, z, a, b] = run.at.subarray(k * 5, k * 5 + 5); r.set(b, a, 0); o.setMatrixAt(k, e.compose(at.set(x, y, z), t.setFromEuler(r), one)); } o.computeBoundingSphere(); o.castShadow = q.shadow; o.receiveShadow = true; o.name = q.name; o.matrixAutoUpdate = false; to.add(o); show(to, o, q.from, q.reach, q.shadow ? 60 : 0); } }
 
export function ways(ctx: Ctx, extra: any, marks: Mark[]): Way[] {
  const G = ctx.graph as any, out: Way[] = [], byId = new Map<number, number>(), off: number[] = []; let o = 0; if (extra) for (let k = 0; k < extra.a.e_id.length; k++) { byId.set(extra.a.e_id[k], k); off.push(o); o += extra.a.e_n[k]; }
  for (const e of G.edges as (Edge & { ys?: Float32Array })[]) { const id = e.id, k = byId.get(id); if (!(e.bridge && !e.tunnel) || e.cls.startsWith('motorway') || e.name === 'Clydeside Expressway' || k !== undefined && NAMED[extra.meta.marks[extra.a.mark[k]]]) continue; const n = k === undefined ? 0 : extra.a.e_n[k], cm = (a: Int16Array) => Float32Array.from(a.subarray(off[k!], off[k!] + n), v => v / 100); out.push({ id, a: e.a, b: e.b, name: e.name, cls: e.cls, pts: e.pts, at: e.at, len: e.len, ys: e.ys ?? new Float32Array([e.ya, e.yb]), slab: e.slab, wl: e.wl, wr: e.wr, walk: e.walk, lanes: e.lanes, oneway: e.oneway, deck: e.bridge, layer: k === undefined ? 1 : extra.a.layer[k], gl: k === undefined ? undefined : cm(extra.a.gl), gr: k === undefined ? undefined : cm(extra.a.gr), doors: doors(e) }); }
   
  function doors(e: Edge) { const l: number[] = []; for (const [n, y] of [[e.a, e.ya], [e.b, e.yb]]) for (const q of G.out[n]) { const f = G.edges[q] as Edge; if (f.bridge || f.tunnel) continue; const s = Math.min(28, f.len), p = G.along(f, f.a === n ? s : f.len - s); l.push(G.nx[n], G.nz[n], p.x, p.z, Math.max(f.wl, f.wr) * .95, y); } return l; }
  void marks; return out;
}
function frame(id: string, x: number, z: number, [dx, dz]: number[]) { const g = new THREE.Group(); g.name = id; g.position.set(x, 0, z); g.rotation.y = Math.atan2(-dx, -dz); root.add(g); g.updateMatrixWorld(true); const e = uniform(new THREE.Vector3()); eyes.push({ g, e }); return { g, e }; }
async function place(r: any) {
  const by: Record<string, THREE.Material> = { stone: M.stone, iron: M.iron, road: M.road, glass: M.lens, concrete: M.concrete, net: M.fence, fence: M.fence, lattice: M.lattice, rings: M.rings, quatre: M.quatre };
  for (const s of r.sites) { const { g, e } = frame(s.id, s.x, s.z, s.dir); for (const p of s.parts as Part[]) put(g, p, p.name === 'rope' ? M.ropes(e, 1) : by[p.name], p.tag === 'near' ? 160 : 1e9, p.name === 'road' || p.name === 'rope' || p.name === 'net' ? 0 : p.tag === 'near' ? 80 : 600); await C.rest(); for (const q of s.many as Many[]) crowd(g, q, by[q.mat]); for (let k = 0; k < s.glow.length; k += 4) { tmp.set(s.glow[k], s.glow[k + 1], s.glow[k + 2]).applyMatrix4(g.matrixWorld); points.push(tmp.x, tmp.y, tmp.z, s.glow[k + 3]); } await C.rest(); }
  for (const p of (r.roads ?? []) as Part[]) put(root, p, by[p.name], p.name === 'fence' ? 900 : 1e9, p.name === 'concrete' ? 500 : 0);
  for (const p of (r.quay ?? []) as Part[]) put(root, p, M.iron, 420, 90);
  if (points.length) { lights = glow(points, M.px, M.night, C.u.time); root.add(lights); }
}
export const feature: Feature = {
  name: 'bridges',
  async init(ctx) {
    C = ctx; M = materials(ctx); ctx.scene.add(root); let ok: () => void; ctx.wait(new Promise<void>(r => ok = r)); const extra = await import('../../core/pack').then(m => m.loadPacked(url('bridges.bin'))).then(p => p.meta.edges === ctx.graph.edges.length ? p : (console.warn('bridges.bin does not belong to this graph: run pipeline/x_bridges.py'), null)).catch(e => { console.error('bridges.bin', e); return null; }), marks: Mark[] = await fetch(url('marks.json')).then(r => r.json()).then(j => j.marks).catch(e => { console.error('marks.json', e); return []; });
    const quay = await fetch(url('quays.json')).then(r => r.json()).catch(e => { console.error('quays.json', e); return []; }), lift = .14, w = hire(() => new Worker(new URL('./work.ts', import.meta.url), { type: 'module' }));
    w.onmessage = async e => { const r = e.data; w.terminate(); for (const q of r.errors) console.error('bridges:', q); const t = performance.now(); await place(r); await C.rest(); guard = new Guard(r.rails, r.posts, r.floors, ctx, lift); Object.assign(feature, { guard, ms: { ...r.ms, place: Math.round(performance.now() - t) } }); ok(); }; w.onerror = e => { console.error('bridges worker', e.message); ok(); };
    const alone = ctx.params.get('bridge'); w.postMessage({ ways: alone ? [] : ways(ctx, extra, marks), extra: extra && { ...extra.a, ids: extra.a.e_id }, marks: alone ? marks.filter(m => alone.split(',').includes(m.id)) : marks, quay: alone ? [] : quay, lift });
  },
  step() { guard?.step(); },
  frame(_dt, ctx) {
    const c = ctx.camera, h = ctx.renderer.domElement.height || 810; M.px.value = 2 * Math.tan(c.fov * Math.PI / 360) / c.zoom / h; for (const q of eyes) q.e.value.copy(q.g.worldToLocal(tmp.copy(c.position))); if (lights) lights.visible = M.night.value > .02;
    for (const s of shown) { const d = Math.hypot(c.position.x - s.x, c.position.z - s.z), on = d >= s.from && d < s.to; if (s.o.visible !== on) s.o.visible = on; if (s.shade) s.o.castShadow = d < s.shade; }
  }
};
