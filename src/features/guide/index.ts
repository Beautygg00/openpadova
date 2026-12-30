import type { Ctx, Feature } from '../../core/types';
import { metric } from '../../core/settings';
import { INK, ORANGE, short, street } from '../journey/carto';
import { el } from '../journey/hud';
import { feature as journey } from '../journey/index';
import type { At, Pick } from '../journey/map';
import { Line } from './line';
import './style.css';
import { at, nearest, route, type Way } from './way';
 
const LEFT = 34, AGAIN = 2.5, END = 14;
const one = (v: number) => v < 9.95 ? v.toFixed(1) : String(Math.round(v)), step = (v: number, s: number) => Math.max(s, Math.round(v / s) * s);
 
const far = (m: number) => { if (metric()) return m < 950 ? `${step(m, m < 100 ? 10 : 50)} m` : `${one(m / 1000)} km`; const y = m * 1.0936; return y < 400 ? `${step(y, y < 100 ? 10 : 50)} iarde` : `${one(m / 1609.344)} mi`; };
const said = (a: number) => { const b = Math.abs(a) * 180 / Math.PI, s = a < 0 ? 'sinistra' : 'destra'; return b < 50 ? `Tieni la ${s}` : b < 125 ? `Gira a ${s}` : b < 152 ? `Curva stretta a ${s}` : 'Torna indietro'; };
 
function arrow(a: number) {
  if (Math.abs(a) > 2.6) return `<path${a > 0 ? ' transform="scale(-1 1)"' : ''} d="M7 12V-3a6 6 0 0 0-12 0V7M-9.5 2.5-5 7.5-.5 2.5"/>`;
  const s = Math.sign(a), b = Math.min(Math.abs(a), 2.16), sharp = b > 1.95, l = sharp ? 15.5 : 12, r = sharp ? 6.2 : 7, x = -s * (sharp ? 6.5 : b > .9 ? 5.5 : 3), y = sharp ? -10 : b > 1.2 ? -4 : 1, c = s * b, ex = x + Math.sin(c) * l, ey = y - Math.cos(c) * l;
  const back = (t: number) => `${(ex - Math.sin(c + t) * r).toFixed(1)} ${(ey + Math.cos(c + t) * r).toFixed(1)}`, tip = `${ex.toFixed(1)} ${ey.toFixed(1)}`; return `<path d="M${x.toFixed(1)} 12V${y}L${tip}M${back(.75)}L${tip}L${back(-.75)}"/>`;
}
const FLAG = '<path d="M-6 12V-11M-6-10H8V0H-6"/>';

let ctx: Ctx, guide: Guide | null = null;
class Guide {
    d = 0; private way!: Way; private line: Line | null = null; private box = el('button', 'g'); private sign = el('i'); private far = el('span'); private head = el('b'); private tick = 0; private off = 0; private was = ''; private over = false;
  constructor(private to: Pick) { const p = el('p'); p.append(this.far, this.head); this.box.append(this.sign, p); this.box.setAttribute('role', 'status'); this.box.title = 'Chiudi le indicazioni'; this.box.onclick = () => this.stop(); }
   
  find(): boolean {
    const G = ctx.graph, r = ctx.ride, a = G.street(r.x, r.z), b = G.street(this.to.x, this.to.z), w = a && b && route(G, a, b, r.yaw); if (!w) return false;
    this.way = w; this.d = this.off = 0; this.line?.dispose(); this.line = new Line(ctx, w, matchMedia('(prefers-reduced-motion: reduce)').matches); if (!this.box.isConnected) journey.hud.root.append(this.box); this.box.classList.add('on'); journey.hud.repaint(); return true;
  }
   
  draw(g: CanvasRenderingContext2D, P: At, wide: number) {
    const w = this.way, run = (a: number, b: number) => { const p = at(w, a), q = at(w, b); g.beginPath(); g.moveTo(...P(p.x, p.z)); for (let k = 0; k < w.n; k++) if (w.d[k] > a && w.d[k] < b) g.lineTo(...P(w.x[k], w.z[k])); g.lineTo(...P(q.x, q.z)); };
    g.save(); g.lineJoin = g.lineCap = 'round'; run(this.d, w.len); g.strokeStyle = '#fffdf8'; g.lineWidth = wide + 3; g.stroke(); g.strokeStyle = ORANGE; g.lineWidth = wide; g.stroke(); const [x, y] = P(w.x[w.n - 1], w.z[w.n - 1]), s = wide * 2.2; g.fillStyle = '#fffdf8'; g.fillRect(x - s / 2 - 2, y - s / 2 - 2, s + 4, s + 4); g.fillStyle = INK; g.fillRect(x - s / 2, y - s / 2, s, s); g.restore();
  }
  frame(dt: number) {
    const w = this.way, r = ctx.ride, riding = journey.state === 'ride'; if (this.over) return; this.line?.frame(dt, this.d, true); if (!riding || (this.tick -= dt) > 0) return; this.tick = .1;
    const f = ctx.ride.forward, q = nearest(w, r.x, r.z, Math.max(0, this.d - 30), Math.min(w.len, this.d + 90), f.x, f.z), lost = q.far > LEFT; this.off = lost ? this.off + .1 : 0; if (this.off > AGAIN) { if (!this.find()) this.stop(); return; } if (lost) return;
    if (Math.floor(q.d / 60) !== Math.floor(this.d / 60)) journey.hud.repaint(); this.d = q.d; if (w.len - q.d < END) { this.arrive(); return; }
    const t = w.turns.find(t => t.d > q.d - 3); if (!t) this.put(FLAG, far(w.len - q.d), this.to.title); else { const m = t.d - q.d; this.put(arrow(t.angle), m < 14 ? 'Ora' : far(m), t.name ? short(street(t.name)) : said(t.angle)); }
  }
  private put(sign: string, near: string, head: string) { const k = sign + head; if (k !== this.was) { this.was = k; this.sign.innerHTML = `<svg viewBox="-14 -14 28 28" aria-hidden="true">${sign}</svg>`; this.head.textContent = head; } if (this.far.textContent !== near) this.far.textContent = near; }
  private arrive() { this.put(FLAG, 'Arrivo', this.to.title); this.over = true; ctx.guide = undefined; journey.hud.repaint(); this.line?.dispose(); this.line = null; setTimeout(() => this.stop(), 5000); }
  stop() { this.over = true; this.box.classList.remove('on'); setTimeout(() => this.box.remove(), 500); this.line?.dispose(); this.line = null; if (guide === this) { guide = null; ctx.guide = undefined; journey.hud.repaint(); } }
}
function begin(p: Pick) { guide?.stop(); const g = new Guide(p); if (!g.find()) { journey.hud.say('Nessuna strada porta lì', 4, 'guide'); return; } guide = g; ctx.guide = { draw: (a: CanvasRenderingContext2D, P: At, wide: number) => g.draw(a, P, wide) } as any  ; journey.hud.repaint(); }
export const feature: Feature & { readonly guide: Guide | null } = {
  name: 'guide', get guide() { return guide; }, init(c) { ctx = c; c.on('guide', begin);   c.on('picked', () => guide?.stop()); }, frame(dt) { guide?.frame(dt); }
};
