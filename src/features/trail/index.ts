import type { Ctx, Feature } from '../../core/types';
import type { At } from '../journey/map';
import { district, short, street } from '../journey/carto';
import { cap } from '../journey/caps';
import { el } from '../journey/hud';
import { feature as journey } from '../journey/index';
import { LEAST, Rides, fine, long, type Ride } from './rides';
import './style.css';
import { View, line } from './view';
import { JUMP, STEP, Way } from './way';
let ctx: Ctx, rides: Rides, view: View, begun = false;
 
let way: Way | null = null, began = 0, held = 0;
const sign = el('button', 'j-rec', '<i></i><b></b><span></span>');
 
function called(w: Way) {
  const area = (k: number) => district(ctx, w.x[k], w.z[k]) || 'Padova', road = (k: number) => short(street(ctx.graph.nearest(w.x[k], w.z[k], 40, q => !!q.name)?.edge.name ?? '')), e = w.n - 1, a = area(0), b = area(e);
  if (Math.hypot(w.x[0] - w.x[e], w.z[0] - w.z[e]) > 150) { if (a !== b) return `Da ${a} a ${b}`; const s = road(Math.min(3, e)), t = road(Math.max(0, e - 3)); return !s || !t ? `Giro in zona ${a}` : s === t ? `Lungo ${s}` : `Da ${s} a ${t}`; }
  let f = 0, d = 0; for (let k = 0; k < w.n; k++) { const q = Math.hypot(w.x[k] - w.x[0], w.z[k] - w.z[0]); if (q > d) { d = q; f = k; } } const c = area(f); return c === a ? `Giro in zona ${a}` : `Da ${a} a ${c} e ritorno`;
}
const rec = { get on() { return !!way; }, get far() { return fine(way?.len ?? 0); }, get many() { return rides?.list.length ?? 0; }, draw, toggle() { if (begun && journey.state === 'ride') way ? end() : start(); }, show() { if (begun) view.show(); } };
function start() { way = new Way(); began = Date.now(); held = 0; tell(); }
 
function end(): Ride | null {
  const w = way!, t = began; way = null; journey.hud.repaint(); if (w.len < LEAST) { rides.drop(t); journey.hud.say('Giro troppo breve, non è stato salvato', 4, 'trail'); tell(); return null; }
  const r = rides.add(t, w); tell(); journey.hud.say(`Giro salvato, ${long(r.len)}. Lo trovi nelle Impostazioni, sotto I tuoi giri`, 7, 'trail'); return r;
}
 
function tell() { sign.classList.toggle('on', !!way); sign.tabIndex = way ? 0 : -1; sign.children[2].innerHTML = matchMedia('(pointer: coarse)').matches ? 'ferma' : `<kbd>${cap('L')}</kbd>ferma`; miled(); }
function miled() { const s = rec.far, b = sign.children[1]; if (b.textContent !== s) b.textContent = s; }
function draw(g: CanvasRenderingContext2D, P: At, wide: number) { if (wide > 4 && view.open) view.draw(g, P, wide); if (way) line(g, way, P, wide); }
function begin() {
  begun = true; rides = new Rides(called); view = new View(rides); rides.changed = () => { tell(); if (view.open) view.write(); }; ctx.trail = rec as any  ; journey.hud.side.append(sign); sign.setAttribute('aria-label', 'Ferma la registrazione'); sign.onclick = () => { rec.toggle(); sign.blur(); };
  ctx.input.press('KeyL', () => rec.toggle()); ctx.on('set', n => { if (n === 'keys' || n === 'units') tell(); }); const hold = () => { if (way && way.len >= LEAST) rides.hold(began, way); }; addEventListener('pagehide', hold); document.addEventListener('visibilitychange', () => { if (document.hidden) hold(); }); tell();
}
export const feature: Feature & { rec: typeof rec; readonly rides: Rides; readonly view: View } = {
  name: 'trail', rec, get rides() { return rides; }, get view() { return view; },
  init(c) { ctx = c; },
  frame() {
    if (!begun) { if (!journey.map) return; begin(); } if (!way || journey.state !== 'ride') return; const r = ctx.ride, n = way.n; if (!n) { way.put(r.x, r.z, r.y); return; }
    const x = way.x[n - 1], z = way.z[n - 1], d = Math.hypot(r.x - x, r.z - z); if (d < STEP) return;
     
    if (d > JUMP) { if (way.len >= LEAST) end(); else { way = new Way(); way.put(r.x, r.z, r.y); journey.hud.repaint(); miled(); } return; }
    way.put(r.x, r.z, r.y); journey.hud.trace(x, z, r.x, r.z); miled(); if (way.len - held > 400) { held = way.len; rides.hold(began, way); }
  }
};
