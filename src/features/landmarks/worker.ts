import { loadPacked } from '../../core/pack'; import { lift, T, TileData } from '../../core/tile'; import { Shape, type Landmark } from './kit';
const files = import.meta.glob('./places/*.ts'), all: Landmark[] = [], tiles = new Map<string, Promise<TileData | null>>();
export interface Told {   file: string; key: string; name: string; x: number; z: number; yaw: number; r: number; h: number; near: number; mid: number; clocks?: Landmark['clocks']; neon?: Landmark['neon']; look?: Landmark['look']; floor: boolean }
async function list(only: string[] | null): Promise<{ list: Told[]; bad: string[] }> {
  const found: Told[] = [], bad: string[] = [], names = Object.keys(files).filter(f => { const id = f.slice(9, -3); return only ? only.includes(id) : id !== 'example' && id !== 'samples'; }).sort();
  if (only) for (const id of only) if (!files[`./places/${id}.ts`]) bad.push(`there is no places/${id}.ts`);
  const mods = await Promise.all(names.map(f => files[f]().catch(e => { bad.push(`${f}: ${e?.stack ?? e}`); return {}; }))) as Record<string, any>[];
  mods.forEach((m, k) => { for (const [key, L] of Object.entries(m)) { if (!L || typeof L.build !== 'function' || !Number.isFinite(L.x)) continue; all.push(L); found.push({ file: names[k].slice(9, -3), key, name: L.name, x: L.x, z: L.z, yaw: L.yaw, r: L.r, h: L.h, near: L.near, mid: L.mid, clocks: L.clocks, neon: L.neon, look: L.look, floor: !!L.floor }); } });
  return { list: found, bad };
}
const tile = (base: string, i: number, j: number) => { const k = `${i}_${j}`; let t = tiles.get(k); if (!t) tiles.set(k, t = loadPacked(`${base}${k}.bin`).then(p => new TileData(i, j, p), () => null)); return t; };
self.onmessage = async (e: MessageEvent) => {
  const { id, n, lod, base, have, low } = e.data, send = (m: any, t: Transferable[] = []) => (self as any).postMessage({ id, ...m }, t); if (e.data.list !== undefined) { send(await list(e.data.list)); return; }
  const L = all[n];
  try {
    const got = new Map<string, TileData>(), asked: Promise<void>[] = [], r = L.land, a = L.yaw * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), there = (X: number, Z: number) => got.get(`${Math.floor(X / T)}_${Math.floor(Z / T)}`), at = (x: number, z: number) => { const X = L.x + x * c + z * s, Z = L.z - x * s + z * c; return [X, Z, there(X, Z)] as const; };
    for (let i = Math.floor((L.x - r) / T); i <= Math.floor((L.x + r) / T); i++) for (let j = Math.floor((L.z - r) / T); j <= Math.floor((L.z + r) / T); j++) if (have.includes(`${i}_${j}`)) asked.push(tile(base, i, j).then(t => { if (t) got.set(`${i}_${j}`, t); }));
    await Promise.all(asked); const mid = there(L.x, L.z), y = L.y ?? (mid ? mid.height(L.x, L.z) + lift(mid.surface(L.x, L.z)) : low) + (L.up ?? 0), t0 = performance.now();
    const shape = new Shape(lod, (x, z) => { const [X, Z, t] = at(x, z); return t ? t.height(X, Z) + lift(t.surface(X, Z)) - y : 0; }, (x, z) => { const [X, Z, t] = at(x, z); return t ? t.surface(X, Z) : 10; }); L.build(shape); const out = shape.done(), ms = performance.now() - t0;
    send({ n, lod, ms, y, out, solids: lod ? null : shape.solids }, [out.position, out.normal, out.color, out.kind, out.win, out.more, out.uv, out.index].map(b => b.buffer));
  } catch (x: any) { send({ n, lod, error: String(x?.stack ?? x) }); }
};
