import * as THREE from 'three/webgpu'; import type { Ctx, Feature } from '../../core/types'; import { uniform } from '../../core/uniform'; import { geometry } from '../../core/mesh'; import { T } from '../../core/tile'; import { SQUARE } from '../../core/parts'; import { tier } from '../../core/tiers'; import { insegne, materiali, pelli } from './material'; import type { Fatto } from './build';
interface Coppia { x: number; z: number; vero: THREE.Object3D; piano: THREE.Mesh; vicino: Uint8Array; lontano: Uint8Array; /** tutta insieme: le mesh piccole non sono divise in quadrati e resterebbero sempre accese */ intera: boolean }
let m: ReturnType<typeof materiali>, intero = false; const coppie = new Set<Coppia>();
/** Vicino la facciata vera, lontano quella piana: quadrato per quadrato, o tutta la tessera dove il disegno a pezzi non c'è. */
function scambia(p: Coppia, c: THREE.Vector3, r: number) {
  const intero = p.intera; let alcuni = 0; for (let k = 0; k < 16; k++) { const x = intero ? p.x : p.x + (k & 3) * SQUARE, z = intero ? p.z : p.z + (k >> 2) * SQUARE, s = intero ? T : SQUARE, d = Math.hypot(Math.max(x - c.x, 0, c.x - x - s), Math.max(z - c.z, 0, c.z - z - s)); if (p.vicino[k] ? d > r + 20 : d < r) { p.vicino[k] ^= 1; p.lontano[k] ^= 1; } alcuni += p.vicino[k]; }
  p.vero.visible = alcuni > 0; p.piano.visible = intero ? !alcuni : alcuni < 16;
}
const raggio = (ctx: Ctx) => Math.max(65, tier(ctx).houses);
export const feature: Feature = {
  name: 'palazzi',
  async init(ctx: Ctx) { const tex = await pelli(document.baseURI); m = materiali(tex, insegne(), { night: ctx.u.night ?? uniform(0) }); const b = (ctx.renderer as any).backend; intero = !b.isWebGPUBackend && !b._runs; },
  tile(t, ctx) {
    const b: Fatto | null = t.built.palazzi; if (!b || !m) return; const g = new THREE.Group(); g.name = 'palazzi'; g.position.set(t.data.x0, 0, t.data.z0); const metti = (q: any, mat: THREE.Material, su: THREE.Object3D, ombra: boolean) => { const o = new THREE.Mesh(geometry(q), mat); o.castShadow = ombra; o.receiveShadow = true; su.add(o); return o; };
    if (b.solidi) ctx.world.solid(t, 'palazzi', b.solidi); if (b.base) metti(b.base, m.mat, g, true); let c: Coppia | null = null; const piano = b.piano ? metti(b.piano, m.mat, g, true) : null;
    if (b.muri && piano) { const v = new THREE.Group(), intera = intero || !(b.piano as any).parts || !(b.muri as any).parts; metti(b.muri, m.mat, v, true); if (b.ferri) metti(b.ferri, m.ferro, v, ctx.quality !== 'low'); g.add(v); c = { x: t.data.x0, z: t.data.z0, vero: v, piano, vicino: new Uint8Array(16), lontano: new Uint8Array(16).fill(1), intera }; if (!intera) { for (const q of v.children) q.userData.want = c.vicino; piano.userData.want = c.lontano; } scambia(c, ctx.camera.position, raggio(ctx)); coppie.add(c); }
    return { object: g, dispose() { if (c) coppie.delete(c); g.traverse((o: any) => o.geometry?.dispose()); } };
  },
  frame(_, ctx) { const r = raggio(ctx); for (const c of coppie) scambia(c, ctx.camera.position, r); }
};
