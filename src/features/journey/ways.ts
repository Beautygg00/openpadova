import type { Ctx } from '../../core/types';
import { along, near, type Key, type Plan, type Pose, type Roofs } from './flight';
import { tour } from './opening'; import { behind, type Stand } from './spots';
export type Way = Pick<Plan, 'keys' | 'total' | 'gate' | 'v0' | 'ease' | 'rise' | 'humps'> & {   high?: boolean };
const FAR = [2.7, 2.15, 1.65, 1.2, .8, .42], NEAR = FAR.slice(1);
function straight(ctx: Ctx, place: Stand, most: number) {
  if (!place.edge) return Math.min(most, place.back ?? most); const p0 = behind(ctx, place, 0); let yaw = behind(ctx, place, 2).yaw, x = p0.x, z = p0.z;
  for (let d = 4; d <= most; d += 4) { const p = behind(ctx, place, d); if (p.past || Math.abs(near(p.yaw, yaw) - yaw) > .14) return d - 4;   const f = Math.sin(yaw), g = -Math.cos(yaw); if (Math.abs((p.x - x) * g - (p.z - z) * f) > 3) return d - 4; if (d % 24 === 0) { yaw = p.yaw; x = p.x; z = p.z; } }
  return most;
}
function down(ctx: Ctx, roofs: Roofs, place: Stand, end: Pose, T: number, steps: number[]): Key[] {
  const far = 38.9 * steps[0] ** 1.5, run = straight(ctx, place, far), bent = run < far, edge = behind(ctx, place, run), f = Math.sin(edge.yaw), g = -Math.cos(edge.yaw), roof = bent ? roofs.over(edge.x, edge.z, edge.x - f * 60, edge.z - g * 60) + 6 : 0;
  const flat = (run / 38.9) ** (2 / 3), s1 = bent ? Math.min(steps[0] - .1, Math.max(flat, (Math.max(0, roof - end.y) / 12.4) ** (1 / 1.85))) : 9, all = bent ? [...steps.filter(s => Math.abs(s - s1) > .14), s1].sort((a, b) => b - a) : steps;
  return all.map(s => {
    const d = s < s1 ? bent ? run * (s / s1) ** 1.5 : 38.9 * s ** 1.5 : run + 38.9 * (s ** 1.5 - s1 ** 1.5), out = bent && s >= s1, b = out ? { x: edge.x - f * (d - run), z: edge.z - g * (d - run), yaw: edge.yaw } : behind(ctx, place, d), up = 12.4 * s ** 1.85;
    return { t: T - s, x: b.x, z: b.z, y: Math.max(end.y + up, ctx.world.height(b.x, b.z) + up * .55 + 3, out ? roof : 0), yaw: b.yaw, pitch: -.232 * s ** .6 * (bent ? Math.min(1.8, Math.max(1, (s1 / Math.max(flat, .3)) ** .7)) : 1) };
  });
}
function raise(k: Key[], T: number, by: number) { if (by > 0) for (const q of k) q.y += by * Math.max(0, (T - q.t - .6) / (T - k[0].t - .6)) ** 1.6; }
  const LOW = 1.7;
