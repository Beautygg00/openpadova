import { loadPacked } from './pack';

 
export const LOOK = {
    DWARF: 0,   STUMPS: 1,   RAILED: 2,   AREA: 3,
  PRIVET: 4,   BEECH: 5, BRICK: 6, ROUGHCAST: 7,   COURTBRICK: 8,   RUBBLE: 9,
  BOARDS: 10,   RANCH: 11, PALISADE: 12, CHAIN: 13,   MESH: 14,   PARK: 15,   KNEE: 16, HOARDING: 17,   RETAIN: 18,
    FLATBAR: 19, LEYLANDII: 20,   WIRE: 21,
} as const;


export const THING = { POLES: 0, BINSHED: 1, WHEELIE: 2, BIGBIN: 3, SOFA: 4, MATTRESS: 5, TIP: 6, BUSH: 7, CONIFER: 8, BUDDLEIA: 9, RUBBLE: 10, POOL: 11, WEEDS: 12, TROLLEY: 13, PALLETS: 14, PLANTER: 15, KEGS: 16, CRATES: 17, CAGE: 18, CARTONS: 19, CONES: 20, BARRIER: 21, TICKETS: 22, PIER: 23,
  ROLLER: 32, DOOR: 33, PIPE: 34, DUCT: 35, AIRCON: 36, LAMP: 37, ESCAPE: 38, VENT: 39, CABLES: 40, STEPS: 41 } as const;

 
export interface Yard {
    l: Uint16Array; look: Uint8Array; tall: Uint8Array; tone: Uint8Array; of: Uint16Array;
    p: Uint16Array; half: Uint16Array; stuff: Uint8Array; shade: Uint8Array;
    g: Uint16Array; yaw: Uint8Array; what: Uint8Array; seed: Uint8Array; size: Uint8Array;
    kind: Uint8Array; t: Int16Array; thick: Uint8Array; high: Uint16Array; wide: Uint8Array;
}
 
export const PARTS: [string, string, number, number][] = [['yl', 'l_at', 0, 4], ['yk', 'l_look', 0, 1], ['yh', 'l_high', 0, 1], ['yt', 'l_tone', 0, 1], ['yo', 'l_of', 0, 1], ['yp', 'p_at', 1, 4], ['yw', 'p_half', 1, 1], ['yf', 'p_stuff', 1, 1], ['ys', 'p_shade', 1, 1], ['yg', 'g_at', 2, 2], ['yy', 'g_yaw', 2, 1], ['yq', 'g_what', 2, 1], ['ye', 'g_seed', 2, 1], ['yz', 'g_size', 2, 2]];
const none8 = new Uint8Array(0), none16 = new Uint16Array(0), shape = (q: Record<string, any>): Yard => ({ l: q.yl, look: q.yk, tall: q.yh, tone: q.yt, of: q.yo, p: q.yp, half: q.yw, stuff: q.yf, shade: q.ys, g: q.yg, yaw: q.yy, what: q.yq, seed: q.ye, size: q.yz, kind: none8, t: new Int16Array(0), thick: none8, high: none16, wide: none8 });
const all = new Map<string, Yard>(), url = import.meta.env?.DEV ? new URL('/yards/yards.bin', self.location.origin) : null;
 
export const ready = !url ? Promise.resolve() : loadPacked(url.href).then(({ a }) => { if (!a.l_at) return; for (let k = 0; k < a.run.length; k += 8) { const r = a.run.subarray(k, k + 8), q: Record<string, any> = {}; for (const [to, from, w, n] of PARTS) q[to] = (a[from] as any).subarray(r[2 + w * 2] * n, (r[2 + w * 2] + r[3 + w * 2]) * n); all.set(`${r[0]}_${r[1]}`, shape(q)); } }).catch(e => console.error('no gardens', e));
export function yard(i: number, j: number, a: Record<string, any>): Yard | null { return a.yl ? shape(a) : all.get(`${i}_${j}`) ?? null; }
 
export const metres = (q: number) => q / 200 - 32;

 
export interface Line { x0: number; z0: number; x1: number; z1: number; look: number; high: number; stone: number; street: boolean; second: boolean; house: number; id: number }
export function lines(y: Yard): Line[] {
  const out: Line[] = [];
  for (let k = 0; k < y.look.length; k++) { const t = y.tone[k], a = y.l.subarray(k * 4, k * 4 + 4); out.push({ x0: metres(a[0]), z0: metres(a[1]), x1: metres(a[2]), z1: metres(a[3]), look: y.look[k], high: y.tall[k] / 20, stone: t & 3, street: (t & 4) > 0, second: (t & 8) > 0, house: y.of[k] === 65535 ? -1 : y.of[k], id: (t >> 4) * 7919 + (y.of[k] === 65535 ? (a[0] >> 7) * 31 + (a[1] >> 7) * 131 : y.of[k] * 17) }); }
  return out;
}
 
export interface Patch { ax: number; az: number; bx: number; bz: number; hw: number; what: number; tone: number }
export function patches(y: Yard): Patch[] {
  const out: Patch[] = []; for (let k = 0; k < y.stuff.length; k++) { const a = y.p.subarray(k * 4, k * 4 + 4); out.push({ ax: metres(a[0]), az: metres(a[1]), bx: metres(a[2]), bz: metres(a[3]), hw: y.half[k] / 100, what: y.stuff[k], tone: y.shade[k] / 100 }); } return out;
}
export interface Thing { x: number; z: number; yaw: number; what: number; seed: number; a: number; b: number }
export function things(y: Yard): Thing[] { const out: Thing[] = []; for (let k = 0; k < y.what.length; k++) out.push({ x: metres(y.g[k * 2]), z: metres(y.g[k * 2 + 1]), yaw: y.yaw[k] / 256 * Math.PI * 2, what: y.what[k], seed: y.seed[k], a: y.size[k * 2] / 10, b: y.size[k * 2 + 1] / 10 }); return out; }

 
export interface Plot { id: number; x: number; z: number; ux: number; uz: number; vx: number; vz: number; deep: number; half: number; patio: number; a: number; b: number; out: number; what: number; base: number; tone: number; left: number; right: number; end: number }
export function plots(y: Yard): Plot[] { return patches(y).map((q, id) => { const l = Math.hypot(q.bx - q.ax, q.bz - q.az) || 1, ux = (q.bx - q.ax) / l, uz = (q.bz - q.az) / l; return { id, x: q.ax + ux * 1.2, z: q.az + uz * 1.2, ux, uz, vx: -uz, vz: ux, deep: l - 1.5, half: q.hw - .15, patio: 0, a: 0, b: 0, out: 0, what: 0, base: q.what, tone: q.tone, left: 0, right: 0, end: 0 }; }); }
 
export interface Front { id: number; x: number; z: number; ux: number; uz: number; nx: number; nz: number; a: number; b: number; deep: number; what: number; tone: number }
export function fronts(_t: unknown, _house: unknown): Front[] { return []; }
