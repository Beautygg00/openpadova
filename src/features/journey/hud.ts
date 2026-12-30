import type { Ctx } from '../../core/types';
import { MPH } from '../../core/ride';
import { STORE, metric, settings } from '../../core/settings';
import type { Done } from './done';
import { Carto, INK, ORANGE, PAPER, district, mark, short, street } from './carto';
import { cap } from './caps';
import { near } from './flight';
import type { Place, Places } from './places';
import { finger } from './touch';
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
 
export const afoot = (c: Ctx) => !!c.foot?.on, facing = (c: Ctx) => c.foot?.on ? c.foot.look.yaw : c.ride.yaw;

 
type Hint = [id: string, keys: string[], does: string, knows: (c: Ctx) => boolean];
const never = () => false, looks = (c: Ctx) => c.input.free || (c as any).eyes.idle < .25 && (c.foot?.mix ?? 0) % 1 === 0;
const RIDING: Hint[] = [
  ['go', ['W'], 'pedala', c => c.input.want().gas > 0 && c.ride.speed > 1], ['steer', ['A', 'D'], 'sterza', c => c.input.want().steer !== 0 && c.ride.speed > 1], ['map', ['M'], 'mappa', never], ['look', ['clic'], 'guardati intorno', looks], ['light', ['T'], 'ora del giorno', never], ['weather', ['Y'], 'meteo', never], ['sound', ['O'], 'audio', never], ['brake', ['S'], 'frena', c => c.input.want().brake > 0],
  ['kick', ['Shift'], 'pedala forte', c => c.input.want().kick], ['bell', ['B'], 'campanello', never], ['camera', ['C'], 'vista da dietro', never], ['off', ['E'], 'scendi', c => afoot(c)], ['photo', ['F'], 'fotografia', never]];
const WALKING: Hint[] = [['walk', ['W', 'A', 'S', 'D'], 'cammina', c => c.foot!.speed > .6], ['run', ['Shift'], 'corri', c => c.foot!.speed > 3], ['jump', ['Space'], 'salta', c => c.foot!.gait === 'jump'], ['own', ['C'], 'dai tuoi occhi', never]];
 
const STAYS = 9, BASIC = new Set(['go', 'steer', 'walk']), KEYS = `${STORE}-keys`;
const known: string[] = (() => { try { return JSON.parse(localStorage.getItem(KEYS) ?? '[]'); } catch { return []; } })();

export class Hud {
  flight?: { x:number; z:number; yaw:number; speed:number; move(x:number,z:number):Promise<boolean> };
  root = el('div', 'j-hud'); dial = el('button', 'j-dial');   side = el('div', 'j-side');
  private name = el('b'); private area = el('span');   private built = el('span', 'j-built', '<i class="hatch"></i>In costruzione'); private cv = el('canvas'); private north = el('i', 'j-north', 'N'); private bike = el('i', 'j-own'); private mph = el('b', '', '0'); private unit = el('span'); private keys = el('div', 'j-keys'); private card = el('div', 'j-found'); private note = el('p', 'j-note'); private offer = el('p', 'j-near');
  private px = 0;   private K = .34;   private at = { x: 1e9, z: 1e9 }; private turn = 0; private lx = 1e9; private lz = 0; private ly = 0;
  private tick = 0; private wrong = 0; private shown = ''; private pend = ''; private pendT = 0; private speed = -1; private noteT = 0; private noteId = ''; private cardT = 0; private onfoot = false;   get near() { return !!this.taken; } private taken = '';
  private hints = [RIDING, WALKING].map(l => l.filter(h => !known.includes(h[0]))); private live = new Map<string, HTMLElement>(); private seen = new Map<string, number>(); private rode = 0;
  constructor(private ctx: Ctx, private carto: Carto, private places: Places, private done: Done) {
    this.dial.setAttribute('aria-label', 'Apri la mappa'); const me = el('canvas', 'j-me'); me.width = me.height = 72; const g = me.getContext('2d')!; g.translate(36, 36); g.scale(2.4, 2.4); g.beginPath(); g.moveTo(0, -10); g.lineTo(7.4, 7.8); g.lineTo(0, 4); g.lineTo(-7.4, 7.8); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = PAPER; g.stroke(); g.fillStyle = INK; g.fill();
    this.dial.append(this.cv, this.bike, this.north, me); const speed = el('div', 'j-speed'); speed.append(this.mph, this.unit); this.side.append(this.name, this.area, this.built); this.note.setAttribute('role', 'status'); this.card.setAttribute('role', 'status');
    this.root.append(this.side, this.dial, speed, this.keys, this.offer, this.note, this.card); this.size(); this.renew();
  }
   
