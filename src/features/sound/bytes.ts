import { bytes as load } from '../../core/net';
const kept = new Map<string, Promise<ArrayBuffer>>();
export function keep(url: string) { const p = load(url, { priority: 'low' } as RequestInit); kept.set(url, p); return p.then(b => b.slice(0)); }
export function take(url: string) { const p = kept.get(url); kept.delete(url); return p ? p.catch(() => load(url)) : load(url); }
