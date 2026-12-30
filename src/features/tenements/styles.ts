import type { Family, Life } from './models'; import { LOW, LOW2, LOWG, TOP, TOP2, TOPG, TOPL } from './pen';
export type RGB = [number, number, number];
export type Mix<V> = [V, number][];
export type { Family };
export type Close = 'tiled' | 'secure' | 'panel' | 'storm';
export type Crown = 'step' | 'point' | 'curve' | 'chimney';
export type Sash = [top: number, low: number];
export interface Style {
  name: string;   family: Mix<Family>;   stone: RGB[];   soot: RGB;   life: Mix<Life>;
    upper: Mix<number>; ground: Mix<number>; back: Mix<number>; gable: Mix<number>;   rear: RGB | null; render: RGB[]; paint: RGB[];
    storey: number;   cellar: [number, number] | null;
    bay: { out: [number, number]; slant: [number, number]; bow: number; corbel: number };   corner: [number, number];   gablet: number; crown?: Crown[]; dormer: number;   ends?: [number, number];   plot?: number; parapet: Mix<'gutter' | 'block' | 'balustrade'>;
    sash: Mix<Sash>; white: number;
  close: Mix<Close>;   arch: number; tiles: RGB[]; doors: RGB[]; stack: Mix<number>; cans: RGB[]; slate: RGB[]; pipe: RGB[];
}
export interface Quarter { box: [number, number, number, number] | null; kind: number; red?: boolean; alone?: boolean;   long?: number; style: Mix<Style> }
export interface Known { x: number; z: number; r: number; family?: Family; life?: Life; close?: Close; why: string }
export interface Place { name: string; quarters: Quarter[]; known: Known[] }
export const WHITE: RGB[] = [[206, 204, 196], [190, 186, 174], [214, 213, 209]], DARK: RGB[] = [[52, 58, 48], [66, 42, 34], [38, 40, 44], [74, 58, 44], [44, 60, 66], [30, 32, 34]];
export const one: Sash = [TOP, LOW], two: Sash = [TOP2, LOW2], leaded: Sash = [TOPL, LOW], six: Sash = [TOPG, LOWG];
export const draw = <V>(list: Mix<V>, r: number): V => { let sum = 0; for (const q of list) sum += q[1]; r *= sum; for (const q of list) if ((r -= q[1]) < 0) return q[0]; return list[list.length - 1][0]; };
