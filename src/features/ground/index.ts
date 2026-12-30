import * as THREE from 'three/webgpu'; import type { Ctx, Feature } from '../../core/types'; import { geometry } from '../../core/mesh'; import { picked, tier } from '../../core/tiers'; import { lean, pixels as unpacked } from '../../core/image'; import { groundMaterial } from './shader'; import { HIGH, WIDE } from './marks'; import { Near } from './near'; import { noise } from './noise';
  const KERBS = { high: 75, mid: 45, low: 20 };
  const COLOURS = 16;
const LAYERS = /Mobi|Android|iPhone|iPad/.test(navigator.userAgent) && !/mid|high/.test(picked.q) ? 64 : 128,   SIZE = WIDE * HIGH * 4, base = () => new URL('ground/', document.baseURI).href;
const data = new THREE.DataArrayTexture(new Uint32Array(SIZE * LAYERS), WIDE, HIGH, LAYERS); data.format = THREE.RGBAIntegerFormat; data.type = THREE.UnsignedIntType; data.minFilter = data.magFilter = THREE.NearestFilter; data.needsUpdate = true; data.userData.sparse = true;
const free: number[] = []; for (let k = LAYERS - 1; k > 0; k--) free.push(k);        
const pixels = async (name: string, w = 0, h = 0) => (await unpacked(base() + name, w, h)).data;
const tuned = <X extends THREE.Texture>(t: X, sharp = 8) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = sharp; t.needsUpdate = true; return t; };
 
async function stuffs(C: number, H: number, sharp: number) {
  const colour = new Uint8Array(C * C * 4 * COLOURS), bumps = new Uint8Array(H * H * 4 * COLOURS);
  await Promise.all(Array.from({ length: COLOURS }, async (_, k) => {
    const [c, n] = await Promise.all([pixels(`l${k}.webp`, C, C), pixels(`n${k}.webp`, H * 3, H)]); colour.set(c, C * C * 4 * k); let o = H * H * 4 * k;
    for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) { const p = (y * H * 3 + x) * 4; bumps[o++] = n[p]; bumps[o++] = n[p + H * 4]; bumps[o++] = n[p + H * 8]; bumps[o++] = 255; }
  }));
  const ct = new THREE.DataArrayTexture(colour, C, C, COLOURS); ct.colorSpace = THREE.SRGBColorSpace; return { colour: tuned(ct, sharp), bumps: tuned(new THREE.DataArrayTexture(bumps, H, H, COLOURS), sharp) };
}
 
async function sheets(S: number) {
  const out = new Uint8Array(S * S * 4 * 3); const put = async (name: string, layer: number, channel: number) => { const d = await pixels(name, S, S), o = S * S * 4 * layer + channel; for (let k = 0, n = S * S * 4; k < n; k += 4) out[o + k] = d[k]; };
  await Promise.all([put('marks.webp', 2, 0), ...[0, 1, 2, 3].flatMap(k => [put(`wear${k}.webp`, 0, k), put(`stain${k}.webp`, 1, k)])]); return tuned(new THREE.DataArrayTexture(out, S, S, 3), 8);
}
let mat: THREE.MeshStandardNodeMaterial, near: Near | undefined;
export const feature: Feature & { stats: { full: number; lists: number } } = {
  name: 'ground', stats: { full: 0, lists: 0 },        
  async init(ctx: Ctx) {
    const poor = ctx.quality === 'low', C = lean.on ? 256 : poor ? 512 : 1024, hum = noise(), [s, sheet] = await Promise.all([stuffs(C, ctx.quality === 'high' ? C : C / 2, poor ? 2 : 8), sheets(ctx.params.has('mobile') ? 512 : poor ? 1024 : 2048)]);
    mat = groundMaterial({ ...s, sheets: sheet, noise: hum, data }); if (!poor) ctx.scene.add((near = new Near(hum, ctx)).group);
  },
  frame(_, ctx) { if (!near) return; near.group.visible = tier(ctx).under; if (near.group.visible) near.frame(ctx); },
  tile(t, ctx) {
    const b = t.built.ground; if (!b || !mat) return; t.data.ramps = b.ramps; (t.data as any).kinds = b.kinds;       
    const layer = free.pop() ?? 0, stats = feature.stats, c = b.ground.attrs.cls.array as Uint8Array; for (let k = 3; k < c.length; k += 4) c[k] = layer; stats.full = Math.max(stats.full, b.ground.full); stats.lists = Math.max(stats.lists, b.ground.lists);
    if (layer) { (data.image.data as unknown as Uint32Array).set(b.data, layer * SIZE); data.addLayerUpdate(layer); data.needsUpdate = true; }
    const paint = (m: any) => { const a = m.attrs.cls.array as Uint8Array; for (let k = 3; k < a.length; k += 4) a[k] = layer; return geometry(m); }, g = geometry(b.ground, t)  , m = new THREE.Mesh(g, mat); m.position.set(t.data.x0, 0, t.data.z0); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
    let s: THREE.Mesh | null = null; if (b.stones && layer) { s = new THREE.Mesh(paint(b.stones), mat); s.name = 'kerbs'; s.receiveShadow = true; s.userData.reach = KERBS[ctx.quality]; m.add(s);   }
    const key = `${t.i}_${t.j}`, mine = { data: t.data, litter: b.litter, kinds: b.kinds }; if (t.lod === 0) near?.tiles.set(key, mine); else near?.tiles.delete(key); if (near) near.stale = true;
    return { object: m, dispose() { const n = near; if (n && n.tiles.get(key) === mine) n.tiles.delete(key); g.dispose(); s?.geometry.dispose(); if (layer) free.push(layer); } };
  },
};
