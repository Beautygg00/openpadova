import { loadPacked } from '../../core/pack';
 
export const TRADES = ['', 'cafe', 'restaurant', 'bar', 'grocery', 'clothes', 'beauty', 'laundry', 'bakery', 'bank', 'books', 'general', 'pharmacy', 'hotel', 'bike', 'flowers',
  'coffee', 'lunch', 'chippy', 'boba', 'sweets', 'super', 'butcher', 'deli', 'wine', 'newsagent', 'discount', 'charity', 'bookie', 'arcade', 'pawn', 'barber', 'tanning', 'tattoo', 'vape',
  'phone', 'optician', 'clinic', 'gym', 'post', 'office', 'estate', 'solicitor', 'funeral', 'gallery', 'pet', 'hardware', 'gift', 'home', 'jewelry', 'cleaner', 'studio', 'auto', 'vacant', 'door'];
 
export interface Read {
    sign?: string; ink?: string; frame?: string; riser?: string;   body?: string;   stone?: 1;
    rise?: number; high?: number; top?: number;
  style?: 'bold' | 'serif' | 'light' | 'gilt' | 'script' | 'block' | 'neon'; case?: 'upper' | 'lower' | 'title';   place?: 'glass' | 'none'; lit?: 'internal' | 'spot' | 'halo' | 'neon' | 'bulbs' | 'none';
    doors?: [number, number, 0 | 1, number][];   panes?: [number, number, number, number][];
    awning?: string | 1; striped?: 1;   fam?: string; sill?: number;   blade?: 1 | [string, string, 'square' | 'round' | 'tall']; shutter?: 1;   let?: 1;
}
export interface Listed {
    x: number; z: number;   nx: number; nz: number; trade: string;
    wide: number;   rank: number;   sure: boolean;
    name: string;   food: number;   shuts: number; read?: Read;
}
const tiles = new Map<string, Listed[]>(), NONE: Listed[] = [];
 
function where(): string {
  const s = (globalThis as any).self; if (s?.location?.href) return import.meta.env?.DEV && !s.location.href.startsWith('file:') ? new URL('/shops/shops.bin', s.location.href).href : new URL('../shops/shops.bin', s.location.href).href;
  const here = decodeURIComponent(new URL(import.meta.url).pathname); return 'data:application/octet-stream;base64,' + (globalThis as any).process.getBuiltinModule('node:fs').readFileSync(here.slice(0, here.lastIndexOf('/src/')) + '/public/shops/shops.bin').toString('base64');
}
 
export const ready: Promise<void> = (async () => loadPacked(where()))().then(({ meta, a }) => {
  const kinds: string[] = meta.trades;
  for (let r = 0; r < a.run.length; r += 4) {
    const l: Listed[] = [];
    for (let k = a.run[r + 2], e = k + a.run[r + 3]; k < e; k++) {
      const y = a.yaw[k] / 128 * Math.PI, w = a.wide[k];
      l.push({ x: a.x[k] / 50, z: a.z[k] / 50, nx: Math.sin(y), nz: Math.cos(y), trade: kinds[a.kind[k]], wide: w === 65535 ? -1 : w / 100, rank: a.rank[k] & 3, sure: a.rank[k] > 3, name: a.name[k] ? meta.names[a.name[k] - 1] : '', food: a.food[k], shuts: a.shuts[k], read: a.look?.[k] ? meta.looks[a.look[k] - 1] : undefined });
    }
    tiles.set(`${a.run[r]}_${a.run[r + 1]}`, l);
  }
}).catch(e => console.error('shops: no list', e));
export const listed = (i: number, j: number) => tiles.get(`${i}_${j}`) ?? NONE;
