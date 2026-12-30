import type { Ctx } from '../../core/types';
import { FONT, INK, ORANGE, PAPER, type Carto, type Chain } from './carto';
import type { Lift } from './lift';
import type { Place, Places } from './places';
type Kind = 'street' | 'hood' | 'place' | 'station';
interface Name { id: string; kind: Kind; text: string; x: number; z: number; y: number;   dx: number; dz: number; art: Art; a: number; on: boolean; seen: number; place?: Place;   px: number; py: number; turn: number;   stem: number;   side: number }
interface Art {   sx: number; sy: number; w: number; h: number }
const SHEET = 2048;
 
export interface Mark { place: Place; x: number; y: number }
  const BIG = () => innerWidth >= 2000 ? 1.3 : 1;
const DPR = () => Math.min(2, devicePixelRatio || 1), STEMS = [17, 42, 67, 92], SIDES = [0, 1, -1],   BELOW = () => -(24 * BIG() + 10);

export class Names {
  private all = new Map<string, Name>(); private art = new Map<string, Art>(); private heights = new Map<string, number>(); private t = 0; private was = { x: 1e9, z: 0, d: 1, yaw: 0, tilt: 0 };   private rose = 0;   covered: () => { left: number; right: number; top: number; bottom: number }[] = () => []; stale = true; marks: Mark[] = [];   hot: Place | null = null;   finished: (x: number, z: number) => boolean = () => false;
  constructor(private ctx: Ctx, private carto: Carto, private places: Places, private lift: Lift) {}
   
  private sheet = document.createElement('canvas'); private ink = this.sheet.getContext('2d')!; private row = { x: 0, y: 0, h: 0 };
   
  private draw(text: string, kind: Kind | 'done', size: number): Art {
    size *= BIG(); const key = `${kind}${size}${text}`; let a = this.art.get(key); if (a) return a; const k = DPR(), g = this.ink, r = this.row, font = `400 ${size}px ${FONT}`, wide = kind === 'hood' ? '.06em' : '0px'; if (!this.sheet.width || this.sheet.width !== SHEET) this.sheet.width = this.sheet.height = SHEET;
    g.setTransform(1, 0, 0, 1, 0, 0); g.font = font; g.letterSpacing = wide; const pad = kind === 'place' ? 8 : 5, w = Math.ceil(g.measureText(text).width) + pad * 2, h = Math.ceil(size * (kind === 'place' ? 1.72 : kind === 'done' ? 1.25 : 1.6)), W = Math.ceil(w * k) + 2, H = Math.ceil(h * k) + 2;
    if (r.x + W > SHEET) { r.y += r.h; r.x = r.h = 0; } if (r.y + H > SHEET) { this.full = true; r.x = r.y = r.h = 0; g.clearRect(0, 0, SHEET, SHEET); this.art.clear(); this.all.clear(); } a = { sx: r.x, sy: r.y, w, h }; r.x += W; r.h = Math.max(r.h, H);
    g.save(); g.setTransform(k, 0, 0, k, a.sx, a.sy); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (kind === 'place' || kind === 'done') { g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.fillText(text, pad, h / 2 + 1); }
    else { g.shadowColor = 'rgba(10,16,20,.55)'; g.shadowBlur = 5; g.strokeStyle = kind === 'hood' ? 'rgba(16,24,30,.5)' : 'rgba(18,26,32,.78)'; g.lineWidth = kind === 'hood' ? 3 : 3.4; g.strokeText(text, pad, h / 2 + .5); g.shadowBlur = 0; g.fillStyle = kind === 'hood' ? '#dfe4e8' : '#fff'; g.fillText(text, pad, h / 2 + .5); }
    g.restore(); this.art.set(key, a); return a;
  }
    private full = false;
    fresh() { this.art.clear(); this.all.clear(); this.row = { x: 0, y: 0, h: 0 }; this.sheet.width = this.sheet.height = SHEET; this.stale = true; }
   
