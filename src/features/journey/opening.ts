import { flight } from '../../../places/here.ts'; import type { Ctx } from '../../core/types';
import { elsewhere } from './carto';
import { Round, type Key, type Pose, type Roofs } from './flight';
import type { Stand } from './spots';
const RAD = Math.PI / 180, ROOM = 24;
function lift(ctx: Ctx, roofs: Roofs, line: readonly (readonly number[])[], closed: boolean, room = ROOM): Pose[] {
  const n = line.length, mid = (a: number, b: number) => (a + b) / 2;
  return line.map(([x, z, up, yaw, pitch], k) => {
    const [nx, nz] = line[closed ? (k + 1) % n : Math.min(n - 1, k + 1)], [px, pz] = line[closed ? (k + n - 1) % n : Math.max(0, k - 1)];
    return { x, z, y: Math.max(Math.max(0, ctx.world.height(x, z)) + up, up < flight.STREET ? 0 : Math.max(roofs.over(x, z, mid(x, nx), mid(z, nz)), roofs.over(x, z, mid(x, px), mid(z, pz))) + room), yaw: yaw * RAD, pitch: pitch * RAD };
  });
}
export function opening(ctx: Ctx, roofs: Roofs, start: { x: number; z: number }): Round {
  const line: readonly (readonly number[])[] = elsewhere(ctx) ? Array.from({ length: 10 }, (_, k) => { const a = k / 10 * Math.PI * 2; return [start.x + Math.cos(a) * 620, start.z + Math.sin(a) * 620, 150, a / RAD - 60, -14] as const; }) : flight.LINE;
  return new Round(lift(ctx, roofs, line, true), flight.ROUND);
}
export function tour(ctx: Ctx, roofs: Roofs, from: Pose): Key[] {
  let t = 0, x = from.x, z = from.z;
  return lift(ctx, roofs, flight.TOUR.map(p => [p[0], p[1], p[2], 0, 0]), false, 12).map((p, k) => {
    const [, , , pace, look, hold] = flight.TOUR[k], [lx, lz, up] = hold?.aim ?? look;   t += Math.hypot(p.x - x, p.z - z) / pace * (k ? 1 : 1.35) + (k ? 0 : .8); x = p.x; z = p.z;
    return { ...p, yaw: Math.atan2(lx - x, z - lz), pitch: -Math.atan2(p.y - Math.max(0, ctx.world.height(lx, lz)) - up, Math.hypot(lx - x, lz - z)), t };
  });
}
export function landing(ctx: Ctx): Stand | null { if (elsewhere(ctx)) return null; const [x, z, yaw, back] = flight.LAND; return { x, z, yaw: yaw * RAD, s: 0, dir: 1, clear: true, back }; }
