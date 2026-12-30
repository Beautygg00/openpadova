import type { Rail } from './data';
export interface Line { s: Float64Array; t: Float64Array; v: Float32Array; hold: Uint8Array; i: Int32Array; end: number }
export interface Go { id: number; line: Line; cars: number; model: number;   s: number; v: number; wait: number }
export class Timetable {
  lines: Line[] = []; round: number; private many: number[] = [];
  constructor(private R: Rail) {
    const a = R.a, n = a.r_n as Uint16Array; this.round = R.meta.round; let o = 0, p = 0;
    for (let k = 0; k < n.length; k++) { const N = n[k], i = new Int32Array(N), s = new Float64Array(N), t = new Float64Array(N), v = new Float32Array(N), hold = a.r_h.slice(o, o + N) as Uint8Array; let q = 0; for (let j = 0; j < N; j++) { p += a.r_i[o + j]; i[j] = p; v[j] = a.r_v[o + j] / 1000; q += a.r_t[o + j] / 1000 + (j ? hold[j - 1] : 0); t[j] = q; if (j) s[j] = s[j - 1] + Math.hypot(R.x[i[j]] - R.x[i[j - 1]], R.z[i[j]] - R.z[i[j - 1]]); } this.lines.push({ s, t, v, hold, i, end: q + hold[N - 1] }); o += N; }
    for (let d = 0; d < a.d_l.length; d++) this.many.push(Math.ceil(this.lines[a.d_l[d]].end / this.round));
  }
  each(clock: number, f: (g: Go) => void) {
    const a = this.R.a, g = {} as Go; for (let d = 0; d < a.d_l.length; d++) { const L = this.lines[a.d_l[d]], t0 = (((clock - a.d_s[d]) % this.round) + this.round) % this.round; for (let m = 0; m < this.many[d]; m++) { const t = t0 + m * this.round; if (t > L.end) break; this.at(L, t, g); g.id = d * 8 + m; g.line = L; g.cars = a.d_c[d]; g.model = a.d_m[d]; f(g); } }
  }
  private at(L: Line, t: number, g: Go) { let lo = 0, hi = L.t.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (L.t[m] <= t) lo = m; else hi = m; } if (t >= L.t[hi]) lo = hi; const u = t - L.t[lo] - L.hold[lo]; if (u <= 0 || lo === L.t.length - 1) { g.s = L.s[lo]; g.v = L.hold[lo] ? 0 : L.v[lo]; g.wait = u < 0 ? -u : 0; return; } const l = L.s[lo + 1] - L.s[lo], v0 = L.v[lo], v1 = L.v[lo + 1], A = l > .01 ? (v1 * v1 - v0 * v0) / (2 * l) : 0; g.s = Math.min(L.s[lo + 1], L.s[lo] + v0 * u + A * u * u / 2); g.v = Math.max(0, v0 + A * u); g.wait = 0; }
  place(L: Line, s: number, out: number[]) { const S = L.s, n = S.length; let k = Math.min(n - 2, Math.max(0, Math.floor(s / 5))); while (k > 0 && S[k] > s) k--; while (k < n - 2 && S[k + 1] < s) k++; const f = (s - S[k]) / Math.max(S[k + 1] - S[k], .01), a = L.i[k], b = L.i[k + 1], R = this.R; out[0] = R.x[a] + (R.x[b] - R.x[a]) * f; out[1] = R.y[a] + (R.y[b] - R.y[a]) * f; out[2] = R.z[a] + (R.z[b] - R.z[a]) * f; return R.flag[R.of[a]] & 2; }
}
