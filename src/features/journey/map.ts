import type { Ctx } from '../../core/types';
import type { Spot } from '../../core/graph';
import { flight } from '../../../places/here.ts';
import { Carto, INK, ORANGE, PAPER, arrow, district, elsewhere, short, stands, street } from './carto';
import { afoot, el, facing } from './hud';
import { LEAST, Lift, MOST, smooth, tiltAt, type Look } from './lift';
import { Names } from './names';
import { near } from './flight';
import type { Done } from './done';
import type { Place, Places } from './places';
import { Ribbons } from './ribbons';
import { finger } from './touch';
export interface Pick { kind: 'place' | 'street' | 'corner' | 'district' |   'end'; x: number; z: number; title: string; line: string; place?: Place }
 
export type At = (x: number, z: number) => [number, number];
 
export interface Other { click(x: number, z: number, reach: number): void }
 
const HIDDEN = { landmark: 'Un luogo da scoprire', subway: 'Una fermata', mural: 'Un murale da scoprire' };

export class BigMap {
  root = el('div', 'j-map');   open = false; other: Other | null = null;   go = (_: Pick) => {}; way = (_: Pick) => {};   cover = 0; low = 0;
  lift: Lift; names: Names; streets: Ribbons; private cv = el('canvas'); private g = this.cv.getContext('2d')!; private tip = el('div', 'j-tip'); private card = el('div', 'j-card'); private legend = el('div', 'j-legend'); private seen = 0; private clean = true; private t = 0;
  private goal: Look; private slide = { x: 0, z: 0 }; private hover: Pick | null = null; private chosen: Pick | null = null; private fingers = new Map<number, { x: number; y: number }>(); private moved = 0; private pinch = 0; private held: { x: number; z: number } | null = null; private turns = false;
  constructor(private ctx: Ctx, private carto: Carto, private places: Places, private done: Done) {
    this.lift = new Lift(ctx); this.goal = { ...this.lift.v }; this.names = new Names(ctx, carto, places, this.lift); this.names.finished = (x, z) => { if (!done.known) return false; return !!ctx.graph.nearest(x, z, 14, e => done.streets.has(e.id)); }; this.names.covered = () => finger.on ? [this.legend.getBoundingClientRect(), { left: 0, right: innerWidth, top: innerHeight - this.low, bottom: innerHeight }].filter(r => r.bottom > r.top) : []; this.streets = new Ribbons(ctx); this.cv.tabIndex = 0; this.cv.setAttribute('aria-label', 'Mappa della città dall’alto. Le frecce la spostano, più e meno la avvicinano e la allontanano.');
    const zoom = el('div', 'j-zoom'); for (const [t, label, f] of [['+', 'Avvicina', 1.7], ['\u2212', 'Allontana', 1 / 1.7]] as const) { const b = el('button', '', t); b.setAttribute('aria-label', label); b.onclick = () => this.by(f); zoom.append(b); }
    this.root.append(this.cv, this.tip, this.card, zoom, this.legend); void done.ready.then(() => { const k = el('p', '', `<i class="clear"></i>Finito<span>${done.km.toFixed(0)} km</span>`), b = el('p', '', `<i class="hatch"></i>In costruzione<span>${(done.of - done.km).toFixed(0)} km</span>`); this.legend.replaceChildren(...(done.known ? [k, b] : []), ...(carto.subway.length ? [el('p', '', '<i class="sub"></i>Tram')] : []), el('p', '', '<i class="been"></i>Il tuo giro'), el('p', '', '<i class="end"></i>Fine della mappa')); this.names.stale = true; }); this.wire(); this.size(); ctx.on('ready', () => { const m = this.middle(); if (carto.river && !elsewhere(ctx)) this.streets.water(carto.river, (ctx.index.sea ?? 0) + .9); void this.streets.build(m.x, m.z).catch(e => console.error('journey: no streets on the map', e)); });
  }
  private middle() { return elsewhere(this.ctx) ? { x: this.ctx.ride.x, z: this.ctx.ride.z, far: 1500 } : flight.MAP; }
  private size() { const dpr = Math.min(2, devicePixelRatio || 1); this.cv.width = Math.round(innerWidth * dpr); this.cv.height = Math.round(innerHeight * dpr); this.names && (this.names.stale = true); }
  resize() { this.size(); }
   
