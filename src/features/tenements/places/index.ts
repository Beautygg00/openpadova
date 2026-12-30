import { draw, type Known, type Place, type Style } from '../styles'; import { GLASGOW } from './glasgow';
const TOWNS: { at: [number, number]; place: Place }[] = [{ at: [55.8555, -4.2325], place: GLASGOW }];
let place = GLASGOW;
export function settle(to: [number, number] | string): Place { place = typeof to === 'string' ? TOWNS.find(t => t.place.name.toLowerCase() === to.toLowerCase())?.place ?? place : TOWNS.reduce((a, t) => Math.hypot(t.at[0] - to[0], t.at[1] - to[1]) < Math.hypot(a.at[0] - to[0], a.at[1] - to[1]) ? t : a).place; return place; }
export function styleOf(kind: number, isRed: boolean, alone: boolean, x: number, z: number, r: number, long = 0): Style {
  for (const q of place.quarters) if (q.kind === kind && (!q.box || (x > q.box[0] && x < q.box[2] && z > q.box[1] && z < q.box[3])) && (q.red === undefined || q.red === isRed) && (!q.alone || alone) && long >= (q.long ?? 0)) return draw(q.style, r); return place.quarters[place.quarters.length - 1].style[0][0];
}
export const knownAt = (x: number, z: number): Known | undefined => place.known.find(k => Math.hypot(k.x - x, k.z - z) < k.r);
