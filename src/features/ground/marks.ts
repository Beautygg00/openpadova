import { loadPacked } from '../../core/pack';

 
export const BED = 0;
 
export const LINE = 1;
 
export const DOUBLE = 2;
 
export const DISC = 3;
 
export const SYM = 4;
 
export const SURF = 6;
 
export const BASIN = 7;
 
export const PLATE = 8;
 
export const EDGE = 9;
 
export const NEAR = 10;
 
export const PLOT = 11;
 
export const ZIG = 12;
 
export const HATCH = 13;
 
export const MAT = 14;
 
export const TACT = 15;
 
export const PATCH = 16;
 
export const BAND = 17;
 
export const FOOT = 18;
 
export const LOOKS = { USUAL: 0, DARK: 1, PALE: 2, MIXED: 3, GRANITE: 4, SETTS: 5 } as const;
 
export const RAMP = 40, KERB = 41;
 
export const PAVE = { TARMAC: 0, SLABS: 1, SMALL: 2, FLAGS: 3, GRANITE: 4, BLOCKS: 5, CONCRETE: 6, VERGE: 7 } as const;

 
export const WIDE = 64, HIGH = 192, HEAD = 1024, ROOM = WIDE * HIGH - HEAD, MOST = 96;

export interface Marks { n: number; w: Uint32Array[]; at: number; variant: Uint8Array | null }
const runs = new Map<string, [number, number, number]>(); let W: Uint32Array[] = [], V = new Uint8Array(0);
const url = import.meta.env.DEV ? new URL('/ground/marks.bin', self.location.origin) : new URL('../ground/marks.bin', self.location.href);

function unfold(a: Record<string, any>) {
  const n = a.ax.length / 2, w = a.w as Uint8Array, un = (p: Uint8Array, k: number) => { const z = p[k] | p[k + n] << 8; return z >>> 1 ^ -(z & 1); }; W = [0, 1, 2, 3].map(() => new Uint32Array(n)); V = a.var; let x = 0, z = 0;
  for (let k = 0; k < n; k++) {
    x = x + un(a.ax, k) & 65535; z = z + un(a.az, k) & 65535; W[0][k] = x | z << 16; x = x + un(a.bx, k) & 65535; z = z + un(a.bz, k) & 65535; W[1][k] = x | z << 16;
    W[2][k] = w[k] | w[k + n] << 8 | w[k + n * 2] << 16 | w[k + n * 3] << 24; W[3][k] = w[k + n * 4] | w[k + n * 5] << 8 | w[k + n * 6] << 16 | w[k + n * 7] << 24;
  }
  for (let k = 0; k < a.run.length; k += 5) runs.set(`${a.run[k]}_${a.run[k + 1]}`, [a.run[k + 2], a.run[k + 3], a.run[k + 4]]);
}
 
export const ready = !import.meta.env.DEV ? Promise.resolve() : loadPacked(url.href).then(({ a }) => unfold(a)).catch(e => console.warn('ground: no marks', e));
 
export function marksOf(i: number, j: number, own?: Record<string, any>): Marks {
  if (own?.gm0) { const w = [own.gm0, own.gm1, own.gm2, own.gm3].map(h => new Uint32Array(h.slice().buffer)); return { n: w[0].length, w, at: 0, variant: own.gmv ?? null }; }
  const r = runs.get(`${i}_${j}`); return r ? { n: r[1], w: W, at: r[0], variant: r[2] < 0 ? null : V.subarray(r[2] * 4096, r[2] * 4096 + 4096) } : { n: 0, w: W, at: 0, variant: null };
}
 
export const enc = (v: number) => Math.min(Math.max(Math.round((v + 32) * 200), 0), 65535), dec = (q: number) => q / 200 - 32;
