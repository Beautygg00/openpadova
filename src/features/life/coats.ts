import * as THREE from 'three';
export const Z = { body: 0, head: 1, neck: 2, wing: 3, flight: 4, tip: 5, tail: 6, bill: 7, cere: 8, eye: 9, pupil: 10, leg: 11, under: 12, claw: 13, mark: 14, ear: 15 } as const;
export const ZONES = 16, COATS = 96;
export const P = { plain: 0, fade: 1, bars: 2, chequer: 3, shimmer: 4, band: 5, gloss: 6, speckle: 7, feathers: 8, pied: 9, fur: 10, rings: 11, saddle: 12, billspot: 13, mantle: 14, mirror: 15, edge: 16, speculum: 17, belly: 18, pie: 19 } as const;
export type Zone = [pattern: number, a: string, b?: string, rough?: number];
export type Coat = Partial<Record<keyof typeof Z, Zone>>;
export const table = new Float32Array(ZONES * 2 * COATS * 4);
export const coatTexture = new THREE.DataTexture(table, ZONES * 2, COATS, THREE.RGBAFormat, THREE.FloatType);
coatTexture.needsUpdate = true;
let next = 0;
const c = new THREE.Color();
export function coat(k: Coat): number {
  const row = next++; if (row >= COATS) throw new Error('coats: table full');
  for (const [name, z] of Object.entries(Z)) {
    const q = k[name as keyof typeof Z] ?? k.body!, o = (row * ZONES * 2 + z * 2) * 4;
    c.set(q[1]); table.set([c.r, c.g, c.b, q[0]], o); c.set(q[2] ?? q[1]); table.set([c.r, c.g, c.b, q[3] ?? .7], o + 4);
  }
  coatTexture.needsUpdate = true; return row;
}
