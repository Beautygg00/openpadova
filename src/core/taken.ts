interface Circle { x: number; z: number; r: number; open?: boolean }
const all = import.meta.glob('../features/*/padova.taken.json', { eager: true, import: 'default' }) as Record<string, Circle[]>;
export const places = Object.values(all).flat();
const S = 128, key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096, sorted = (l: Circle[]) => { const m = new Map<number, Circle[]>(); for (const p of l) for (let i = Math.floor((p.x - p.r) / S); i <= Math.floor((p.x + p.r) / S); i++) for (let j = Math.floor((p.z - p.r) / S); j <= Math.floor((p.z + p.r) / S); j++) m.get(key(i, j))?.push(p) ?? m.set(key(i, j), [p]); return (x: number, z: number) => { const l = m.get(key(Math.floor(x / S), Math.floor(z / S))); if (l) for (const p of l) if ((x - p.x) ** 2 + (z - p.z) ** 2 < p.r * p.r) return true; return false; }; };
export const taken = sorted(places);
export const blocks = sorted(Object.entries(all).filter(([k]) => k.includes('/landmarks/')).flatMap(([, l]) => l).filter(p => !p.open));
