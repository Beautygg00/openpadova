import type { Ctx } from '../../core/types'; import { loadPacked } from '../../core/pack';
export async function underfoot(ctx: Ctx) {
  const p = await loadPacked(new URL('bike/feel.bin', document.baseURI).href), n = p.meta.n as number, c = p.meta.cell as number, F = p.a.feel as Uint8Array, R = p.a.run as Int32Array, at = new Map<number, number>(); for (let k = 0; k < R.length; k += 3) at.set((R[k] + 512) * 1024 + R[k + 1] + 512, R[k + 2]);
  (ctx as any).underfoot = (x: number, z: number) => { const i = Math.floor(x / 256), j = Math.floor(z / 256), t = at.get((i + 512) * 1024 + j + 512); return t === undefined ? 0 : F[t * n * n + Math.min(n - 1, Math.floor((z - j * 256) / c)) * n + Math.min(n - 1, Math.floor((x - i * 256) / c))]; };
}
