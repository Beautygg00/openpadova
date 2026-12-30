import { WATER } from './tile';
  export const OPEN: Record<string, readonly number[]> = {};
 
export function opened(i: number, j: number, cell: Uint8Array): Uint8Array { const o = OPEN[`${i}_${j}`]; if (!o) return cell; const c = cell.slice(); for (const k of o) c[k] = WATER; return c; }
