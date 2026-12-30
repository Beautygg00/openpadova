import { buildings, type Building } from '../../core/shapes'; import { correct } from './facts'; import type { TileData } from '../../core/tile';
export interface Look { [k: string]: any } export type Real = Building & { look?: Look | null; seen?: boolean };
export function* city(t: TileData): Generator<Real> { for (const b of buildings(t)) yield correct(b); }
export const sight = (b: Real, _: TileData): Real => b, side = (_: Look, _x: number, _z: number): Look | null => null;
