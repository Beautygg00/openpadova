import * as THREE from 'three/webgpu'; import type { Ctx, Feature } from '../../core/types'; import { hire } from '../../core/net'; import { geometry } from '../../core/mesh'; import { light, material } from './material'; import { TEX } from './styles'; import { lean } from '../../core/image'; import { SQUARE } from '../../core/parts'; import { tier } from '../../core/tiers'; import type { Mesh } from '../../core/tile'; import type { Built } from './build';
let made: ReturnType<typeof material> | undefined;   const smallWalls = () => lean.on && (!here.params.has('cityOnly') || matchMedia('(pointer:coarse)').matches);
const size = () => smallWalls() ? 512 : 1024;
  export const blocksSkins = (): any => made?.skins;
 
async function skins(ctx: Ctx) {
  const w = hire(() => new Worker(new URL('./skins.worker.ts', import.meta.url), { type: 'module' })), urls = Object.keys(TEX).map(n => new URL(`blocks/${n}.webp`, document.baseURI).href), data = await new Promise<Uint8Array>((ok, no) => { w.onmessage = e => ok(e.data); w.onerror = no; w.postMessage({ urls, size: size(), small: smallWalls() }); }); w.terminate();
  const t = new THREE.DataArrayTexture(data as any, size(), size(), urls.length); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; made!.skins.value = t; const r = ctx.renderer as any; r.era = (r.era | 0) + 1;  
}
  export const PLAIN = { from: 150,   low: 70,   dot: .12 };
  interface Two { x: number; z: number; whole: Uint8Array; plain: Uint8Array; near: THREE.Mesh[]; far: THREE.Mesh[] }
const twos = new Set<Two>(), at = { x: 1e9, z: 1e9 }; let here: Ctx,   parted = true;
function share(t: Two) {
  const e = here.camera.position, { half, size } = tier(here).shade; let fine = 0; half.forEach((h, i) => { if (!i || 2 * h / size < PLAIN.dot) fine |= 1 << i; }); for (const m of t.near) m.userData.sun = fine; for (const m of t.far) m.userData.sun = 15 & ~fine;
  for (let k = 0; k < 16; k++) { const x = t.x + (k & 3) * SQUARE, z = t.z + (k >> 2) * SQUARE, d = Math.hypot(Math.max(x - e.x, 0, e.x - x - SQUARE), Math.max(z - e.z, 0, e.z - z - SQUARE)), was = t.whole[k], d0 = parted ? d : 0;   t.plain[k] = 1 - (t.whole[k] = d0 < (here.world.detailedFlight ? (here.params.has('mobile') ? 155 : 240) : here.quality === 'low' ? PLAIN.low : PLAIN.from) + (was ? 6 : 0) ? 1 : 0); }
}
export const feature: Feature = {
  name: 'blocks', init(c) { const ctx = here = c, all = () => { for (const t of twos) share(t); }; parted = !!(c.renderer as any).backend._runs || !!(c.renderer as any).backend.isWebGPUBackend; (globalThis as any).blocks = { PLAIN, all }; ctx.on('quality', all); ctx.on('look', () => { const e = ctx.camera.position; if (Math.hypot(e.x - at.x, e.z - at.z) > 4) { at.x = e.x; at.z = e.z; all(); } }); made = material(ctx.u.sunDir); ctx.wait(skins(ctx)); },
  tile(t) {
    const b: Built | null = t.built.blocks; if (!b || !made) return; const root = new THREE.Group(); root.name = 'blocks'; const hang = (list: Mesh[], cast: boolean) => list.map(p => { const m = new THREE.Mesh(geometry(p), made!.mat); m.name = 'blocks'; m.position.set(t.data.x0, 0, t.data.z0); m.receiveShadow = true; m.castShadow = cast; root.add(m); return m; }), near = hang(b.parts, t.lod === 0 || b.high > 24);
    let two: Two | null = null; if (b.plain) { two = { x: t.data.x0, z: t.data.z0, whole: new Uint8Array(16), plain: new Uint8Array(16), near, far: hang(b.plain, true) }; for (const m of near) m.userData.want = two.whole; for (const m of two.far) m.userData.want = two.plain; twos.add(two); share(two); } return { object: root, dispose() { if (two) twos.delete(two); for (const m of root.children as THREE.Mesh[]) m.geometry.dispose(); } };
  },
  frame(_, ctx) { const u = ctx.u as any, s = u.sunColor?.value, k = u.skyColor?.value; if (s) light.sun.value.setRGB(s.x, s.y, s.z); if (k) light.sky.value.setRGB(k.x, k.y, k.z); const night = u.night?.value ?? 0; light.lamp.value = 3 + 6.5 * night; light.eve.value = 1 + 2.4 * night;   }
};
