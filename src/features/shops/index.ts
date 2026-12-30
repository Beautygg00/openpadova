import * as THREE from 'three/webgpu'; import type { Ctx, Feature } from '../../core/types'; import type { Solid } from '../../core/world'; import { geometry } from '../../core/mesh'; import { T } from '../../core/tile'; import { maps, materials } from './material'; import { away, evening } from './clock'; import { RUN } from './turns';
let m: ReturnType<typeof materials>; interface Near { x: number; z: number; solids: Solid[];   turns: Int8Array; body: THREE.Mesh } const near = new Set<Near>(), held: Solid[] = []; let tick = 0;
import { tier } from '../../core/tiers';
function hold(ctx: Ctx) { for (const s of held) ctx.world.moving.delete(s); held.length = 0; const { x, z } = ctx.ride; for (const n of near) { if (x < n.x - 24 || x > n.x + T + 24 || z < n.z - 24 || z > n.z + T + 24) continue; for (let k = 0; k < n.solids.length; k++) { const s = n.solids[k]; if ((n.turns[k] < 0 || !away(n.turns[k])) && Math.abs(s.x - x) < 16 && Math.abs(s.z - z) < 16) { held.push(s); ctx.world.moving.add(s); } } } }
function runs(b: any): Int8Array { const R: Float32Array = b.crates, turns = new Int8Array(b.solids.length / 3).fill(-1); for (let k = 0; k < R.length; k += RUN) turns.fill(R[k], R[k + 5], R[k + 6]); return turns; }
export const feature: Feature = {
  name: 'shops',
  async init(ctx) { m = materials(await maps(), ctx.u as any); (feature as any).m = m; },
  tile(t, ctx) {
    const b = t.built.shops; if (!b?.joinery) return; const turns = b.crates && b.solids ? runs(b) : new Int8Array(0), g = new THREE.Group(); g.position.set(t.data.x0, 0, t.data.z0); const body = new THREE.Mesh(geometry(b.joinery), m.joinery); body.receiveShadow = true; g.add(body); let n: Near | null = null;
    if (b.glass) { const a = new THREE.Mesh(geometry(b.glass), m.glass); a.receiveShadow = true; g.add(a); } if (b.letters) { const a = new THREE.Mesh(geometry(b.letters), m.letters); a.receiveShadow = true; a.renderOrder = 2; g.add(a); }
    if (b.solids) { const a = b.solids, solids: Solid[] = []; for (let k = 0; k < a.length; k += 3) solids.push({ x: a[k], z: a[k + 1], r: a[k + 2], kind: 'cafe' }); near.add(n = { x: t.data.x0, z: t.data.z0, solids, turns, body }); } void ctx; return { object: g, dispose() { if (n) near.delete(n); g.traverse((o: any) => o.geometry?.dispose()); } };
  },
  frame(dt, ctx) { const c = ctx.camera; evening(ctx, dt); m.pix.value = 2 * Math.tan(c.fov * Math.PI / 360) / ctx.renderer.domElement.height; if (tick++ % 12) return; hold(ctx); const r = tier(ctx).shops; for (const n of near) n.body.castShadow = Math.hypot(Math.max(n.x - c.position.x, 0, c.position.x - n.x - T), Math.max(n.z - c.position.z, 0, c.position.z - n.z - T)) < r; }
};
