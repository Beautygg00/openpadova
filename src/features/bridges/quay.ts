import { Mould, skin, type P3, type Part } from './kit'; import { tube } from './foot';
  export type Run = [number, number, number][];
const WHITE = skin([206, 207, 201], 0, .3, .45, .5), YELLOW = skin([206, 160, 40], 0, .3, .4, .4), BLACK = skin([36, 36, 38], 0, .35, .4, .4), RED = skin([176, 40, 34], 0, .05, .3, .5);
export function quays(runs: Run[], rails: number[], water: number): Part[] {
  const cells = new Map<string, Mould>(), H = 1.12, all: Part[] = []; runs.forEach((run, i) => {
    let d = 0, next = 9 + (i * 13) % 17, turn = i; for (let k = 0; k < run.length - 1; k++) {
      const [x0, z0, y0] = run[k], [x1, z1, y1] = run[k + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < .05) continue; const id = `${Math.floor(x0 / 96)} ${Math.floor(z0 / 96)}`; let m = cells.get(id); if (!m) cells.set(id, m = new Mould([Math.floor(x0 / 96) * 96 + 48, 0, Math.floor(z0 / 96) * 96 + 48])); const t: P3 = [(x1 - x0) / L, 0, (z1 - z0) / L], P = (f: number, h: number): P3 => [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + h, z0 + (z1 - z0) * f];
      m.use(WHITE, .97); for (const h of [.42, .76, H]) tube(m, P(0, h), P(1, h), h === H ? .032 : .022, h === H ? 7 : 5); const n = Math.max(1, Math.round(L / 2)); for (let j = 0; j < n; j++) { const p = P(j / n, 0); m.lathe(p[0], p[2], p[1], [[.09, -.05], [.09, .03], [.036, .04], [.036, H + .02], [0, H + .045]], 7); }
      rails.push(x0, z0, x1, z1, y0, y1, 1.4); d += L;
      if (d <= next || L < 1.4) continue; next = d + 31; const p = P(.5, 0), s: P3 = [-t[2], 0, t[0]], q = (g: number, o: number, y: number): P3 => [p[0] + t[0] * g + s[0] * o, y, p[2] + t[2] * g + s[2] * o]; turn++;
      if (turn % 3) { m.use(YELLOW); for (const g of [-.23, .23]) { tube(m, q(g, 0, p[1] + H), q(g, 0, p[1] + H + .28), .024, 6); tube(m, q(g, 0, p[1] + H + .28), q(g, .36, p[1] + H + .1), .024, 6); tube(m, q(g, .36, p[1] + H + .1), q(g, .36, water - 1), .024, 6); } m.light(.8); for (let y = p[1] + .1; y > water - 1; y -= .3) tube(m, q(-.23, .36, y), q(.23, .36, y), .013, 5); }
      else { m.use(WHITE); const c = p[1] + .92, O = (b: number, o: number): P3 => { const u = b / 16 * Math.PI * 2; return q(Math.cos(u) * .27, o, c + Math.sin(u) * .27); }; m.box([p[0], c, p[2]], [t[0] * .42, 0, t[2] * .42], [0, .44, 0], [s[0] * .02, 0, s[2] * .02]); for (let a = 0; a < 16; a++) { m.use(a % 4 === 3 ? WHITE : RED); tube(m, O(a, -.07), O(a + 1, -.07), .05, 6); } }
      m.use(BLACK, .95); const b = q(3.1, -.62, 0); m.lathe(b[0], b[2], p[1] - .03, [[.27, 0], [.27, .05], [.16, .1], [.14, .34], [.21, .42], [.22, .5], [.14, .56], [0, .58]], 14);
    }
  });
  for (const m of cells.values()) { const p = m.done('iron', 'quay'); if (p) all.push(p); } return all;
}