  async warm(x: number, z: number) {
    const nap = () => new Promise(ok => setTimeout(ok, 30)), far = (c: Chain) => { const h = c.pts.length >> 2 << 1; return Math.hypot(c.pts[h] - x, c.pts[h + 1] - z); }; await this.carto.ready; const near = this.carto.streets.filter(c => c.tier > 1 && far(c) < 900); await nap();
    for (const [k, c] of near.entries()) { this.draw(c.name, 'street', 12); if (k % 12 === 11) await nap(); } await this.places.ready; for (const p of this.places.best()) this.draw(p.n, 'place', 13.5);
  }
  private height(id: string, x: number, z: number) { let h = this.heights.get(id); if (h === undefined) { const G = this.ctx.graph, on = G.nearest(x, z, 4, e => e.bridge); h = on ? G.level(on.edge, on.s) : this.ctx.world.height(x, z); this.heights.set(id, h); } return h; }
  private put(id: string, kind: Kind, text: string, x: number, z: number, art: Art, dx = 1, dz = 0, place?: Place): Name { let n = this.all.get(id); if (!n) this.all.set(id, n = { id, kind, text, x, z, y: this.height(id, x, z), dx, dz, art, a: 0, on: false, seen: 0, place, px: 0, py: 0, turn: 0, stem: STEMS[0], side: 0 }); n.art = art; n.seen = this.t; return n; }
  private at(n: Name) { [n.px, n.py] = this.lift.to(n.x, n.y, n.z); if (n.kind === 'street') { const [ax, ay] = this.lift.to(n.x - n.dx * 12, n.y, n.z - n.dz * 12), [bx, by] = this.lift.to(n.x + n.dx * 12, n.y, n.z + n.dz * 12); let a = Math.atan2(by - ay, bx - ax); if (a > Math.PI / 2 + .02) a -= Math.PI; if (a <= -Math.PI / 2 + .02) a += Math.PI; n.turn = a; } }
   
