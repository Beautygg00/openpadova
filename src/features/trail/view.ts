import { hand } from '../../core/line';
import { INK, ORANGE } from '../journey/carto';
import { el } from '../journey/hud';
import { feature as journey } from '../journey/index';
import { high, long, when, type Ride, type Rides } from './rides';
import type { Way } from './way';
import type { At } from '../journey/map';
const button = (t: string, f: () => void, cls = '') => { const b = el('button', cls); b.textContent = t; b.onclick = f; return b; };
 
function run(g: CanvasRenderingContext2D, w: Way, P: At) {
  const W = g.canvas.width, H = g.canvas.height; let on = false, a = 0, b = 0; g.beginPath();
  for (let k = 0; k < w.n; k++) {
    const [x, y] = P(w.x[k], w.z[k]); if (!(x === x)) { on = false; a = b = -1e4; continue; } if (k && k < w.n - 1 && Math.abs(x - a) + Math.abs(y - b) < 1.5) continue;
    if (k && !(a < -9 && x < -9 || b < -9 && y < -9 || a > W && x > W || b > H && y > H)) { if (!on) g.moveTo(a, b); g.lineTo(x, y); on = true; } else on = false; a = x; b = y;
  }
}
 
export function line(g: CanvasRenderingContext2D, w: Way, P: At, wide: number) { if (w.n < 2) return; g.save(); g.lineJoin = g.lineCap = 'round'; run(g, w, P); if (wide > 4) { g.strokeStyle = '#fffdf8'; g.lineWidth = wide + 3; g.stroke(); } g.strokeStyle = ORANGE; g.lineWidth = wide; g.stroke(); g.restore(); }

export class View {
  private root = el('div', 't-rides'); private chosen: Ride | null = null; private over: Ride | null = null;   private gone: Ride | null = null;
  constructor(private rides: Rides) {}
  get open() { return journey.map.open && journey.map.other === this; }
   
  show(r: Ride | null = this.rides.list[0] ?? null) { this.gone = this.over = null; journey.panel.host(this.root); journey.map.other = this; this.pick(r); }
  private pick(r: Ride | null) {
    this.chosen = r; this.write(); if (!r) { journey.map.home(); journey.map.redraw(); return; } const w = this.rides.line(r), x = Array.from(w.x.subarray(0, w.n)), z = Array.from(w.z.subarray(0, w.n));
    journey.map.look(Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)); this.root.querySelector('.at')?.scrollIntoView({ block: 'nearest' });
  }
   
  write() {
    const { rides } = this, rows = rides.list.map(r => {
      const b = el('button', r === this.chosen ? 'j-place at' : 'j-place'), n = el('b'), s = el('span'); n.textContent = r.name; s.textContent = long(r.len); b.append(n, s); b.onclick = () => this.pick(r); b.onpointerenter = () => this.hover(r); b.onpointerleave = () => this.hover(null); if (r !== this.chosen) return [b];
      const more = el('div', 't-more'), said = el('p'); said.textContent = `${when(r.t)}${r.climb < 3 ? '' : `, ${high(r.climb)} di salita`}`; more.append(said, button('Salva come GPX', () => void hand(rides.file(r)), 'j-reset'), button('Elimina', () => { rides.drop(r.t); this.gone = r; this.pick(null); }, 'j-reset')); return [b, more];
    }).flat();
    this.root.replaceChildren(button('Torna alla mappa', () => journey.show('map'), 'j-reset'), el('h3', '', 'I tuoi giri'), ...rows); if (rides.full) this.root.append(el('p', '', 'Non c’era spazio per salvare l’ultimo giro. Esportalo ora o elimina un giro vecchio.'));
    const g = this.gone; if (g) this.root.append(button(`Recupera ${g.name}`, () => { this.gone = null; rides.back(g); this.pick(g); }, 'j-reset'));
  }
  private hover(r: Ride | null) { if (this.over !== r) { this.over = r; journey.map.redraw(); } }
   
  click(x: number, z: number, reach: number) {
    let best: Ride | null = null, d = reach;
    for (const r of this.rides.list) { const w = this.rides.line(r); for (let k = 1; k < w.n; k++) { const dx = w.x[k] - w.x[k - 1], dz = w.z[k] - w.z[k - 1], s = Math.max(0, Math.min(1, ((x - w.x[k - 1]) * dx + (z - w.z[k - 1]) * dz) / (dx * dx + dz * dz || 1))), q = Math.hypot(w.x[k - 1] + dx * s - x, w.z[k - 1] + dz * s - z); if (q < d) { d = q; best = r; } } }
    if (best) this.pick(best);
  }
  draw(g: CanvasRenderingContext2D, P: At, wide: number) {
    const top = this.over ?? this.chosen; g.save(); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = ORANGE; g.globalAlpha = .4; g.lineWidth = 3; for (const r of this.rides.list) if (r !== top) { run(g, this.rides.line(r), P); g.stroke(); } g.restore(); if (!top) return;
    const w = this.rides.line(top), s = wide * 2.4; line(g, w, P, wide); for (const [k, fill] of [[0, '#fffdf8'], [w.n - 1, INK]] as const) { const [px, py] = P(w.x[k], w.z[k]), x = px - s / 2, y = py - s / 2; g.fillStyle = fill; g.strokeStyle = k ? '#fffdf8' : INK; g.lineWidth = 2; g.fillRect(x, y, s, s); g.strokeRect(x, y, s, s); }
  }
}
