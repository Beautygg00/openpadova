import ROAD from './road.json'; import TAKES from './takes.json'; import { CUT } from './feet'; import { rnd, type Lib } from './mix';
export const CUTS = { ...ROAD, ...TAKES, steps: CUT } as unknown as Record<string, Record<string, [number, number]>>;
export const FILES: Record<string, string> = { calls: 'calls', ...Object.fromEntries(Object.entries(CUTS).flatMap(([f, l]) => Object.keys(l).map(k => [k, f]))) };
import { kept } from './kept';
export function slice(to: Lib, file: string, b: AudioBuffer) {
  if (!CUTS[file]) { to[file] = b; return; }
  const r = b.sampleRate, ch = file === 'air' ? b.numberOfChannels : 1; for (const [k, [at, len]] of Object.entries(CUTS[file])) { if (!kept(k)) continue; const c = new AudioBuffer({ length: Math.round(len * r), numberOfChannels: ch, sampleRate: r }); for (let q = 0; q < ch; q++) c.copyToChannel(b.getChannelData(q).subarray(Math.round(at * r), Math.round(at * r) + c.length), q); to[k] = c; }
}
export class Pack {
  private names: string[]; private past: string[] = []; constructor(kind: string) { this.names = Object.keys(FILES).filter(k => k.startsWith(kind) && /^\d+$/.test(k.slice(kind.length))); }
    static of(kind: string) { return Pack.all[kind] ??= new Pack(kind); } private static all: Record<string, Pack> = {};
  next() { const n = this.names, p = this.past; let k = ''; do k = n[rnd() * n.length | 0]; while (p.includes(k)); p.push(k); if (p.length > n.length >> 1) p.shift(); return k; }
}
