import { Kit, type Paint } from './kit'; import { CELL } from './atlas';
export type P3 = [number, number, number];
export const GALV = 0x8c9294, GREY = 0x5a6064, BLACK = 0x191c1e, IRON = 0x222527, WHITE = 0xe4e3db, RED = 0xa8161d, YELLOW = 0xd9a80c, AMBER = 0xf08a10, TELECOM = 0x2f5540, STONE = 0xa89880, BLOND = 0xc2ab80, CONCRETE = 0x9b988e, SOIL = 0x2b2219, LEAF = 0x2f4a22;
export const arc = (n: number, f: (t: number) => P3) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const ngon = (n: number, r: number, turn = 0) => Array.from({ length: n }, (_, k) => [Math.cos(turn + k / n * Math.PI * 2) * r, Math.sin(turn + k / n * Math.PI * 2) * r]);
export function shape(k: Kit, cell: number, pts: number[][], z: number, w: number, h: number, o: Paint = {}) {
  k.paint(WHITE, { rough: .45, pic: cell, ...o }); const b = k.P.length / 3; for (const [x, y] of pts) k.vert(x, y, z, 0, 0, 1, x / w + .5, y / h + .5); for (let i = 1; i < pts.length - 1; i++) k.tri(b, b + i, b + i + 1);
}
export const rect = (w: number, h: number) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
export function panel(k: Kit, cell: number, x: number, y: number, z: number, w: number, h: number, ry = 0, o: Paint = {}, tall = 1) {
  k.at(x, y, z, () => { k.paint(WHITE, { rough: .4, pic: cell, ...o }).quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], [0, 0, 1, tall]); }, ry);
}
export function foot(k: Kit, r: number, h = .1) { k.lathe([[0, 0], [r * 1.9, 0], [r * 1.9, .02], [r * 1.35, .03], [r * 1.1, h]], 12); if (!k.q) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; k.cyl(Math.cos(a) * r * 1.6, .018, Math.sin(a) * r * 1.6, .01, .025, 6); } }
export function sticker(k: Kit, y: number, r: number, base: number, ry = .5) { if (k.q) return; k.at(0, y, 0, () => { k.paint(base, { rough: .5, pic: CELL.sticker, vary: true }).sheet((u, v) => { const a = -.9 + u * 1.8; return [Math.sin(a) * (r + .0015), (v - .5) * r * 2.2, Math.cos(a) * (r + .0015)]; }, 8, 1, false); }, ry); }
