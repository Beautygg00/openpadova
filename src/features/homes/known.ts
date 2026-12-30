import type { RGB } from './paint';
export interface Known { x: number; z: number; r: number; note: string; style?: string; wall?: RGB; mat?: number; low?: RGB; lowMat?: number; accent?: RGB; frame?: 'white' | 'brown' | 'grey' | 'dark' | 'silver'; seq?: string; bay?: number; stripes?: string; top?: 'parapet' | 'setback' | 'pitched' | 'slab' }
const at = (lat: number, lon: number): [number, number] => [(lon + 4.2325) * 62719, -(lat - 55.8555) * 111340];
const k = (lat: number, lon: number, r: number, note: string, o: Partial<Known> = {}): Known => { const [x, z] = at(lat, lon); return { x, z, r, note, ...o }; };
export const KNOWN: Known[] = [];
export const known = (x: number, z: number) => KNOWN.find(q => (q.x - x) ** 2 + (q.z - z) ** 2 < q.r * q.r);
export { k as place };