  warm() { const m = this.middle(); void this.names.warm(m.x, m.z); }
  redraw() { this.names.stale = true; }
   
  private centre(x: number, z: number, d: number, yaw = 0): Look { d = Math.min(MOST, Math.max(LEAST, d)); const k = this.lift.grain(innerHeight, d), m = this.cover / 2 * k, s = this.low / 2 * k / Math.sin(tiltAt(d)); return { x: x - Math.cos(yaw) * m - Math.sin(yaw) * s, z: z - Math.sin(yaw) * m + Math.cos(yaw) * s, d, yaw, tilt: tiltAt(d) }; }
   
  look(x0: number, z0: number, x1: number, z1: number) { const one = this.lift.grain(innerHeight, 1); this.goal = this.centre((x0 + x1) / 2, (z0 + z1) / 2, Math.max(420, Math.max((x1 - x0) / (innerWidth - this.cover - 140), (z1 - z0) / (innerHeight - this.low - 160)) / one)); this.choose(null); }
   
  private overall(): Look { const r = this.ctx.ride, m = this.middle(), far = Math.hypot(r.x - m.x, r.z - m.z), k = smooth(2600, 1100, far); return this.centre(r.x + (m.x - r.x) * .62 * k, r.z + (m.z - r.z) * .62 * k, m.far); }
  home() { this.goal = this.overall(); }
   
  show() { this.other = null; this.hover = null; this.choose(null); this.open = true; this.root.classList.add('on'); this.slide.x = this.slide.z = 0; this.lift.lens(this.lift.u ? this.ctx.camera.zoom : 1.55); if (this.lift.u <= 0) { this.goal = this.overall(); Object.assign(this.lift.v, this.goal); } this.lift.rise(); }
   
  drop(landed: () => void) { this.shut(); this.lift.landed = landed; this.lift.drop(); }
   
  leave() { this.shut(); this.lift.let(); }
  private shut() { this.open = false; this.root.classList.remove('on', 'drag'); this.tip.classList.remove('on'); this.choose(null); this.fingers.clear(); this.held = null; }
  focus() { this.cv.focus({ preventScroll: true }); }
   
  peek(p: Pick | null, move = false) { this.hover = p; this.names.hot = (p ?? this.chosen)?.place ?? null; this.names.stale = true; this.tip.classList.remove('on'); if (p && move) this.goal = this.centre(p.x, p.z, Math.min(this.goal.d, p.kind === 'district' ? 1100 : 700), this.goal.yaw); }
   
  choose(p: Pick | null) {
    this.chosen = p; this.names.hot = p?.place ?? null; this.names.stale = true; this.card.classList.toggle('on', !!p); if (!p) return; this.tip.classList.remove('on');
    const known = !p.place || this.places.has(p.place) || p.place.start, name = el('strong'), line = el('span'), go = el('button', 'j-go', 'Vola qui'), way = el('button', 'j-way', 'Portami lì in bici'); name.textContent = p.title; line.textContent = [p.line, this.state(p)].filter(Boolean).join('. ');
    this.card.replaceChildren(name, line, ...(p.place && known ? [el('p', '', p.place.fact)] : [])); go.onclick = () => this.go(p); way.onclick = () => this.way(p); const both = el('div'); both.append(go, way); if (p.kind !== 'end') this.card.append(both); if (finger.on) { const shut = el('button', 'j-x', '\u00d7'); shut.setAttribute('aria-label', 'Chiudi'); shut.onclick = () => this.choose(null); this.card.append(shut); } if (finger.phone) this.goal = this.centre(p.x, p.z, this.goal.d, this.goal.yaw);
  }
   
