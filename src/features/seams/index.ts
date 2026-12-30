import * as THREE from 'three/webgpu'; import type { Ctx, Feature } from '../../core/types'; import { geometry } from '../../core/mesh'; import { film } from './material';
  const REACH = { high: 95, mid: 60, low: 30 }; let mat: THREE.Material;
export const feature: Feature & { stats: any } = {
  name: 'seams', stats: { tiles: 0, metres: 0 },
  init(ctx: Ctx) { mat = film(REACH[ctx.quality]); },
  tile(t, ctx) {
    const b = t.built.seams; if (!b?.film || !mat) return; feature.stats.tiles++; feature.stats.metres += b.long; const m = new THREE.Mesh(geometry(b.film), mat); m.name = 'seams'; m.position.set(t.data.x0, 0, t.data.z0); m.renderOrder = 1; m.receiveShadow = true; m.userData.reach = REACH[ctx.quality];
    return { object: m, dispose() { m.geometry.dispose(); } };
  }
};