  renew() { this.unit.textContent = metric() ? 'km/h' : 'mph'; this.speed = -1; for (const e of this.live.values()) e.remove(); this.live.clear(); this.taken = ''; }
  size() { this.px = this.dial.clientWidth || 176; this.at.x = 1e9; this.tick = 0; }
   
  repaint() { this.at.x = 1e9; }
  private paint() {
     
    const ride = this.flight ?? this.ctx.ride, K = this.K, dpr = Math.min(2, devicePixelRatio || 1), px = Math.ceil(this.px * 1.42 + 190 * K), c = this.cv, g = c.getContext('2d')!; if (!px) return; if (c.width !== Math.round(px * dpr)) { c.width = c.height = Math.round(px * dpr); c.style.width = c.style.height = `${px}px`; c.style.margin = `${-px / 2}px`; }
    this.at.x = ride.x; this.at.z = ride.z; this.lx = 1e9; const v = { x: ride.x, z: ride.z, k: K, w: px, h: px, dpr }, X = (x: number) => (x - ride.x) * K + px / 2, Y = (z: number) => (z - ride.z) * K + px / 2; this.carto.land(g, v); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const P = (x: number, z: number): [number, number] => [X(x), Y(z)]; this.done.veil(g, px, px, P, K, 'rgba(150,158,165,.42)', 'rgba(40,48,56,.42)', 0, 0); const c2 = this.ctx as any; c2.trail?.draw(g, P, 3); c2.guide?.draw(g, P, 4.5);
    for (const p of this.places.all) { const x = X(p.x), y = Y(p.z); if (x > -8 && y > -8 && x < px + 8 && y < px + 8) { g.save(); g.translate(x, y); g.rotate(this.turn); mark(g, 0, 0, 8, p.kind === 'subway' ? 'station' : this.places.has(p) ? 'full' : 'hollow'); g.restore(); } }
  }
   
  trace(x0: number, z0: number, x1: number, z1: number) { const c = this.cv, K = this.K, dpr = Math.min(2, devicePixelRatio || 1), h = c.width / dpr / 2; if (this.at.x > 1e8 || !h) return; const g = c.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.beginPath(); g.moveTo((x0 - this.at.x) * K + h, (z0 - this.at.z) * K + h); g.lineTo((x1 - this.at.x) * K + h, (z1 - this.at.z) * K + h); g.lineCap = 'round'; g.lineWidth = 3; g.strokeStyle = ORANGE; g.stroke(); }
   
  frame(dt: number) {
    const { input } = this.ctx, ride = this.flight ?? this.ctx.ride, foot = !this.flight && afoot(this.ctx); if (foot !== this.onfoot) { this.onfoot = foot; this.rode = 0; for (const e of this.live.values()) e.remove(); this.live.clear(); this.repaint(); }
    const to = near(this.flight?.yaw ?? facing(this.ctx), this.turn); this.turn = Math.abs(to - this.turn) > .5 ? this.turn + (to - this.turn) * (1 - Math.exp(-dt * 9)) : to; if (Math.hypot(ride.x - this.at.x, ride.z - this.at.z) > 80) this.paint();
    if (ride.x !== this.lx || ride.z !== this.lz || this.turn !== this.ly) { this.lx = ride.x; this.lz = ride.z; this.ly = this.turn; const deg = -this.turn * 180 / Math.PI; this.cv.style.transform = `rotate(${deg.toFixed(2)}deg) translate(${((this.at.x - ride.x) * this.K).toFixed(2)}px,${((this.at.z - ride.z) * this.K).toFixed(2)}px)`; this.edge(this.north, -this.turn, 1e9, 13); const s = foot ? this.ctx.foot!.scooter : null; this.bike.classList.toggle('on', !!s); if (s) this.edge(this.bike, Math.atan2(s.x - ride.x, ride.z - s.z) - this.turn, Math.hypot(s.x - ride.x, s.z - ride.z) * this.K, 8); }
    const m = Math.round(Math.abs(ride.speed) * (metric() ? 3.6 : MPH)); if (m !== this.speed) { this.speed = m; this.mph.textContent = String(m); }
    if ((this.tick -= dt) > 0) return; this.tick = .1; this.where(.1); if (this.flight) return; this.reach(); if (this.noteT > 0 && (this.noteT -= .1) <= 0) this.said(); this.teach(.1);
    const p = settings.stories && this.places.look(.1, ride.x, ride.z); if (p) this.tell(p); if (this.cardT > 0 && (this.cardT -= Math.abs(ride.speed) > .5 || input.want().gas ? .1 : .05) <= 0) this.hush();
  }
   