  private room(left: number, tight = false) {
    const cover = this.covered(), { lift } = this, W = innerWidth,   H = Math.min(innerHeight, ...cover.filter(c => c.bottom >= innerHeight - 1 && c.right - c.left >= innerWidth - 1).map(c => c.top)), k = 1 / lift.grain(), taken: number[][] = [], want: Name[] = [], inside = (x: number, y: number, m = 0) => x > left - m && x < W + m && y > -m && y < H + m;
    const free = (x: number, y: number, w: number, h: number) => { for (const b of taken) if (Math.abs(b[0] - x) < b[2] + w && Math.abs(b[1] - y) < b[3] + h) return false; taken.push([x, y, w, h]); return true; };
    const box = (n: Name): [number, number, number, number] => { const { w, h } = n.art; if (n.kind === 'street') { const c = Math.abs(Math.cos(n.turn)), s = Math.abs(Math.sin(n.turn)); return [n.px, n.py, (w * c + h * s) / 2 + 1, (w * s + h * c) / 2]; } return n.kind === 'place' ? [n.px + n.side * (w / 2 - 6), n.py - n.stem - h / 2, w / 2 + 3, h / 2 + 2] : n.kind === 'station' ? [n.px + 9 + w / 2, n.py, w / 2 + 10, h / 2] : [n.px, n.py, w / 2 + 6, h / 2 + 2]; };
    const add = (n: Name) => { this.at(n); if (inside(n.px, n.py, 40)) want.push(n); }; { const r = this.ctx.ride, [x, y] = lift.to(r.x, r.y, r.z); taken.push([x, y, 30, 26]); } for (const c of cover) taken.push([(c.left + c.right) / 2, (c.top + c.bottom) / 2, (c.right - c.left) / 2, (c.bottom - c.top) / 2]);
    const starts = this.places.best(); this.marks = []; for (const p of this.places.all) {
      const best = starts.includes(p), known = best || p === this.hot || this.places.has(p), station = p.kind === 'subway'; if (!best && p !== this.hot && k < (station ? .16 : known || p.start ? .26 : .34)) continue; const y = this.height(p.id, p.x, p.z), [px, py] = lift.to(p.x, y, p.z); if (!inside(px, py, 10)) continue; this.marks.push({ place: p, x: px, y: py }); if (station ? k > .24 : known) add(this.put(p.id, station ? 'station' : 'place', p.n.replace(/ Subway$/, ''), p.x, p.z, this.draw(p.n.replace(/ Subway$/, ''), station ? 'station' : 'place', station ? 12 : 13.5), 1, 0, p));
    }
    const rank = (n: Name) => (n.place === this.hot && n.place ? 0 : n.place && starts.includes(n.place) ? 1 : n.kind === 'station' ? 3 : 2) - (n.on ? .5 : 0); want.sort((a, b) => rank(a) - rank(b)); for (const m of this.marks) taken.push([m.x, m.y, 7, 7]);
      const whole = (b: number[]) => b[0] - b[2] >= left && b[0] + b[2] <= W && b[1] - b[3] >= 0 && b[1] + b[3] <= H, on = new Set<Name>(), take = (n: Name) => { if (n.kind === 'station' && !whole(box(n))) return; if (n.kind === 'place') { const was = n.stem, wide = n.side, best = starts.includes(n.place!) || n.place === this.hot; if (n.on && whole(box(n)) && free(...box(n))) { on.add(n); return; } for (const s of [...STEMS, BELOW()]) for (const q of SIDES) { n.stem = s; n.side = q; if (whole(box(n)) && free(...box(n))) { on.add(n); return; } if (!best) { n.stem = was; n.side = wide; return; } } n.stem = was; n.side = wide; if (n.place === this.hot) on.add(n); return; } if (n.kind === 'station') { const i = taken.findIndex(t => t[2] === 7 && Math.abs(t[0] - n.px) < 1 && Math.abs(t[1] - n.py) < 1); if (i >= 0) taken.splice(i, 1); } if (free(...box(n))) on.add(n); }; want.forEach(take);
    const some = (l: Name[]) => l.sort((a, b) => Number(b.on) - Number(a.on)).forEach(take), hoods: Name[] = [];
    if (k < 1) for (const h of this.carto.hoods) { const reach = h.r * k; if (reach < 34 || reach > 620) continue; const size = Math.round(Math.min(17, Math.max(11.5, 8 + reach * .035)) * 2) / 2, n = this.put(`h${h.name}`, 'hood', h.name.toUpperCase(), h.x, h.z, this.draw(h.name.toUpperCase(), 'hood', size)); this.at(n); if (inside(n.px, n.py) && n.art.w < reach * 3.2) hoods.push(n); } some(hoods);
    const least = k > .85 ? 1 : k > .36 ? 2 : k > .2 ? 3 : k > .11 ? 4 : 9, size = k > .8 ? 13 : 12, last = new Map<string, number[][]>(); let drawn = 0; if (least < 6) for (const [q, c] of this.carto.streets.entries()) {
      if (drawn > 130 || tight && this.row.y > SHEET * .8) break; if (c.tier < least || c.len * k < 60) continue; const arts: (Art | null)[] = [null, null]; const w = c.name.length * size * BIG() * .6 + 10;   if (c.len * k < w + 10) continue; const parts = c.len * k > w * 7 ? 8 : c.len * k > w * 3.4 ? 4 : c.len * k > w * 1.8 ? 2 : 1, line: Name[] = [];
      for (const f of parts === 1 ? [.5] : parts === 2 ? [.5, .25, .75] : parts === 4 ? [.5, .25, .75, .125, .375, .625, .875] : [.5, .25, .75, .125, .375, .625, .875, .0625, .1875, .3125, .4375, .5625, .6875, .8125, .9375]) { const s = spot(c, f, w / 2 / k + 4); if (!s) continue; const [px, py] = lift.to(s.x, 10, s.z); if (!inside(px, py, 0)) continue; const n = this.put(`s${q}.${f}`, 'street', c.name, s.x, s.z, arts[+this.finished(s.x, s.z)] ??= this.draw(c.name, this.finished(s.x, s.z) ? 'done' : 'street', size), s.dx, s.dz); this.at(n); line.push(n); }
      for (const n of line.sort((a, b) => Number(b.on) - Number(a.on))) { const same = last.get(c.name); if (same?.some(o => Math.hypot(o[0] - n.px, o[1] - n.py) < 330) || !free(...box(n))) continue; on.add(n); same ? same.push([n.px, n.py]) : last.set(c.name, [[n.px, n.py]]); drawn++; }
    }
    for (const n of this.all.values()) n.on = on.has(n);
  }
   
