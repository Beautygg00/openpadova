import type { Edge, Graph, Spot } from '../../core/graph';
export interface Turn {   d: number;   angle: number;   name: string }
export interface Way { n: number; x: Float64Array; z: Float64Array;   d: Float64Array; len: number; turns: Turn[] }
const FEELS: Record<string, number> = { cycleway: .85, path: 1.05, pedestrian: 1.15, living_street: .95, residential: .97, unclassified: 1, service: 1.35, tertiary: 1.05, secondary: 1.15, primary: 1.3, trunk: 1.6, busway: 1.2 };
const WRONG = 6, CORNER = 14;
const may = (e: Edge) => e.ride && !e.tunnel && !/motorway/.test(e.cls);
export function route(G: Graph, from: Spot, to: Spot, yaw: number): Way | null {
  if (!may(from.edge) || !may(to.edge)) return null;
  const cost = new Map<number, number>(), came = new Map<number, [node: number, edge: number]>(), done = new Set<number>(), heap: [number, number][] = [], left = (n: number) => Math.hypot(G.nx[n] - to.x, G.nz[n] - to.z) * .85, felt = (e: Edge, len: number, way: number) => len * (FEELS[e.cls] ?? 1) * (e.bike ? .9 : 1) * (e.oneway && way < 0 ? WRONG : 1);
  const push = (f: number, n: number) => { let k = heap.push([f, n]) - 1; while (k) { const p = k - 1 >> 1; if (heap[p][0] <= f) break; heap[k] = heap[p]; k = p; } heap[k] = [f, n]; };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { let k = 0; for (;;) { let c = k * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[k] = heap[c]; k = c; } heap[k] = last; } return top[1]; };
  const e0 = from.edge, e1 = to.edge, ahead = Math.sin(yaw) * from.dx - Math.cos(yaw) * from.dz, END = -1;
  const reach = (n: number, c: number, prev: number, edge: number) => { if (c >= (cost.get(n) ?? Infinity)) return; cost.set(n, c); came.set(n, [prev, edge]); push(c + (n === END ? 0 : left(n)), n); };
  if (e0 === e1) reach(END, felt(e0, Math.abs(to.s - from.s), to.s >= from.s ? 1 : -1), END, e0.id);
  reach(e0.b, felt(e0, e0.len - from.s, 1) + (ahead < 0 ? 40 : 0), -2, e0.id); reach(e0.a, felt(e0, from.s, -1) + (ahead > 0 ? 40 : 0), -2, e0.id);
  while (heap.length) {
    const n = pop(); if (n === END) break; if (done.has(n)) continue; done.add(n); const c = cost.get(n)!;
    for (const k of G.out[n]) { const e = G.edges[k]; if (e === e1) { const way = e.a === n ? 1 : -1; reach(END, c + felt(e, way > 0 ? to.s : e.len - to.s, way), n, k); } if (!may(e)) continue; const way = e.a === n ? 1 : -1; reach(way > 0 ? e.b : e.a, c + felt(e, e.len, way) + CORNER * Number(G.out[n].length > 2), n, k); }
  }
  if (!cost.has(END)) return null;
  const parts: { e: Edge; pts: number[] }[] = []; for (let n = END, first = true; n !== -2 && (first || n !== END); first = false) {
    const [prev, k] = came.get(n)!, e = G.edges[k], a = prev < 0 ? from.s : e.a === prev ? 0 : e.len, b = n === END ? to.s : e.b === n && !(prev >= 0 && e.a === e.b) ? e.len : 0; parts.unshift({ e, pts: cut(G, e, a, b) }); n = prev === END ? -2 : prev;
  }
  return lay(parts);
}
function cut(G: Graph, e: Edge, a: number, b: number): number[] { const p = G.along(e, a), q = G.along(e, b), l = [p.x, p.z], at = Array.from(e.at, (s, k) => [s, k]).filter(([s]) => s > Math.min(a, b) + .5 && s < Math.max(a, b) - .5); if (a > b) at.reverse(); for (const [, k] of at) l.push(e.pts[k * 2], e.pts[k * 2 + 1]); l.push(q.x, q.z); return l; }
function lay(parts: { e: Edge; pts: number[] }[]): Way | null {
  const x: number[] = [], z: number[] = [], d: number[] = [], turns: Turn[] = [], way = (p: number[], end: boolean) => { const n = p.length; return end ? Math.atan2(p[n - 2] - p[n - 4], p[n - 3] - p[n - 1]) : Math.atan2(p[2] - p[0], p[1] - p[3]); };
  parts.forEach(({ e, pts }, k) => {
    if (k) { const was = parts[k - 1], a = way(pts, false) - way(was.pts, true), angle = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(angle) > .6 || Math.abs(angle) > .35 && e.name !== was.e.name) turns.push({ d: d[d.length - 1] ?? 0, angle, name: e.name }); }
    for (let q = 0; q < pts.length; q += 2) { const n = x.length, l = n ? Math.hypot(pts[q] - x[n - 1], pts[q + 1] - z[n - 1]) : 0; if (n && l < .05) continue; x.push(pts[q]); z.push(pts[q + 1]); d.push(n ? d[n - 1] + l : 0); }
  });
  const len = d[d.length - 1]; return len > 20 ? { n: x.length, x: Float64Array.from(x), z: Float64Array.from(z), d: Float64Array.from(d), len, turns } : null;
}
export function at(w: Way, d: number) {
  let a = 0, b = w.n - 1; while (b - a > 1) { const m = a + b >> 1; if (w.d[m] <= d) a = m; else b = m; } while (a > 0 && w.d[b] - w.d[a] < .01) a--; while (b < w.n - 1 && w.d[b] - w.d[a] < .01) b++;
  const l = w.d[b] - w.d[a] || 1, f = Math.min(1, Math.max(0, (d - w.d[a]) / l)), dx = (w.x[b] - w.x[a]) / l, dz = (w.z[b] - w.z[a]) / l; return { x: w.x[a] + dx * f * l, z: w.z[a] + dz * f * l, dx, dz };
}
export function nearest(w: Way, x: number, z: number, a = 0, b = w.len, hx = 0, hz = 0) {
  let far = Infinity, best = Infinity, d = a, lo = 0, hi = w.n - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (w.d[m] <= a) lo = m; else hi = m; }
  for (let k = lo; k < w.n - 1 && w.d[k] <= b; k++) { const ax = w.x[k], az = w.z[k], dx = w.x[k + 1] - ax, dz = w.z[k + 1] - az, l = w.d[k + 1] - w.d[k]; if (l < 1e-6) continue; const t = Math.min(Math.min(1, (b - w.d[k]) / l), Math.max(Math.max(0, (a - w.d[k]) / l), ((x - ax) * dx + (z - az) * dz) / (l * l))), q = Math.hypot(x - ax - dx * t, z - az - dz * t), c = q - (dx * hx + dz * hz) / l * 5; if (c < best - .01) { best = c; far = q; d = w.d[k] + t * l; } }
  return { d, far };
}