  private state(p: Pick) { if (!this.done.known || p.kind !== 'corner') return ''; const s = this.ctx.graph.nearest(p.x, p.z, 20, e => e.ride && !e.tunnel); return s && this.done.streets.has(s.edge.id) ? 'Finito' : 'In costruzione'; }
  private P: At = (x, z) => this.lift.to(x, Math.max(0, this.ctx.world.height(x, z)), z);
   
  private pin() { const p = this.chosen; if (!p) return; if (finger.phone) { this.card.style.transform = ''; return; }   const c = this.card, w = c.offsetWidth, h = c.offsetHeight, [x, y] = this.P(p.x, p.z), left = x + 22 + w > innerWidth - 12 ? x - 22 - w : x + 22; if (x === x) c.style.transform = `translate(${Math.round(Math.max(this.cover + 12, left))}px,${Math.round(Math.min(innerHeight - h - 12, Math.max(12, y - 34)))}px)`; }
   
  private by(f: number, at?: { x: number; y: number }) {
    const g = this.goal, d = Math.min(MOST, Math.max(LEAST, g.d / f)), k = d / g.d, p = at ?? { x: (innerWidth + this.cover) / 2, y: (innerHeight - this.low) / 2 }, w = this.lift.under(p.x, p.y), v = this.lift.v, wx = w.x + g.x - v.x, wz = w.z + g.z - v.z;
    g.x = wx + (g.x - wx) * k; g.z = wz + (g.z - wz) * k; g.d = d; g.tilt = tiltAt(d) + (this.turns ? g.tilt - tiltAt(d / k) : 0); this.hold(g); this.slide.x = this.slide.z = 0; this.tip.classList.remove('on');
  }
  private hold(p: { x: number; z: number }) { p.x = Math.min(2300, Math.max(-1700, p.x)); p.z = Math.min(1500, Math.max(-2300, p.z)); }
  private wire() {
    const c = this.cv; c.addEventListener('contextrestored', () => this.names.fresh());   c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('wheel', e => { e.preventDefault(); if (this.open) this.by(Math.exp(-Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * (e.ctrlKey ? .02 : .006)), { x: e.clientX, y: e.clientY }); }, { passive: false });
    c.addEventListener('pointerdown', e => { if (!this.open) return; c.setPointerCapture(e.pointerId); this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.moved = this.fingers.size > 1 ? 99 : 0; this.slide.x = this.slide.z = 0; this.pinch = 0; Object.assign(this.goal, this.lift.v); this.held = e.button === 2 ? null : this.lift.under(e.clientX, e.clientY); });
    c.addEventListener('pointermove', e => {
      const f = this.fingers.get(e.pointerId); if (!f) { if (e.pointerType === 'mouse' && this.open) this.point(e.clientX, e.clientY); return; }
      const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; this.moved += Math.abs(dx) + Math.abs(dy); if (this.moved < 5) return; const g = this.goal; this.root.classList.add('drag'); this.tip.classList.remove('on');
      if (this.fingers.size === 2) { const [a, b] = [...this.fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (this.pinch) this.by(d / this.pinch, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); this.pinch = d; return; }
      if (e.buttons & 2) { this.turns = true; g.yaw += dx * .005; g.tilt = Math.min(1.5, Math.max(.42, g.tilt + dy * .004)); return; }
      if (!this.held) return; const now = this.lift.under(e.clientX, e.clientY), v = this.lift.v, mx = this.held.x - now.x, mz = this.held.z - now.z; g.x = v.x + mx; g.z = v.z + mz; this.hold(g); v.x = g.x; v.z = g.z; this.lift.shift(mx, mz); this.slide = { x: this.slide.x * .5 + mx * 30, z: this.slide.z * .5 + mz * 30 }; this.last = performance.now();
    });
    const up = (e: PointerEvent) => {
      if (!this.fingers.delete(e.pointerId)) return; this.root.classList.remove('drag'); this.pinch = 0; this.held = null; if (performance.now() - this.last > 60) this.slide.x = this.slide.z = 0; if (e.type !== 'pointerup' || this.moved >= 5) return;
      const mouse = e.pointerType === 'mouse'; if (this.other) { const p = this.lift.under(e.clientX, e.clientY); this.other.click(p.x, p.z, (mouse ? 14 : 26) * this.lift.grain()); return; } this.point(e.clientX, e.clientY, !mouse); this.choose(this.hover);
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('dblclick', () => { if (this.chosen && this.chosen.kind !== 'end' && !this.other) this.go(this.chosen); }); c.addEventListener('pointerleave', () => { this.hover = null; if (this.open) { this.names.hot = this.chosen?.place ?? null; this.names.stale = true; } this.tip.classList.remove('on'); });
  }
  private last = 0;
   
  steer(e: KeyboardEvent) {
    const g = this.goal, s = 110 * this.lift.grain(), d = ({ ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] } as Record<string, number[]>)[e.key];
    if (d) { const c = Math.cos(g.yaw), n = Math.sin(g.yaw); g.x += d[0] * c - d[1] * n; g.z += d[0] * n + d[1] * c; this.hold(g); e.preventDefault(); } else if (e.key === '+' || e.key === '=') this.by(1.5); else if (e.key === '-') this.by(1 / 1.5);
    else if (e.key === 'Enter' && !this.other) { if (this.chosen && this.chosen.kind !== 'end') this.go(this.chosen); else { this.point((innerWidth + this.cover) / 2, innerHeight / 2); this.choose(this.hover); } }
  }
   
  private point(px: number, py: number, fat = false) {
    if (this.other) { this.hover = null; return; } const { x, z } = this.lift.under(px, py), was = this.hover, grain = this.lift.grain(), on = this.names.hit(px, py, fat ? 24 : 12); let best: Pick | null = on ? this.pick(on) : null;
    if (!best) { const s = this.street(x, z, fat ? Math.max(110, 60 * grain)   : Math.max(30, 26 * grain)); if (s) { const c = this.ctx.graph.cross(s), h = district(this.ctx, s.x, s.z); best = { kind: 'corner', x: s.x, z: s.z, title: street(s.edge.name) || h || 'Un vicolo', line: [c ? 'angolo ' + short(street(c)) : '', h].filter(Boolean).join(', ') }; } }
    if (!best && !stands(this.ctx, x, z, 0)) best = { kind: 'end', x, z, title: 'Fuori mappa', line: 'La città finisce alla linea tratteggiata' };
    this.hover = best; this.cv.style.cursor = best && best.kind !== 'end' ? 'pointer' : ''; if (best?.place !== was?.place) { this.names.hot = (best ?? this.chosen)?.place ?? null; this.names.stale = true; } if (!best || fat || this.chosen && best.x === this.chosen.x) { this.tip.classList.remove('on'); return; }
    if (best.title !== was?.title || best.line !== was?.line) { const t = el('b'), l = el('span'); t.textContent = best.title; l.textContent = [best.line, this.state(best)].filter(Boolean).join('. '); this.tip.replaceChildren(t, l); } this.tip.classList.add('on'); const w = this.tip.offsetWidth, h = this.tip.offsetHeight, X = px, Y = py; this.tip.style.transform = `translate(${Math.min(innerWidth - w - 12, Math.max(12, X + 16)).toFixed(0)}px,${(Y + h + 26 > innerHeight ? Y - h - 14 : Y + 18).toFixed(0)}px)`;
  }
   
  pick(p: Place): Pick {
    const known = this.places.has(p) || p.start || p.kind === 'subway', s = p.kind === 'subway' ? null : this.street(p.x, p.z, 120), on = s ? street(s.edge.name) : '';
    return { kind: 'place', x: p.x, z: p.z, title: known ? p.n : HIDDEN[p.kind], line: p.kind === 'subway' ? 'Fermata' : [on !== p.n ? on : '', p.area !== p.n && p.area !== on ? p.area : ''].filter(Boolean).join(', '), place: p };
  }
  private street(x: number, z: number, r: number): Spot | null {
    const G = this.ctx.graph, n = Math.min(4, Math.ceil(r / 60)); let best = null as Spot | null;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const s = G.nearest(x + i * 60, z + j * 60, 60, e => e.ride && !e.tunnel); if (!s || !stands(this.ctx, s.x, s.z)) continue; s.dist = Math.hypot(s.x - x, s.z - z); if (s.dist < r && (!best || s.dist < best.dist)) best = s; }
    return best;
  }
   
