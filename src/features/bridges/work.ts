import type { Way } from './chain'; import { roads, type Extra } from './roads'; import { quays } from './quay'; import { NAMED } from './named'; import type { Mark, Site } from './kit'; import { split } from '../../core/parts';
self.onmessage = (e: MessageEvent) => {
  const { ways, extra, marks, lift } = e.data as { ways: Way[]; extra: Extra | null; marks: Mark[]; lift: number }, out: any = { ms: {}, errors: [], sites: [] }, rails: number[] = [], posts: number[] = [], floors: number[] = []; let t = performance.now(); const part = (name: string, f: () => void) => { try { f(); } catch (x: any) { out.errors.push(`${name}: ${x?.stack ?? x}`); } out.ms[name] = Math.round(performance.now() - t); t = performance.now(); };
  for (const m of marks) if (NAMED[m.id]) part(m.id, () => { const s = NAMED[m.id](m); out.sites.push({ id: m.id, x: m.line[0][0], z: m.line[0][1], dir: dir(m), parts: s.parts(), many: s.many, glow: s.glow, lamps: s.lamps }); for (const q of [s, ...s.kids]) fence(m, q); });
  part('quay', () => { out.quay = quays(e.data.quay ?? [], rails, marks[0]?.water ?? 0); });
  part('roads', () => { const none = { c_e: [], c_s: [], c_o: [], c_g: [], c_r: [], c_n: [], ids: [] }, r = roads(ways, extra ?? none); for (const p of r.parts) if (p.index.length > 3000) split(p as any, undefined, 8); out.roads = r.parts; for (const [to, from] of [[rails, r.rails], [posts, r.posts], [floors, r.floors]] as [number[], ArrayLike<number>][]) for (let k = 0; k < from.length; k++) to.push(from[k]);   });
  out.rails = new Float32Array(rails); out.posts = new Float32Array(posts); out.floors = new Float32Array(floors);
  const moved = new Set<ArrayBuffer>(), walk = (v: any) => { if (!v || typeof v !== 'object') return; if (ArrayBuffer.isView(v)) moved.add(v.buffer as ArrayBuffer); else for (const q of Object.values(v)) walk(q); }; walk(out); (self as any).postMessage(out, [...moved]);
  function dir(m: Mark) { const n = m.line.length - 1, x = m.line[n][0] - m.line[0][0], z = m.line[n][1] - m.line[0][1], l = Math.hypot(x, z); return [x / l, z / l]; }
   
  function fence(m: Mark, s: Site) {
    const [ox, oz] = m.line[0], [ux, uz] = dir(m), W = (u: number, v: number) => { const p = s.P(u, v, 0); return [ox - p[0] * uz - p[2] * ux, oz + p[0] * ux - p[2] * uz]; };
    for (const [u0, v0, u1, v1, d] of s.rails) rails.push(...W(u0, v0), ...W(u1, v1), s.Y(u0), s.Y(u1), d); for (const [u, v, r] of s.posts) posts.push(...W(u, v), r, s.Y(u) - 1, s.Y(u) + 4);
    for (const [a, b, v0, v1, up] of s.floors) for (let u = a; u < b - .01; u += 4) { const w = Math.min(b, u + 4), v = (v0 + v1) / 2; floors.push(...W(u, v), ...W(w, v), s.Y(u) + up, s.Y(w) + up, (v1 - v0) / 2); }
  }
};
