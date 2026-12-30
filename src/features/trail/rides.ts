import { gpx, filed } from '../../core/line'; import { STORE, metric } from '../../core/settings';
import { Way, clean } from './way';
export interface Ride {   t: number; name: string;   len: number; climb: number;   w: string }
  export const LEAST = 100;
const DRAWER = `${STORE}-ride-`;
export class Rides {
    list: Ride[] = [];   full = false; changed = () => {}; private lines = new WeakMap<Ride, Way>();
  constructor(private called: (w: Way) => string) {
    this.read(); addEventListener('storage', e => { if (e.key?.startsWith(DRAWER)) { this.read(); this.changed(); } });
  }
  private read() {
    const l: Ride[] = []; try { for (const k of Object.keys(localStorage)) if (k.startsWith(DRAWER)) { let r: Partial<Ride> | null = null; try { r = JSON.parse(localStorage.getItem(k)!); } catch {   } if (!r?.t || !r.w) continue; if (r.name) l.push(r as Ride); else {   const w = Way.from(r.w), f = w && w.len >= LEAST ? this.made(r.t, w) : null; if (f) { l.push(f); this.put(f); } else localStorage.removeItem(k); } } } catch { return; }
    this.list = l.sort((a, b) => b.t - a.t);
  }
  private put(r: { t: number; w: string }) { try { localStorage.setItem(DRAWER + r.t, JSON.stringify(r)); return true; } catch { return false; } }
  private made(t: number, raw: Way): Ride { const c = clean(raw), w = new Way(); for (let k = 0; k < c.n; k++) w.put(c.x[k], c.z[k], c.y[k]); const r = { t, name: this.called(w), len: c.len, climb: c.climb, w: String(w) }; this.lines.set(r, w); return r; }
   
  hold(t: number, w: Way) { this.put({ t, w: String(w) }); }
   
  add(t: number, w: Way): Ride { const r = this.made(t, w); this.back(r); return r; }
   
  back(r: Ride) { this.full = !this.put(r); this.list = [r, ...this.list.filter(q => q.t !== r.t)].sort((a, b) => b.t - a.t); }
  drop(t: number) { this.list = this.list.filter(q => q.t !== t); this.full = false; try { localStorage.removeItem(DRAWER + t); } catch {   } }
  line(r: Ride): Way { let w = this.lines.get(r); if (!w) this.lines.set(r, w = Way.from(r.w) ?? new Way()); return w; }
  file(r: Ride) { return new File([gpx(this.line(r), r.name, location.origin + location.pathname, 'Padova in bici')], filed(r.name), { type: 'application/gpx+xml' }); }
}
const one = (v: number) => v < 9.95 ? v.toFixed(1) : String(Math.round(v));
 
export const long = (m: number) => metric() ? `${one(m / 1000)} km` : `${one(m / 1609.344)} mi`, fine = (m: number) => metric() ? `${(m / 1000).toFixed(2)} km` : `${(m / 1609.344).toFixed(2)} mi`, high = (m: number) => metric() ? `${Math.round(m)} m` : `${Math.round(m * 3.28084)} ft`;
export const when = (t: number) => { const d = new Date(t), day = (v: number) => new Date(v).setHours(0, 0, 0, 0), n = Math.round((day(Date.now()) - day(t)) / 864e5); return n < 1 ? `oggi alle ${d.toLocaleTimeString('it-IT', { hour: 'numeric', minute: '2-digit' })}` : n < 2 ? 'ieri' : d.toLocaleDateString('it-IT', { month: 'short', day: 'numeric' }); };