  private edge(e: HTMLElement, a: number, d: number, rim: number) { const h = this.px / 2 - rim, s = Math.sin(a), c = -Math.cos(a), l = Math.min(d, h / Math.max(Math.abs(s), Math.abs(c))); e.style.transform = `translate(${(s * l).toFixed(1)}px,${(c * l).toFixed(1)}px)`; }
   
  private reach() { const f = this.ctx.foot, n = this.onfoot && f!.mix > .9 ? f!.near : null, t = n ? n.lying ? 'rialzala e riparti' : 'sali in bici' : ''; if (t === this.taken) return; this.taken = t; this.offer.classList.toggle('on', !!t && !finger.on); if (t && !finger.on  ) this.offer.innerHTML = `<kbd>${cap('E')}</kbd>${t}`; }
   
  say(text: string, seconds = 6, id = 'word') { this.note.textContent = text; this.note.classList.add('on'); this.noteT = seconds; this.noteId = id; }
  said(id = '') { if (id && id !== this.noteId) return; this.noteT = 0; this.note.classList.remove('on'); }
  private where(dt: number) {
    const ride = this.flight ?? this.ctx.ride, { graph } = this.ctx, s = graph.nearest(ride.x, ride.z, 26, e => !!e.name && !e.tunnel), area = district(this.ctx, ride.x, ride.z), name = street(s?.edge.name ?? '') || area || 'Padova';
    if (name !== this.shown) { if (name !== this.pend) { this.pend = name; this.pendT = .4; } if ((this.pendT -= dt) > 0 && this.shown) return; this.shown = name; this.name.textContent = name; }
    const c = s ? graph.cross(s) : '', t = [c && Math.min(s!.s, s!.edge.len - s!.s) < 60 ? `angolo ${short(street(c))}` : '', area === name ? '' : area].filter(Boolean).join(', '); if (this.area.textContent !== t) this.area.textContent = t;
    const on = this.done.known && !!s && !this.done.streets.has(s.edge.id) && Math.abs(s.dist) < 14; this.wrong = on === this.built.classList.contains('on') ? 0 : this.wrong + dt; if (this.wrong > .6) { this.wrong = 0; this.built.classList.toggle('on', on); }
  }
   
  tell(p: Place) {
    const name = el('strong'), fact = el('p'), n = el('small'); name.textContent = p.n; fact.textContent = p.fact; n.textContent = `${this.places.count} ${this.places.count === 1 ? "luogo" : "luoghi"} su ${this.places.all.length}`;
    this.card.replaceChildren(name, fact, n); this.card.classList.add('on'); this.cardT = 9; this.repaint(); this.ctx.emit('find', { title: p.n, n: this.places.count, of: this.places.all.length });
  }
  hush() { this.cardT = 0; this.card.classList.remove('on'); }
  private leave(id: string) { const e = this.live.get(id); if (!e) return; this.live.delete(id); e.classList.add('off'); setTimeout(() => e.remove(), 600); }
   
  used(id: string) { let had = false; for (const l of this.hints) { const k = l.findIndex(h => h[0] === id); if (k >= 0) { l.splice(k, 1); had = true; } } if (!had) return; known.push(id); try { localStorage.setItem(KEYS, JSON.stringify(known)); } catch {   } this.leave(id); }
   
  private teach(dt: number) {
    if (!settings.hints || finger.on  ) { if (this.live.size) for (const id of [...this.live.keys()]) this.leave(id); return; } const l = this.hints[Number(this.onfoot)]; this.rode += dt; for (const h of l.slice(0, 2)) if (this.live.has(h[0]) && h[3](this.ctx)) this.used(h[0]); if (this.rode < 1) return;
    if (this.rode > 110) { for (const id of [...this.live.keys()]) this.leave(id); return; }
    const old = l.length > 2 ? l.slice(0, 2).findIndex(h => (this.seen.get(h[0]) ?? 0) > STAYS && !BASIC.has(h[0])) : -1; if (old >= 0) { const [h] = l.splice(old, 1); l.push(h); this.seen.delete(h[0]); this.leave(h[0]); }
    for (const [id, keys, does] of l.slice(0, 2)) { this.seen.set(id, (this.seen.get(id) ?? 0) + dt); if (this.live.has(id)) continue; const e = el('span', 'off', keys.map(k => `<kbd>${cap(k)}</kbd>`).join('') + does); this.live.set(id, e); this.keys.append(e); requestAnimationFrame(() => requestAnimationFrame(() => e.classList.remove('off'))); }
  }
}
