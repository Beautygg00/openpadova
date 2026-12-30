import type { Ctx } from '../../core/types';
import { settings } from '../../core/settings';
import { el } from './hud';
 
export const finger = { on: matchMedia('(pointer: coarse)').matches, get phone() { return this.on && Math.min(innerWidth, innerHeight) < 600; }, get upright() { return this.on && innerHeight > innerWidth; } };
 
const WALK = .55, RUN = .88, REACH = 46, ROUND = 58;
 
const SLIT = 60, FISH = 98, TALLEST = 92, rad = Math.PI / 360;
export function lens(ctx: Ctx) {
  const c = ctx.camera, a = innerWidth / innerHeight, half = Math.tan(settings.fov * rad), up = (wide: number) => Math.tan(wide * rad) / a; let t = half;
  if (finger.phone) t = a < 1 ? Math.max(half, Math.min(Math.tan(TALLEST * rad), up(SLIT) * half / Math.tan(68 * rad))) : Math.min(half, up(FISH) * Math.max(1, half / Math.tan(68 * rad))); const fov = Math.atan(t) / rad; if (Math.abs(c.fov - fov) > .01) { c.fov = fov; c.updateProjectionMatrix(); }
}
 
export const tick = (ms = 8) => { try { navigator.vibrate?.(ms); } catch {   } };
type Pad = 'gas' | 'brake' | 'kick';

export class Touch {
  root = el('div', 'j-touch');   bar = el('div', 'j-bar');
    step = () => {}; view = () => {}; pause = () => {}; change = () => {}; looking = () => true; release = () => {};
  private pads: { e: HTMLElement; k: Pad }[] = []; private off = el('button', 'j-off', 'Scendi'); private back = false; private foot = false; private near = false;
  constructor(private ctx: Ctx) {
    this.riding(); this.walking(); this.buttons(); this.look(); this.still();
     
    addEventListener('pointerdown', e => this.turn(e.pointerType !== 'mouse'), true); addEventListener('keydown', e => { if (/^(Key[WASD]|Arrow)/.test(ctx.input.code(e)) && !(e.target as HTMLElement)?.matches?.('input')) this.turn(false); });
  }
  private turn(on: boolean) { if (on === finger.on) return; finger.on = on; this.release(); this.change(); }
   
