import { vec3 } from 'three/tsl';
export const THIN: { from: ((p: any, n: any) => any) | null } = { from: null };
export const thin = (p: any, n: any): any => THIN.from?.(p, n) ?? vec3(0);
