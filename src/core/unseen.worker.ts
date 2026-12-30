import { split, SIDE } from './parts'; import { simpler } from './cast'; import { T, type Mesh } from './tile';
self.onmessage = (e: MessageEvent) => {
  const { id, position, index } = e.data as { id: number; position: Float32Array; index: Uint32Array | Uint16Array }; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let k = 0; k < position.length; k += 3) { const x = position[k], z = position[k + 2]; if (x < a) a = x; if (x > c) c = x; if (z < b) b = z; if (z > d) d = z; }
  const tile = a > -30 && b > -30 && c < T + 30 && d < T + 30 && Math.max(c - a, d - b) > T * .6, m: Mesh = { attrs: { position: { array: position, size: 3 } }, index }; split(m, undefined, tile && index.length < 1.2e5 ? SIDE as 4 : 8); const p = m.parts, cast = simpler(m); (self as any).postMessage({ id, index: m.index, parts: p, cast }, [m.index!.buffer, p.at.buffer, p.box.buffer, p.cell.buffer, ...(cast ? [cast.index.buffer, cast.at.buffer] : [])]);
};