  frame(g: CanvasRenderingContext2D, dt: number, show: number, left: number) {
    const v = this.lift.v, w = this.was; this.t += dt; const far = Math.hypot(v.x - w.x, v.z - w.z) / this.lift.grain() > 50 || Math.abs(Math.log(v.d / w.d)) > .05 || Math.abs(v.yaw - w.yaw) > .06 || Math.abs(v.tilt - w.tilt) > .05 ||   Math.abs(this.lift.u - this.rose) > .015 || this.lift.flat && this.rose < 1;
    if (this.stale || far && this.t > .16 && show > .2) { this.stale = false; this.t = 0; for (const n of this.all.values()) n.seen = 0; Object.assign(this.was, v); this.rose = this.lift.u; this.full = false; this.room(left); if (this.full) {   this.fresh(); this.stale = false; this.room(left, true); } }
    const order: Record<Kind, number> = { street: 0, hood: 1, station: 2, place: 3 }, live: Name[] = []; for (const [id, n] of this.all) { n.a += ((n.on ? 1 : 0) - n.a) * (1 - Math.exp(-dt * 11)); if (n.a < .02 && !n.on) { this.all.delete(id); continue; } live.push(n); } live.sort((a, b) => order[a.kind] - order[b.kind]);
    for (const m of this.marks) [m.x, m.y] = this.lift.to(m.place.x, this.height(m.place.id, m.place.x, m.place.z), m.place.z); const named = new Set(live.filter(n => n.kind === 'place' && n.on).map(n => n.place)); let marked = false;
    for (const n of live) {
      if (order[n.kind] > 1 && !marked) { marked = true; this.spots(g, show, named); } this.at(n); if (!(n.px > -200) || n.px > innerWidth + 200) continue; const { sx, sy, w, h } = n.art, k = DPR(), c = this.sheet, W = w * k, H = h * k; g.globalAlpha = n.a * show;
      if (n.kind === 'street') { g.save(); g.translate(n.px, n.py); g.rotate(n.turn); g.drawImage(c, sx, sy, W, H, -w / 2, -h / 2, w, h); g.restore(); } else if (n.kind === 'hood') g.drawImage(c, sx, sy, W, H, n.px - w / 2, n.py - h / 2, w, h); else if (n.kind === 'station') g.drawImage(c, sx, sy, W, H, n.px + 7, n.py - h / 2, w, h);
      else { const y = n.py - n.stem, x = n.px + n.side * (w / 2 - 6) - w / 2; g.fillStyle = PAPER; if (n.stem > 0) g.fillRect(n.px - 1, y, 2, n.stem - 3); g.shadowColor = 'rgba(10,16,20,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 2; g.fillStyle = PAPER; g.fillRect(x, y - h, w, h); g.shadowColor = 'transparent'; g.drawImage(c, sx, sy, W, H, x, y - h, w, h); g.fillStyle = ORANGE; g.fillRect(x, y - 2.5, w, 2.5); }
    }
    if (!marked) this.spots(g, show, named); g.globalAlpha = 1;
  }
   
  private spots(g: CanvasRenderingContext2D, show: number, named: Set<Place | undefined>) {
    g.globalAlpha = show; for (const { place: p, x, y } of this.marks) { if (!(x === x)) continue; const sub = p.kind === 'subway', full = named.has(p) || this.places.has(p) || p.start, s = sub ? 11 : full ? 9 : 8; g.fillStyle = PAPER; g.fillRect(x - s / 2 - 1.5, y - s / 2 - 1.5, s + 3, s + 3); g.fillStyle = full && !sub ? ORANGE : INK; g.fillRect(x - s / 2, y - s / 2, s, s); if (sub) { g.fillStyle = ORANGE; g.fillRect(x - s / 2 + 3, y - s / 2 + 3, s - 6, s - 6); } else if (!full) { g.fillStyle = PAPER; g.fillRect(x - s / 2 + 2, y - s / 2 + 2, s - 4, s - 4); } }
  }
   
  hit(x: number, y: number, reach = 12): Place | null {
    for (const n of this.all.values()) if (n.place && n.on && n.a > .4) { const { w, h } = n.art; if (n.kind === 'place' ? Math.abs(x - n.px - n.side * (w / 2 - 6)) < w / 2 + 2 && y > n.py - n.stem - h - 2 && y < Math.max(n.py, n.py - n.stem) : x > n.px - 6 && x < n.px + w + 7 && Math.abs(y - n.py) < h / 2) return n.place; }
    let best: Place | null = null, d = reach; for (const m of this.marks) { const q = Math.hypot(m.x - x, m.y - y); if (q < d) { d = q; best = m.place; } } return best;
  }
}
 
function spot(c: Chain, f: number, half: number) {
  const m = c.len * f, p = c.pts; if (m - half < 0 || m + half > c.len) return null; let s = 0; while (s < c.at.length - 2 && c.at[s + 1] < m) s++; let a = s, b = s + 1; while (a > 0 && m - c.at[a] < half) a--; while (b < c.at.length - 1 && c.at[b] - m < half) b++;
  const dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1], l = Math.hypot(dx, dz); if (l < (c.at[b] - c.at[a]) * .985) return null; const q = (m - c.at[s]) / (c.at[s + 1] - c.at[s] || 1); return { x: p[s * 2] + (p[s * 2 + 2] - p[s * 2]) * q, z: p[s * 2 + 1] + (p[s * 2 + 3] - p[s * 2 + 1]) * q, dx: dx / l, dz: dz / l };
}
