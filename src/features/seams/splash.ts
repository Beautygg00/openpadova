import type { Mesh, TileData } from '../../core/tile'; import { T } from '../../core/tile'; import type { Feet, Foot } from './foot';
  const MUCH = [.9, 1, .6, 1, 1.2, 1];
  const ROWS = [0, .05, .14, .3, .62], SHADE = [.62, .34, .17, .07, 0], STEP = 1.2, OUT = .005;
export function splash(t: TileData, feet: Feet, floor: (x: number, z: number) => number): Mesh | null {
  const P: number[] = [], Q: number[] = [], D: number[] = [], I: number[] = []; void t;
  const strip = (f: Foot, high: boolean) => { for (let k = 0; k < f.piece.length; k++) {
    const p = f.piece[k], L = f.s[k + 1] - f.s[k], c = Math.max(1, Math.ceil(L / STEP)), from = high ? Math.max(0, p.low) : 0, to = Math.min(p.top, ROWS[4]); if (to - from < .03 || L < .02) continue; const mx = (f.x[k] + f.x[k + 1]) / 2, mz = (f.z[k] + f.z[k + 1]) / 2; if (mx < 0 || mz < 0 || mx >= T || mz >= T) continue;
    const rows = [from, ...ROWS.filter(r => r > from + .01 && r < to - .01), to], shade = (h: number) => { for (let q = 1; q < 5; q++) if (h <= ROWS[q]) return SHADE[q - 1] + (SHADE[q] - SHADE[q - 1]) * (h - ROWS[q - 1]) / (ROWS[q] - ROWS[q - 1]); return 0; }; let was = -1;
    for (let j = 0; j <= c; j++) { const x = f.x[k] + (f.x[k + 1] - f.x[k]) * j / c, z = f.z[k] + (f.z[k + 1] - f.z[k]) * j / c, y = floor(x + p.nx * .1, z + p.nz * .1), here = P.length / 3; for (const h of rows) { P.push(x + p.nx * OUT, y + h, z + p.nz * OUT); Q.push(p.nx * 127, 0, p.nz * 127, 0); D.push(shade(h) * 255, h / ROWS[4] * 255, MUCH[p.from] * 200, high ? 255 : 0); } if (was >= 0) for (let q = 0; q < rows.length - 1; q++) I.push(was + q, here + q, was + q + 1, here + q, here + q + 1, was + q + 1); was = here; }
  } };
  for (const f of feet.low) strip(f, false); for (const f of feet.high) strip(f, true);
  return I.length ? { attrs: { position: { array: Float32Array.from(P), size: 3 }, normal: { array: Int8Array.from(Q), size: 4, norm: true }, dirt: { array: Uint8Array.from(D), size: 4, norm: true } }, index: Uint32Array.from(I) } : null;
}