function over(roofs: Roofs, w: Way, last: number): Way {
  const keys = w.keys, humps: [number, number][] = w.humps = []; let looked = false;
  w.keys = (e, a) => {
    const k = keys(e, a); if (looked) return k; looked = true; const all = { ...w, keys: () => k };
    for (let round = 0; round < 16; round++) {
      const at = along(all, a, e); let worst = 0, when = 0;
      for (let t = (w.rise ?? 0) * .6; t < w.total - last; t += .06) { const p = at(t), need = Math.max(roofs.at(p.x, p.z), roofs.at(p.x + 9, p.z), roofs.at(p.x - 9, p.z), roofs.at(p.x, p.z + 9), roofs.at(p.x, p.z - 9)) + 9 - p.y; if (need > worst) { worst = need; when = t; } }
      if (!worst) break; humps.push([when, worst + 1]);
    } return k;
  }; return w;
}
export function across(ctx: Ctx, roofs: Roofs, at: () => Stand, from: Pose, v0?: [number, number, number]): Way {
  const place = at(), way = from.yaw, D = Math.hypot(place.x - from.x, place.z - from.z), T = v0 ? 4.2 + Math.sqrt(D) / 24   : Math.min(9, 5 + Math.sqrt(D) / 24), ux = (place.x - from.x) / (D || 1), uz = (place.z - from.z) / (D || 1), hill = roofs.over(from.x, from.z, place.x, place.z), high = Math.max(from.y + (v0 ? 0 : 30), hill + 34, hill + Math.min(420, D * .075) + 30), steps = D < 500 ? NEAR : FAR;
  if (!v0 && from.y - hill > 150) return drop(ctx, roofs, at, from, D, hill);
  return over(roofs, { total: T, gate: T * (v0 ? .5 : .6), ease: v0 ? 0 : .5, rise: v0 ? 0 : T * .28, v0, keys: (e, a) => {
    const w = Math.atan2(ux, -uz), k = down(ctx, roofs, at(), e, T, steps), b = k[0], mx = a.x + (b.x - a.x) * .5, mz = a.z + (b.z - a.z) * .5; raise(k, T, roofs.over(mx + (b.x - mx) * .35, mz + (b.z - mz) * .35, b.x, b.z) + 12 - b.y);
    if (D < 90) return [{ t: T * .45, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: high, yaw: near(e.yaw, a.yaw), pitch: -.8 }, ...k];
    const middle = { t: T * .46, x: mx, z: mz, y: high, yaw: near(w, a.yaw), pitch: -.4 }; if (v0) return [middle, ...k];
    const out = Math.min(30, D * .06) * (Math.cos(w - way) >= 0 ? 1 : -1), dx = Math.sin(way) * out, dz = -Math.cos(way) * out;
    return [{ t: T * .11, x: a.x + dx * .3, z: a.z + dz * .3, y: a.y + (high - a.y) * .3, yaw: near(w, a.yaw) * .4 + a.yaw * .6, pitch: a.pitch * .6 - .15 }, { t: T * .22, x: a.x + dx, z: a.z + dz, y: a.y + (high - a.y) * .72, yaw: near(w, a.yaw), pitch: -.42 }, middle, ...k];
  } }, LOW);
}
function drop(ctx: Ctx, roofs: Roofs, at: () => Stand, a: Pose, D: number, hill: number): Way {
  const T = 5.2 + Math.sqrt(D) / 22 + Math.log2(Math.max(1, (a.y - hill) / 300)) * .5;
  return over(roofs, { total: T, gate: T * .55, ease: .6, high: a.y - hill > 550, keys: e => {
    const k = down(ctx, roofs, at(), e, T, FAR), b = k[0], x = a.x + (b.x - a.x) * .62, z = a.z + (b.z - a.z) * .62; raise(k, T, roofs.over(x, z, b.x, b.z) + 16 - b.y);
    return [{ t: T * .34, x, z, y: Math.max(hill + 70, b.y + (a.y - b.y) * .4), yaw: a.yaw + (near(e.yaw, a.yaw) - a.yaw) * .4, pitch: Math.max(a.pitch, -.95) }, ...k];
  } }, LOW);
}
export function grandest(ctx: Ctx, roofs: Roofs, at: () => Stand, from: Pose, v0: [number, number, number]): Way & { way: Key[] } {
  const way = tour(ctx, roofs, from), last = way[way.length - 1], p = at(), b = down(ctx, roofs, p, { x: p.x, y: Math.max(0, ctx.world.height(p.x, p.z)) + 1.7, z: p.z, yaw: p.yaw, pitch: 0 }, 0, NEAR)[0], T = last.t + Math.hypot(b.x - last.x, b.y - last.y, b.z - last.z) / 60 + NEAR[0];
  return { way, total: T, gate: way[1].t, v0, keys: e => [...way, ...down(ctx, roofs, at(), e, T, NEAR)] };
}
