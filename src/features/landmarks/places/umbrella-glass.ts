import { rnd, type Paint, type Shape } from '../kit';
const EYE = 1.7, BACK = 24, SPRING = 14.2, CLEAR: [number, number, number] = [215, 212, 202], DIM: [number, number, number] = [92, 104, 107];
function through(x: number, y: number) {
  const at = (d: number) => { const k = (BACK + d) / BACK; return [x * k, EYE + (y - EYE) * k]; }, far = (v: number, d: number) => v + (.7 - v) * Math.min(1, d / 75);
  const u = (X: number, d: number) => { const f = (X - 4 + .03 * d) / 11 + .5; return (f - Math.floor(f)) * 2 - 1; };
  for (let d = 1; d < 80; d += .6) {
    const [X, Y] = at(d);
    for (const p of [8, 20, 32, 44]) if (d >= p && d - .6 < p) { const [a, b] = at(p), c = Math.round((a - 5) / 22) * 22 + 5, q = (a - c) / 11, e = b > SPRING ? Math.hypot(q, (b - SPRING) / 6.7) : Math.abs(q); if (e > .955 && e < 1 || e > .87 && e < .9) return far(.12, p); if (e >= .9 && e <= .955 && Math.abs(Math.sin(Math.atan2(b - SPRING, a - c) * 16)) > .72) return far(.25, p); if (b > 20.3 && b < 20.75) return far(.2, p); }
    const v = u(X, d); if (Y < 21.1 + 2.5 * Math.min(1, (1 - Math.abs(v)) / .73)) continue;
    const s = Math.abs(v), t = d / 4.1 - Math.floor(d / 4.1), pane = Math.floor(d / .82) + Math.floor(v * 4) * 31 + Math.floor(X / 11) * 97; if (s > .94) return far(.1, d); if (t < .07) return far(.18, d); if (s > .52 && s < .56 || s > .25 && s < .28) return far(.3, d); return far((v < 0 ? .98 : .74) - rnd(pane, 5) * .14, d);
  }
  return .7;
}
export function glazing(s: Shape, x: number, w: number, lights: number, rows: number[], z: number, shift: number) {
  const near = !s.lod, m = near ? 3 : 1, u = w / lights, l = x - w / 2, sheet: Paint = { c: 0x9aa7ab, rough: .13, metal: .42, glow: .42 }; s.paint(sheet);
  const tone = (X: number, Y: number, r: number) => { let a = 0; for (const p of [-.33, 0, .33]) for (const q of [-.33, 0, .33]) a += through(X + shift + p * r, Y + q * r); return a / 9; };
  for (let j = 0; j < rows.length - 1; j++) {
    const y0 = rows[j], h = rows[j + 1] - y0, n = near ? Math.max(2, Math.round(h / .15)) : 1, step = near ? u / m : u * .9, T: number[][] = Array.from({ length: n + 1 }, (_, b) => Array.from({ length: lights * m + 1 }, (_, a) => tone(l + a * u / m, y0 + b * h / n, step)));
    for (let k = 0; k < lights; k++) {
      const key = Math.round((x + shift) * 7) + k * 13, ax = (rnd(key, j) - .5) * .03, ay = (rnd(key, j + 40) - .5) * .03, own = .9 + rnd(key, j + 80) * .2, dust = 1 - .16 * Math.max(0, 1 - (y0 - 9.8) / 2);
      for (let b = 0; b < n; b++) for (let a = 0; a < m; a++) {
        const P = (i: number, g: number): [number, number, number] => [l + (k + i / m) * u, y0 + g * h / n, z + ax * (i / m - .5) * u + ay * (g / n - .5) * h], i = s.n; s.quad(P(a, b), P(a + 1, b), P(a + 1, b + 1), P(a, b + 1)); if (s.n === i) continue;
        [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([p, q], v) => { const t = Math.max(0, Math.min(1, T[b + q][k * m + a + p] * own * dust)); for (let g = 0; g < 3; g++) s.C[(i + v) * 4 + g] = DIM[g] + (CLEAR[g] - DIM[g]) * t; });
      }
    }
  }
}
