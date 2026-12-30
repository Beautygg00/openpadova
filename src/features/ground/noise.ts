import * as THREE from 'three/webgpu';
let made: THREE.DataTexture | undefined;
export function noise(): THREE.DataTexture {
  if (made) return made;
  const S = 256, out = new Uint8Array(S * S * 4); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let c = 0; c < 4; c++) {
    const sum = new Float32Array(S * S); let lo = 9, hi = -9;
    for (let f = [4, 6, 5, 16][c], a = 1; f <= 128; f *= 2, a *= .55) { const g = Float32Array.from({ length: f * f }, rnd); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S * f, v = y / S * f, i = u | 0, j = v | 0, s = u - i, t = v - j, p = s * s * (3 - 2 * s), q = t * t * (3 - 2 * t), I = (i + 1) % f, J = (j + 1) % f; sum[y * S + x] += a * ((g[j * f + i] * (1 - p) + g[j * f + I] * p) * (1 - q) + (g[J * f + i] * (1 - p) + g[J * f + I] * p) * q); } }
    for (const v of sum) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let k = 0; k < sum.length; k++) out[k * 4 + c] = (sum[k] - lo) / (hi - lo) * 255;
  }
  const t = made = new THREE.DataTexture(out, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}
