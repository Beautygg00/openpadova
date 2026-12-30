import raw from './cast.json';
export interface Part { family: string;   variant: number; mat: number;   tone: number; crown: string; corner: string }
const CAST = raw as Record<string, string>, known = new Map<number, Part | undefined>();
export function cast(id: number): Part | undefined { if (!known.has(id)) { const q = CAST[id]?.split('/'); known.set(id, q && { family: q[0], variant: +q[1], mat: +q[2], tone: +q[3], crown: q[4] ?? '', corner: q[5] ?? '' }); } return known.get(id); }
