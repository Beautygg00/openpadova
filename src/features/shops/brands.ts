import BOOK from './brandbook.json' with { type: 'json' };
export type Finish = 'flat' | 'cut' | 'lit' | 'tray';
export interface BrandMark {   w: number;   px: number;   layers: [string, [number, number, number, number], number[][]][] }
export interface Brand {
  slug: string; name: string; also?: string[];
    boards: [string, string][];
    letters: 'lit' | 'halo' | 'cut' | 'tray' | 'flat';
    lock?: (string | number)[];   fill?: number;
  frame?: string; riser?: string; blade?: { shape: 'square' | 'round' | 'tall'; ground: string; mark: string; ink: string };   only?: string;
    alone?: boolean;   trades?: string; sure: 'exact' | 'close' | 'none'; marks: Record<string, BrandMark>;
}
export const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9ø]+/g, ' ').trim().replace(/^the /, '');
export const BRANDS: Brand[] = Object.entries(BOOK.brands as unknown as Record<string, Omit<Brand, 'slug'>>).map(([slug, b]) => ({ slug, ...b })); const byName = new Map<string, Brand>();
for (const b of BRANDS) for (const n of [b.name, ...b.also ?? []]) byName.set(plain(n), b);
const OTHER = /\b(diamonds?|jewell?ers?|baker[sy]*|dairy|bar|barbers?|tech|puff|studios?|dental|law|solicitors|insurance|gallery|kitchen|nails|salon|tattoo|accountants?|cars|taxis|properties|letting|lettings|tailors?|kebab|grill|fish|curry|sweets|mart|and sons)\b/;
export function brandOf(name: string, trade?: string): Brand | undefined {
  const w = plain(name).split(' ');
  for (let n = w.length; n > 0; n--) { const b = byName.get(w.slice(0, n).join(' ')), rest = w.slice(n).join(' '); if (b && (!trade || !b.trades || b.trades.split(' ').includes(trade)) && (!rest || !OTHER.test(rest) && (n > 1 || b.alone !== false && w[0].length > 3 && !/^(next|office|three|sky|mango|omega|hilton|well|shelter|admiral|piece|lush|premier|pho|apple|boss|quiz|coral|hobbs)$/.test(w[0])))) return b; }
  return undefined;
}
export const drawn = (b?: Brand) => !!b && b.sure !== 'none' && !!b.marks[(b.lock?.[0] ?? 'mark') as string];
const far = (a: string, b: string) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16); return Math.hypot((p >> 16) - (q >> 16), (p >> 8 & 255) - (q >> 8 & 255), (p & 255) - (q & 255)); };
export function boardOf(b: Brand, sign?: string, stone?: boolean): [string, string] {
  if (stone && !sign) { const s = b.boards.find(q => q[0] === 'stone'); if (s) return s; }
  if (!sign) return b.boards[0]; let best = b.boards[0], least = 90; for (const q of b.boards) { const d = q[0] === 'stone' ? 200 : far(q[0], sign); if (d < least) { least = d; best = q; } } return best;
}
