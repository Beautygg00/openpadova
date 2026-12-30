import type { Edge, Graph } from '../../core/graph';
export const RED = 0, YELLOW = 1, GREEN = 2;   export const AMBER = 3, HOLD = 2, READY = 2;
export interface Phase { node: number;   edges: readonly number[];   light: Uint8Array;   left: Float32Array }
export interface Turn { cycle: number; start: number; green: number; cross: number; clear: number }
interface Plan { turns: Turn[];   feet: Turn; axis: number[]; group: Uint8Array; inner: Uint8Array; out: Phase }
let G: Graph | null = null, plans: (Plan | undefined)[] = [];
const half = (a: number) => { a %= Math.PI; return a < 0 ? a + Math.PI : a; }, apart = (a: number, b: number) => { const d = Math.abs(half(a) - half(b)); return Math.min(d, Math.PI - d); };
const RANK: Record<string, number> = { trunk: 5, primary: 5, secondary: 4, tertiary: 3, motorway_link: 3, busway: 2, residential: 1.5, unclassified: 1.5 };
  const WAVE = 8;   const MAN = 6, STROLL = 1.2, LEAST = 9;
function heading(g: Graph, e: Edge, node: number) { const p = g.along(e, e.a === node ? Math.min(9, e.len) : Math.max(0, e.len - 9)); return Math.atan2(p.z - g.nz[node], p.x - g.nx[node]); }
function make(g: Graph) {
  G = g; plans = new Array(g.nx.length); const top = new Int32Array(g.nx.length).map((_, k) => k), find = (k: number): number => { while (top[k] !== k) k = top[k] = top[top[k]]; return k; };
  for (const e of g.edges) if (e.len < 34 && g.ctl[e.a] === 2 && g.ctl[e.b] === 2 && !e.bridge) top[find(e.a)] = find(e.b);
  const cross = new Map<number, number[]>(); for (let n = 0; n < g.nx.length; n++) if (g.ctl[n] === 2) { const r = find(n), l = cross.get(r); l ? l.push(n) : cross.set(r, [n]); }
  for (const nodes of cross.values()) {
    const at: { n: number; e: Edge; a: number; inner: boolean; w: number }[] = []; for (const n of nodes) for (const k of g.out[n]) { const e = g.edges[k], inner = e.len < 34 && nodes.includes(e.a) && nodes.includes(e.b); at.push({ n, e, a: heading(g, e, n), inner, w: ((RANK[e.cls] ?? .5) + (e.wl + e.wr) / 30) * (inner ? .2 : 1) }); }
    const axis: number[] = [], roads: number[] = []; let rest = at.slice(); while (rest.length && axis.length < 3) { const m = rest.reduce((a, b) => b.w > a.w ? b : a); if (axis.length && m.inner) break; axis.push(half(m.a)); let w = 0; const keep: typeof rest = []; for (const q of rest) if (apart(q.a, m.a) < .56) { if (!q.inner) w = Math.max(w, (q.e.wl + q.e.wr) * (q.e.oneway && nodes.length > 1 ? 2 : 1)); } else keep.push(q); roads.push(w); rest = keep; }
    const n = axis.length, pick = (a: number) => { let b = 0; for (let k = 1; k < n; k++) if (apart(a, axis[k]) < apart(a, axis[b])) b = k; return b; }, cross = Math.min(22, Math.max(...roads) || 8), feet = MAN + cross / STROLL;
    const lost = n * (AMBER + HOLD) + feet + HOLD, cycle = Math.max(n > 2 ? 96 : Math.max(...roads) > 21 ? 84 : 72, lost + n * LEAST), need = axis.map(() => LEAST), spare = Math.max(0, cycle - lost - need.reduce((a, b) => a + b, 0)), sum = roads.reduce((a, b) => a + b * b, 0) || 1; let t = 0; const c0 = nodes[0], ax = Math.cos(axis[0]), az = Math.sin(axis[0]);
    let dir = 0; for (const q of at) if (!q.inner && q.e.oneway && pick(q.a) === 0) { const s = q.e.b === q.n ? -1 : 1; dir += s * Math.sign(Math.cos(q.a) * ax + Math.sin(q.a) * az); } const run = (g.nx[c0] * ax + g.nz[c0] * az) * (dir < 0 ? -1 : 1) / WAVE, C = lost + need.reduce((a, b) => a + b, 0) + spare;
    const turns = axis.map((_, k) => { const green = need[k] + spare * roads[k] ** 2 / sum, r: Turn = { cycle: C, start: (((run + t) % C) + C) % C, green, cross: 0, clear: 0 }; t += green + AMBER + HOLD; return r; }), man: Turn = { cycle: C, start: (((run + t) % C) + C) % C, green: feet, cross, clear: cross / STROLL };
    for (const m of nodes) { const o = g.out[m], p: Plan = { turns, feet: man, axis, group: new Uint8Array(o.length), inner: new Uint8Array(o.length), out: { node: m, edges: o, light: new Uint8Array(o.length), left: new Float32Array(o.length) } }; o.forEach((k, i) => { const q = at.find(q => q.n === m && q.e.id === k)!; p.group[i] = pick(q.a); p.inner[i] = q.inner ? 1 : 0; }); plans[m] = p; }
  }
}
const plan = (node: number, graph?: Graph) => { if (graph && graph !== G) make(graph); return plans[node]; };
export function phase(node: number, time: number, graph?: Graph): Phase | null {
  const p = plan(node, graph); if (!p) return null; const { light, left } = p.out;
  for (let i = 0; i < light.length; i++) { const u = p.turns[p.group[i]], t = (((time - u.start) % u.cycle) + u.cycle) % u.cycle, g = u.green + (p.inner[i] ? HOLD : 0), y = g + AMBER; if (t < g) { light[i] = GREEN; left[i] = g - t; } else if (t < y) { light[i] = YELLOW; left[i] = y - t; } else { light[i] = RED; left[i] = u.cycle - t; } }
  return p.out;
}
export function light(node: number, edge: number, time: number, graph?: Graph): number { const p = phase(node, time, graph); if (!p) return GREEN; const i = p.edges.indexOf(edge); return i < 0 ? GREEN : p.light[i]; }
export function turn(node: number, edge: number, graph?: Graph): Turn | null { const p = plan(node, graph); if (!p) return null; const i = p.out.edges.indexOf(edge); return i < 0 ? null : p.turns[p.group[i]]; }
export function across(node: number, edge: number, graph?: Graph): Turn | null { const p = plan(node, graph); return p && p.out.edges.includes(edge) ? p.feet : null; }
export function walk(node: number, edge: number, time: number, graph?: Graph): number { const u = across(node, edge, graph); if (!u) return 2; const t = (((time - u.start) % u.cycle) + u.cycle) % u.cycle; return t < u.green - u.clear ? 2 : t < u.green ? 1 : 0; }