  fly(dt: number) {
    const v = this.lift.v, g = this.goal; if (!this.fingers.size && Math.hypot(this.slide.x, this.slide.z) > 2) { const f = Math.exp(-dt * 4.5); g.x += this.slide.x * dt; g.z += this.slide.z * dt; v.x += this.slide.x * dt; v.z += this.slide.z * dt; this.slide.x *= f; this.slide.z *= f; this.hold(g); }
    const f = 1 - Math.exp(-dt * 6.5); v.x += (g.x - v.x) * f; v.z += (g.z - v.z) * f; v.d *= (g.d / v.d) ** f; v.yaw += (near(g.yaw, v.yaw) - v.yaw) * f; v.tilt += (g.tilt - v.tilt) * f; this.lift.frame(dt);
  }
   
  private been: number[][] = [[]]; private step() {
    const r = this.ctx.ride, l = this.been[this.been.length - 1], n = l.length, d = n ? Math.hypot(l[n - 2] - r.x, l[n - 1] - r.z) : 1e9; if (d < 5) return; if (n && d > 60) { if (n < 4) l.length = 0; else this.been.push([]); } this.been[this.been.length - 1].push(r.x, r.z); if (l.length > 24000) l.splice(0, 8000);
  }
  private trace(g: CanvasRenderingContext2D) {
    const r = this.ctx.ride; g.beginPath(); for (const [k, l] of this.been.entries()) { let down = false; const to = (x: number, z: number) => { const [a, b] = this.P(x, z); if (a !== a) { down = false; return; } down ? g.lineTo(a, b) : g.moveTo(a, b); down = true; }; for (let q = 0; q < l.length; q += 2) to(l[q], l[q + 1]); if (k === this.been.length - 1 && l.length) to(r.x, r.z); }
    g.strokeStyle = PAPER; g.lineWidth = 6.5; g.stroke(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  }
   
  private lines: [number[], number[]] | null = null;
  private end(g: CanvasRenderingContext2D) {
    const have = this.ctx.world.have, [X, Z] = this.lines ??= [0, 1].map(k => { const l = [...have].map(t => +t.split('_')[k]), a = Math.min(...l), b = Math.max(...l) + 1; return [a - 40, a - 16, a - 6, a - 2, ...Array.from({ length: b - a + 1 }, (_, n) => a + n), b + 2, b + 6, b + 16, b + 40].map(v => v * 256); }) as [number[], number[]];
    const P = X.map(x => Z.map(z => this.P(x, z))), built = (a: number, b: number) => a >= 0 && b >= 0 && a < X.length - 1 && b < Z.length - 1 && have.has(`${X[a] / 256}_${Z[b] / 256}`), side: number[][][] = [];
    g.beginPath(); for (let a = 0; a < X.length - 1; a++) for (let b = 0; b < Z.length - 1; b++) { if (built(a, b)) { if (!built(a - 1, b)) side.push([P[a][b], P[a][b + 1]]); if (!built(a + 1, b)) side.push([P[a + 1][b], P[a + 1][b + 1]]); if (!built(a, b - 1)) side.push([P[a][b], P[a + 1][b]]); if (!built(a, b + 1)) side.push([P[a][b + 1], P[a + 1][b + 1]]); continue; } const q = [P[a][b], P[a + 1][b], P[a + 1][b + 1], P[a][b + 1]]; if (q.some(p => p[0] !== p[0])) continue; q.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); }
    g.fillStyle = 'rgba(8,11,14,.5)'; g.fill(); g.beginPath(); for (const [p, q] of side) if (p[0] === p[0] && q[0] === q[0]) { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); } g.setLineDash([12, 9]); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
  }
    info = { cost: 0, u: 0, x: 0, z: 0, d: 0, names: 0 };
   
  frame(dt: number) {
    if (!this.ctx.cameraman) this.step();
    const want = this.open && this.lift.u > .72 ? 1 : 0; this.seen += Math.sign(want - this.seen) * Math.min(Math.abs(want - this.seen), dt / (want ? .55 : .32)); const s = this.seen * this.seen * (3 - 2 * this.seen); this.streets.look(s, this.lift.grain(innerHeight, Math.max(120, this.ctx.camera.position.y)));
    if (s <= 0) { if (!this.clean) { this.clean = true; this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.cv.width, this.cv.height); this.root.classList.remove('up'); } return; } if (this.clean) { this.clean = false; this.root.classList.add('up'); this.names.stale = true; }
    const t0 = performance.now(), { g } = this, c = this.ctx as any, d = this.cv.width / innerWidth, r = this.ctx.ride; this.t += dt; this.lift.aim(); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); g.globalAlpha = s; g.lineCap = g.lineJoin = 'round'; const mid = this.middle(); this.done.veil(g, innerWidth, innerHeight, this.P, 1 / this.lift.grain(), 'rgba(14,18,22,.66)', 'rgba(255,255,255,.2)', mid.x, mid.z); this.done.lit(g, this.P, 1 / this.lift.grain()); this.end(g);
    if (this.lift.v.d > 700) { g.beginPath(); for (const l of this.carto.subway) { let down = false; for (let k = 0; k < l.length; k += 2) { const [x, y] = this.P(l[k], l[k + 1]); if (x !== x) { down = false; continue; } down ? g.lineTo(x, y) : g.moveTo(x, y); down = true; } } g.strokeStyle = 'rgba(16,24,30,.4)'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#ff7a2e'; g.lineWidth = 2.4; g.stroke(); }
    this.trace(g); c.trail?.draw(g, this.P, 4.5); c.guide?.draw(g, this.P, 5.5); g.globalAlpha = 1; this.names.frame(g, dt, s, this.cover); g.globalAlpha = s;
    const p = this.chosen ?? this.hover; if (p && !p.place) { const [x, y] = this.P(p.x, p.z); g.lineWidth = 5; g.strokeStyle = PAPER; g.strokeRect(x - 9, y - 9, 18, 18); g.lineWidth = 2.4; g.strokeStyle = ORANGE; g.strokeRect(x - 9, y - 9, 18, 18); }
    const own = afoot(this.ctx) ? this.ctx.foot!.scooter : null; if (own) { const [x, y] = this.P(own.x, own.z); g.beginPath(); g.arc(x, y, 5, 0, 7); g.fillStyle = INK; g.strokeStyle = PAPER; g.lineWidth = 3; g.stroke(); g.fill(); }
    { const [x, y] = this.lift.to(r.x, r.y, r.z), q = this.t * .55 % 1; g.beginPath(); g.arc(x, y, 10 + q * 26, 0, 7); g.strokeStyle = `rgba(255,122,46,${(.85 * (1 - q)).toFixed(3)})`; g.lineWidth = 2.5; g.stroke(); arrow(g, x, y, facing(this.ctx) - this.lift.v.yaw, 13); } g.globalAlpha = 1; this.pin(); this.info = { cost: performance.now() - t0, u: this.lift.u, x: this.lift.v.x, z: this.lift.v.z, d: this.lift.v.d, names: 0 };
  }
}
