import * as TSL from 'three/tsl'; import { uniform, uniformArray } from '../../core/uniform'; import { NEVER, TURNS, turn } from './turns'; import type { Ctx } from '../../core/types';
export const clock: any = uniform(0); export const down = (when: any): any => (TSL as any).smoothstep(when, when.add(.05), clock);
const gone: number[] = Array(TURNS + 1).fill(0); gone[NEVER] = 1; export const inside: any = uniformArray(gone, 'float'), away = (k: number) => gone[k] > .5;
let at = -1;
export function evening(ctx: Ctx, dt: number) { const h = ctx.hour ?? 14, want = h >= 18 && h < 22.5 ? (h - 18) / 4.5 : h >= 6.5 && h < 10 ? 1 - (h - 6.5) / 3.5 : h >= 10 && h < 18 ? 0 : 1; if (at < 0 || (ctx as Ctx & { curtain?: boolean }).curtain) at = want; else at += Math.max(-.045 * dt, Math.min(.045 * dt, want - at)); clock.value = at;
  const now = (ctx as Ctx & { curtain?: boolean }).curtain, d = now ? 1 : dt / 1.6; for (let k = 0; k < TURNS; k++) gone[k] = Math.max(0, Math.min(1, gone[k] + (at > turn(k) ? d : -d))); }
