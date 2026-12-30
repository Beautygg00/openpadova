import { KERB, type Mesh, type TileData } from '../../core/tile'; import { buildings } from '../../core/shapes'; import { LOOK, THING, lines, ready, things, yard, type Line, type Thing, type Yard } from '../../core/yards'; import { drawLine, gate, type Piece } from './lines'; import { Pen, type High } from './pen'; import { drawThing } from './things'; import { drawFitting } from './fittings';
await ready;
interface Door { x: number; z: number; nx: number; nz: number; wide: number; out?: number; back?: boolean; kind?: string }
const askers: ((b: any, t: TileData) => Door[])[] = await Promise.all(Object.values(import.meta.glob('../{tenements,homes}/doors.ts')).map(f => (f as any)().then((m: any) => m.doors).catch(() => null))).then(l => l.filter(Boolean));
export interface Built { solid: Mesh | null; holes: Mesh | null;   hard: Float32Array | null }
export function build(t: TileData, lod: 0 | 1): Built | null {
  const y = yard(t.i, t.j, t.a); if (!y) return null; const high: High = (x, z) => { const X = t.x0 + x, Z = t.z0 + z; return t.height(X, Z) + (x > 0 && z > 0 && x < 256 && z < 256 && t.surface(X, Z) === 0 ? 0 : KERB); }; return draw(y, high, lod === 0, doorsOf(t, y));
}
function doorsOf(t: TileData, y: Yard): Map<number, Door[]> {
  const out = new Map<number, Door[]>(), asked = new Set(y.of); asked.delete(65535); if (!asked.size) return out;
  for (const b of buildings(t)) { if (!asked.has(b.n)) continue; let d: Door[] = []; for (const f of askers) { try { d = f(b, t) ?? []; } catch { d = []; } if (d.length) break; }
    if (!d.length) { const { pts, face } = b.rings[0], n = face.length; let best = 0; for (let k = 0; k < n; k++) { const m = (k + 1) % n, dx = pts[m * 2] - pts[k * 2], dz = pts[m * 2 + 1] - pts[k * 2 + 1], l = Math.hypot(dx, dz); if (face[k] === 1 && l > best) { best = l; d = [{ x: pts[k * 2] + dx / 2, z: pts[k * 2 + 1] + dz / 2, nx: dz / l, nz: -dx / l, wide: 1.2 }]; } } } out.set(b.n, d); } return out;
}
export function draw(y: Yard, high: High, near: boolean, doors: Map<number, Door[]>): Built | null {
  const s = new Pen(), h = new Pen(), hard: number[] = [];
  for (const l of lines(y)) for (const p of pieces(l, doors.get(l.house) ?? [])) { drawLine(s, h, p, near, high); if (near && p.high > .3) hard.push(p.x0, p.z0, p.x1, p.z1, .12); }
  if (near) for (const l of lines(y)) if (!l.second && gated(l)) gates(l, doors.get(l.house) ?? []);
  for (const q of things(y)) { if (near) stand(q); (q.what >= 32 ? drawFitting : drawThing)(s, h, q, near, high); }
  if (!s.n && !h.n) return null; return { solid: s.done(), holes: h.done(), hard: hard.length ? new Float32Array(hard) : null };
  function stand(q: Thing) { const w = q.what === THING.BIGBIN ? q.a * 1.45 : q.what === THING.BINSHED ? q.a : q.what === THING.WHEELIE ? q.a * .66 : q.what === THING.PALLETS || q.what === THING.SOFA ? 1.2 : q.what === THING.RUBBLE ? q.a * .6 : 0; if (!w) return; const c = Math.cos(q.yaw) * w / 2, e = -Math.sin(q.yaw) * w / 2; hard.push(q.x - c, q.z - e, q.x + c, q.z + e, q.what === THING.WHEELIE ? .35 : q.what === THING.BINSHED ? .85 : .5); }
  function gates(l: Line, d: Door[]) { const L = Math.hypot(l.x1 - l.x0, l.z1 - l.z0), ux = (l.x1 - l.x0) / L, uz = (l.z1 - l.z0) / L; for (const [a, b, far, nx, nz] of gaps(l, d)) { if (l.look === LOOK.AREA && far > 1) for (const o of [a, b]) { const x = l.x0 + ux * o, z = l.z0 + uz * o; drawLine(s, h, { x0: x, z0: z, x1: x - nx * (far - .15), z1: z - nz * (far - .15), look: LOOK.AREA, high: l.high, stone: l.stone, id: l.id * 31, e0: 0, e1: 0, street: false }, near, high); }
    const v = (l.id * 31 + Math.round(a * 7)) >>> 0; if (b - a < 1.8 && v % 10 < 6) gate(s, h, l.x0 + ux * a, l.z0 + uz * a, ux, uz, b - a, Math.min(1.15, Math.max(.9, l.high)), v % 3 ? .1 + (v % 7) * .22 : 0, l.id, high); } }
}
const gated = (l: Line) => l.look === LOOK.RAILED || l.look === LOOK.AREA || l.look === LOOK.PARK;
function gaps(l: Line, doors: Door[]): [number, number, number, number, number][] {
  const L = Math.hypot(l.x1 - l.x0, l.z1 - l.z0), ux = (l.x1 - l.x0) / L, uz = (l.z1 - l.z0) / L, out: [number, number, number, number, number][] = [];
  for (const d of doors) { const k = d.nx * uz - d.nz * ux; if (Math.abs(k) < .5) continue; const dx = l.x0 - d.x, dz = l.z0 - d.z, far = (dx * uz - dz * ux) / k, o = (dx * d.nz - dz * d.nx) / k; if (far < .3 || far > 14) continue; const w = Math.max(1.05, d.wide + .15) / 2; if (o > -w && o < L + w) out.push([Math.max(0, o - w), Math.min(L, o + w), far, d.nx, d.nz]); }
  return out.sort((a, b) => a[0] - b[0]);
}
function pieces(l: Line, doors: Door[]): Piece[] {
  const L = Math.hypot(l.x1 - l.x0, l.z1 - l.z0); if (L < .15) return []; const ux = (l.x1 - l.x0) / L, uz = (l.z1 - l.z0) / L, out: Piece[] = []; let from = 0, e0 = 0;
  const put = (a: number, b: number, e1: number) => { if (b - a > .2) out.push({ x0: l.x0 + ux * a, z0: l.z0 + uz * a, x1: l.x0 + ux * b, z1: l.z0 + uz * b, look: l.look, high: l.high, stone: l.stone, id: l.id * 31 + out.length, e0, e1, street: l.street && !l.second }); };
  for (const [a, b] of gaps(l, doors)) { if (a > from) put(from, a, 1); from = Math.max(from, b); e0 = 1; } put(from, L, 0); return out;
}
