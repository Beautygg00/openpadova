export interface Hole { u: number; y: number; w: number; h: number; head: string; floor: number; bay: number }
export interface Seen { id: number;   by: string; family: string; variant: number; storeys: number; heights: number[]; bays: number; bay: number; window: string; ground: string; crown: Set<string>; corner: string; mat: string;   error?: string; fronts: SeenFront[];   paint: Map<number, number> }
  export interface SeenFront { x: number; z: number; nx: number; nz: number; L: number; family: string; storeys: number; bays: number; heights: number[]; holes: Hole[]; paint: Map<number, number> }
export let now: Seen | null = null, front: SeenFront | null = null; let book: Seen[] | null = null;
  export const witness = (l: Seen[] | null) => { book = l; now = front = null; };
export const house = (id: number) => { front = null; now = null; if (!book) return; now = { id, by: '', family: '', variant: 0, storeys: 0, heights: [], bays: 0, bay: 0, window: '', ground: '', crown: new Set(), corner: 'square', mat: '', fronts: [], paint: new Map() }; book.push(now); };
export const over = () => { now = front = null; };
  export const face = (x: number, z: number, nx: number, nz: number, L: number, family = '') => { if (now) now.fronts.push(front = { x, z, nx, nz, L, family, storeys: 0, bays: 0, heights: [], holes: [], paint: new Map() }); };
export const faced = () => { front = null; };
  export const wall = (area: number, colour: number, style: number) => { const k = colour * 256 + style; for (const s of [now, front]) if (s) s.paint.set(k, (s.paint.get(k) ?? 0) + area); };
export const hole = (h: Hole) => { front?.holes.push(h); };
export const note = (o: Partial<Pick<Seen, 'by' | 'family' | 'variant' | 'ground' | 'corner' | 'error' | 'mat' | 'window'>> & { crown?: string }) => { if (!now) return; const { crown, ...r } = o; Object.assign(now, r); if (crown) now.crown.add(crown); };
  export const divided = (storeys: number, bays: number, heights: number[]) => { if (front) { front.storeys = storeys; front.bays = bays; front.heights = heights; } };