  private follow(zone: HTMLElement, down: (e: PointerEvent) => void, move: (e: PointerEvent) => void, up: () => void) {
    let id = -1; const end = () => { if (id < 0) return; id = -1; zone.classList.remove('held'); up(); }; zone.addEventListener('pointerdown', e => { if (id >= 0) return; id = e.pointerId; try { zone.setPointerCapture(id); } catch {   } zone.classList.add('held'); down(e); move(e); }); zone.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) zone.addEventListener(n, e => { if (e.pointerId === id) end(); }); const old = this.release; this.release = () => { old(); end(); };
  }
  private riding() {
    const t = this.ctx.input.touch, left = el('div', 'j-left'), grip = el('div', 'j-grip', '<i></i>'), bar = grip.firstElementChild as HTMLElement, right = el('div', 'j-right'); left.append(grip, el('span', '', 'sterza')); let x0 = 0, from = 0;
    this.follow(left, e => { const b = left.getBoundingClientRect(); x0 = Math.max(b.left + 46, e.clientX);   from = b.left; grip.style.top = `${Math.max(26, Math.min(b.height - 26, e.clientY - b.top))}px`; },
      e => { const far = e.clientX - x0; if (Math.abs(far) > ROUND) x0 += far - Math.sign(far) * ROUND;   grip.style.left = `${Math.max(82, x0 - from)}px`;   const d = Math.max(-1, Math.min(1, (e.clientX - x0) / ROUND)); t.steer = Math.sign(d) * Math.abs(d) ** 1.35; bar.style.transform = `translateX(${(d * ROUND).toFixed(1)}px)`; }, () => { t.steer = 0; grip.style.left = grip.style.top = bar.style.transform = ''; });
     
    for (const [k, n] of [['kick', 'Scatto'], ['brake', 'Frena'], ['gas', 'Vai']] as const) { const e = el('div', `j-pad ${k}`, `<span>${n}</span>`); this.pads.push({ e, k }); right.append(e); }
    const held = new Map<number, Pad>(), tell = () => { const v = new Set(held.values()); t.gas = v.has('gas') || v.has('kick') ? 1 : 0; t.brake = v.has('brake') ? 1 : 0; t.kick = v.has('kick'); for (const p of this.pads) p.e.classList.toggle('held', v.has(p.k)); };
    const which = (e: PointerEvent) => { let k: Pad | '' = '', d = 30; for (const p of this.pads) { const r = p.e.getBoundingClientRect(), q = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (q < d) { d = q; k = p.k; } } return k; };
    right.addEventListener('pointerdown', e => { const k = which(e); if (!k) return; try { right.setPointerCapture(e.pointerId); } catch {   } held.set(e.pointerId, k); tick(); tell(); }); right.addEventListener('pointermove', e => { const was = held.get(e.pointerId), k = was && which(e); if (k && k !== was) { held.set(e.pointerId, k); tick(5); tell(); } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) right.addEventListener(n, e => { if (held.delete(e.pointerId)) tell(); }); const old = this.release; this.release = () => { old(); held.clear(); tell(); }; this.root.append(left, right);
  }
   
  private walking() {
    const s = this.ctx.input.stick, zone = el('div', 'j-zone'), stick = el('div', 'j-stick', '<i></i>'), knob = stick.firstElementChild as HTMLElement, jump = el('div', 'j-pad jump', '<span>Salta</span>'); zone.append(stick); let x0 = 0, y0 = 0;
    this.follow(zone, e => { const b = zone.getBoundingClientRect(), r = REACH + 12, x = Math.max(r, Math.min(b.width - r, e.clientX - b.left)), y = Math.max(r, Math.min(b.height - r, e.clientY - b.top)); x0 = b.left + x; y0 = b.top + y; stick.style.left = `${x}px`; stick.style.top = `${y}px`; },
      e => { const x = (e.clientX - x0) / REACH, y = (e.clientY - y0) / REACH, d = Math.hypot(x, y), k = d > 1 ? 1 / d : 1, v = d < .14 ? 0 : Math.min(1, (d - .14) / (WALK - .14)) / (d || 1), run = d > (s.run ? RUN - .12 : RUN); knob.style.transform = `translate(${(x * k * REACH).toFixed(1)}px,${(y * k * REACH).toFixed(1)}px)`; s.x = x * v; s.z = -y * v; if (run !== s.run) { s.run = run; stick.classList.toggle('run', run); if (run) tick(); } },
      () => { s.x = s.z = 0; s.run = false; stick.classList.remove('run'); stick.style.left = stick.style.top = knob.style.transform = ''; });
    this.follow(jump, () => { s.jump = true; tick(); }, () => {}, () => { s.jump = false; }); this.root.append(zone, jump);
  }
  private buttons() {
    const eye = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 6 12 6s9.5 6 9.5 6S18 18 12 18 2.5 12 2.5 12Z"/><path d="M12 10v4M10 12h4"/></svg>', two = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.5v13M15 5.5v13"/></svg>', more: [HTMLElement, () => void, string][] = [[this.off, () => this.step(), 'Scendi dalla bici'], [el('button', '', eye), () => this.view(), 'Cambia vista'], [el('button', '', two), () => this.pause(), 'Pausa, mappa e impostazioni']];
     
    for (const [b, f, name] of more) { b.setAttribute('aria-label', name); b.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; e.preventDefault(); tick(); f(); }); b.addEventListener('click', e => { if (!e.detail || (e as PointerEvent).pointerType === 'mouse') f(); }); this.bar.append(b); } this.root.append(this.bar);
  }
   
  private look() {
    let id = -1, x = 0, y = 0; this.ctx.canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || id >= 0 || !this.looking()) return; id = e.pointerId; x = e.clientX; y = e.clientY; }); addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (this.looking()) this.ctx.input.glance((e.clientX - x) * 1.5, (e.clientY - y) * 1.3); x = e.clientX; y = e.clientY; });
    for (const n of ['pointerup', 'pointercancel'] as const) addEventListener(n, e => { if (e.pointerId === id) id = -1; }); const old = this.release; this.release = () => { old(); id = -1; };
  }
   
  private still() {
    const no = (e: Event) => { if (e.cancelable) e.preventDefault(); }, own = (e: Event) => (e.target as HTMLElement)?.closest?.('.j-body, input, #no, a'); document.addEventListener('touchmove', e => { if (!own(e) || e.touches.length > 1) no(e); }, { passive: false }); for (const n of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(n, no, { passive: false });
    this.root.addEventListener('touchstart', e => { if (!(e.target as HTMLElement).closest('button')) no(e); }, { passive: false }); this.ctx.canvas.addEventListener('touchstart', no, { passive: false }); document.addEventListener('contextmenu', e => { if (finger.on && !own(e)) no(e); }); addEventListener('scroll', () => { if (finger.on && (scrollX || scrollY)) scrollTo(0, 0); });
    const v = visualViewport, up = () => document.documentElement.style.setProperty('--keys', `${Math.max(0, Math.round(innerHeight - v!.height - v!.offsetTop))}px`); if (v) { v.addEventListener('resize', up); v.addEventListener('scroll', up); }
  }
   
  tell(speed: number, foot: boolean, near: boolean) {
    const b = speed < .3; if (b !== this.back) { this.back = b; this.pads.find(p => p.k === 'brake')!.e.firstElementChild!.textContent = b ? 'Indietro' : 'Frena'; }
    if (foot === this.foot && near === this.near) return; this.foot = foot; this.near = near; this.off.textContent = foot ? 'Sali' : 'Scendi'; this.off.setAttribute('aria-label', foot ? 'Sali sulla bici accanto a te' : 'Scendi dalla bici'); this.off.classList.toggle('dim', foot && !near); this.off.classList.toggle('lit', foot && near);
  }
}
