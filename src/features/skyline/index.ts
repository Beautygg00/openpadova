import * as THREE from 'three/webgpu'; import type { Ctx, Feature } from '../../core/types'; import { geometry } from '../../core/mesh'; import { hire } from '../../core/net'; import { lean } from '../../core/image'; import { Cranes } from './cranes'; import { LOOK, materials, px } from './material'; import { Puffs } from './puffs';
let worker: Worker, mats: ReturnType<typeof materials>, puffs: Puffs, cranes: Cranes | null = null, ids = 0, perches: Set<Float32Array>; const waiting = new Map<number, (m: any) => void>();   export const seen = { flags: [] as number[][], tiles: 0, things: 0, triangles: 0, ms: 0, page: 0 };
 
const roofs = (b: any) => [b.blocks?.walls, b.tenements?.detail ?? b.tenements?.plain, b.homes?.detail ?? b.homes?.plain, b.buildings?.walls].filter(m => m?.attrs?.position && m.index).map(m => ({ pos: m.attrs.position.array, index: m.index }));
  const queue: { id: number; near: number; send: any[] }[] = []; const NEAR = 120, PIECE = 1.2e6;
function post() { let b = queue[0]; if (!b) return; for (const q of queue) if (q.near < b.near) b = q; let room = 2.4e6; while (room > 0 && b.send.length) { const m = b.send[0]; if (!m.all) { worker.postMessage(m); b.send.shift(); break; } const from = m.done as number, n = Math.min(m.all.length - from, PIECE / m.all.BYTES_PER_ELEMENT | 0), part = m.all.slice(from, from + n); worker.postMessage({ id: b.id, solid: m.solid, name: m.name, from, long: m.all.length, part }, [part.buffer]); m.done += n; room -= part.byteLength; if (m.done >= m.all.length) b.send.shift(); } if (!b.send.length) queue.splice(queue.indexOf(b), 1); }
export const feature: Feature = {
  name: 'skyline',
  init(ctx: Ctx) {
    mats = materials(ctx); puffs = new Puffs(ctx); ctx.scene.add(puffs.mesh); perches = (ctx as any).perches ??= new Set<Float32Array>(); worker = hire(() => new Worker(new URL('./work.worker.ts', import.meta.url), { type: 'module' })); worker.onmessage = ({ data }) => { const f = waiting.get(data.id); waiting.delete(data.id); if (data.error) console.warn('skyline', data.error); else f?.(data); };
    (window as any).skyline = { seen, LOOK, puffs, get cranes() { return cranes; } };
  },
  tile(t, ctx) {
    const solids = roofs(t.built); if (!solids.length) return; const id = ++ids, d = t.data, a: Record<string, any> = { h: d.a.h }; for (const k in d.a) if (k.startsWith('b_')) a[k] = d.a[k]; const meta = Object.fromEntries(Object.entries(d.meta).filter(([k]) => k.startsWith('b_'))), dress = [t.built.blocks?.dress ?? null, t.built.tenements?.dress ?? null], c = ctx.camera.position;
    const g = new THREE.Group(), made: THREE.Mesh[] = []; g.name = 'skyline'; g.position.set(d.x0, 0, d.z0); let gone = false, mine: number[] | null = null, lines: Float32Array | null = null;
    waiting.set(id, m => { if (gone) return; seen.tiles++; seen.flags = [...seen.flags, ...m.flags].slice(-200); seen.things += m.n; seen.ms = Math.max(seen.ms, m.ms); for (const { mesh, soft, small } of m.out) { seen.triangles += mesh.index.length / 3; const mat = soft ? mats.soft : mats.solid, o = new THREE.Mesh(geometry(mesh), mat); o.name = mat.name; o.receiveShadow = true; o.castShadow = t.lod === 0 && !small; if (small) o.userData.reach = NEAR; o.static = true; made.push(o); g.add(o); } g.updateMatrixWorld(true); if (m.puffs.length) puffs.add(mine = m.puffs); if (m.perches.length) perches.add(lines = m.perches); });
    const job = { id, near: Math.hypot(d.x0 + 128 - c.x, d.z0 + 128 - c.z), send: [...solids.flatMap((q, solid) => [{ solid, name: 'pos', all: q.pos, done: 0 }, { solid, name: 'index', all: q.index, done: 0 }]), { id, key: `${t.i}_${t.j}`, lod: lean.on ? 1 : t.lod  , i: t.i, j: t.j, a, meta, dress }] }; queue.push(job);
    return { object: g, dispose() { gone = true; waiting.delete(id); const k = queue.indexOf(job); if (k >= 0) { queue.splice(k, 1); worker.postMessage({ id, drop: true }); } if (mine) puffs.remove(mine); if (lines) perches.delete(lines); for (const m of made) m.geometry.dispose(); } };
  },
  frame(dt, ctx) {
    if (queue.length) { const at = performance.now(); post(); seen.page = Math.max(seen.page, performance.now() - at); }
    px.value = 2 * Math.tan(ctx.camera.fov * Math.PI / 360) / ctx.camera.zoom / Math.max(1, ctx.renderer.domElement.height); puffs.frame(ctx.camera.position);
    if (!cranes && (ctx.world as any).hills) { const w = ctx.world as any; cranes = new Cranes(ctx.u, px, mats.solid, (x, z) => (w.height?.(x, z) ?? 10) || 10, perches); ctx.scene.add(cranes.root); } cranes?.frame(dt, ctx.time); }
};
