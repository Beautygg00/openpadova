import type { Governor } from '../../core/governor';
import { put, settings, type Name, type Settings } from '../../core/settings';
import { suit, type Quality } from '../../core/tiers';
import type { Ctx } from '../../core/types';
import { WORK, cap, fit, give, key } from './caps';
import { afoot, el } from './hud';
import type { BigMap, Pick } from './map';
import type { Place, Places } from './places';
import type { Search } from './search';
import { finger } from './touch';
export type Tab = 'map' | 'city' | 'keys';
export interface Deeds { ride(): void; go(p: Pick): void; tab(t: Tab): void; photo(): void; road(): void; again(): void; quality(q: string): void; day: { get(): boolean; set(on: boolean): void } }
const TABS: [Tab, string][] = [['map', 'Mappa'], ['city', 'Impostazioni'], ['keys', 'Tasti']];
const SKIES: [string, string][] = [['auto', 'Da solo'], ['clear', 'Sereno'], ['broken', 'Nuvole sparse'], ['overcast', 'Coperto'], ['drizzle', 'Pioggerella'], ['rain', 'Pioggia'], ['mist', 'Foschia']];
const clock = (h: number) => { const t = Math.round(h * 4) / 4 % 24, q = Math.floor(t); return `${q}:${String(Math.round((t - q) * 60)).padStart(2, '0')}`; };
const button = (text: string, f: () => void, cls = '') => { const b = el('button', cls); b.textContent = text; b.onclick = f; return b; };

export class Panel {
  root = el('div', 'j-panel'); open = false; tab: Tab = 'city';   rate = el('b', 'j-fps');
  private sheet = el('div', 'j-sheet'); private tabs = el('div', 'j-tabs'); private body = el('div', 'j-body'); private on: HTMLButtonElement; private paint: (() => void)[] = []; private back: Element | null = null; private tick = 0;
    private input = el('input'); private list = el('div', 'j-list'); private hits: Pick[] = []; private rows: HTMLElement[] = []; private row = 0;
    private wants = '';
  constructor(private ctx: Ctx, private map: BigMap, private places: Places, private search: Search, private deeds: Deeds) {
    this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-label', 'Mappa e impostazioni'); this.tabs.setAttribute('role', 'tablist');
    for (const [t, name] of TABS) { const b = button(name, () => this.deeds.tab(t)); b.setAttribute('role', 'tab'); this.tabs.append(b); }
    const head = el('div', 'j-head'), foot = el('div', 'j-foot'); this.on = button('Riparti', () => deeds.ride(), 'j-go'); foot.append(this.on, el('kbd', '', 'Esc')); this.sheet.tabIndex = -1; this.sheet.append(head, this.tabs, this.body, foot); this.root.append(this.sheet);
    head.textContent = 'Padova'; this.sheet.append(this.small = el('p', 'j-small', '<a href="credits.html" target="_blank">Crediti</a>'));
    Object.assign(this.input, { type: 'text', autocomplete: 'off', spellcheck: false, placeholder: 'Via, incrocio o luogo' }); this.input.setAttribute('aria-label', 'Cerca una via, un incrocio o un luogo'); this.input.oninput = () => this.type();
    for (const n of ['fps', 'behind'] as const) this.act(n); ctx.on('ready', () => ctx.emit('volume', (ctx as any).mute ? 0 : settings.volume)); ctx.on('weather-now', () => { if (this.open && this.tab === 'city') this.fresh(); });
  }
  show(tab: Tab) {
    if (!this.open) this.back = document.activeElement; this.open = true; this.tab = tab; this.wants = ''; this.root.classList.add('on'); this.root.classList.toggle('mapped', tab === 'map'); [...this.tabs.children].forEach((b, k) => b.setAttribute('aria-selected', String(TABS[k][0] === tab)));
    this.on.textContent = afoot(this.ctx) ? 'Continua a piedi' : 'Riparti'; this.body.scrollTop = 0; this.paint = []; this.ctx.emit('aloud', tab === 'city');
    if (tab === 'map') { this.input.value = ''; this.body.replaceChildren(this.input, this.list); this.type(); this.map.focus(); } else { this.body.replaceChildren(...(tab === 'city' ? this.city() : this.keys())); this.sheet.focus({ preventScroll: true }); }
    if (finger.on) this.body.append(this.small); else this.sheet.append(this.small); this.size(); this.fresh();
  }
  private small!: HTMLElement;
   
  size() { const low = finger.upright; this.map.cover = low ? 0 : this.sheet.offsetWidth; this.map.low = low ? this.sheet.offsetHeight : 0; }
  hide() { this.open = false; this.root.classList.remove('on'); this.ctx.emit('aloud', false); (this.back as HTMLElement | null)?.focus?.({ preventScroll: true }); }
   
  host(list: HTMLElement) { this.deeds.tab('map'); this.body.replaceChildren(list); this.body.scrollTop = 0; this.sheet.focus({ preventScroll: true }); }
  private fresh() { for (const f of this.paint) f(); }

   
   
  private type() {
    const q = this.input.value.trim(); this.hits = q ? this.search.find(q) : []; this.rows = []; this.row = 0; this.list.scrollTop = 0; this.map.peek(null);
    const line = (p: Pick, note: string) => { const b = el('button', 'j-place'), n = el('b'), s = el('span'); n.textContent = p.title; s.textContent = note; b.append(n, s); b.onclick = () => this.deeds.go(p); return b; };
    if (q) { this.rows = this.hits.map((p, k) => { const b = line(p, p.line); b.onpointerenter = () => { if (!finger.on) this.point(k, false); }; return b; }); this.list.replaceChildren(...this.rows); if (this.hits.length) this.point(0); else this.list.append(el('p', '', 'Nessun risultato')); return; }
    const entry = (p: Place) => { const pick = this.map.pick(p), b = line(pick, ''); if (!finger.on) { b.onpointerenter = b.onfocus = () => this.map.peek(pick); b.onpointerleave = b.onblur = () => this.map.peek(null); } return b; }, n = this.places.count, all = this.places.all.length;
    const fly = button('Sorvola la città', this.deeds.again, 'j-reset'), told = el('div', 'j-told', `<p>Luoghi trovati: ${n} su ${all}</p>${finger.on ? '<dl><dt>Trascina</dt><dd>sposta</dd><dt>Due dita</dt><dd>avvicina, allontana</dd><dt>Tocca</dt><dd>una via per andarci</dd></dl>' : `<dl><dt>Trascina</dt><dd>sposta</dd><dt>Rotellina</dt><dd>avvicina, allontana</dd><dt>Tasto destro</dt><dd>ruota, inclina</dd><dt>Clic</dt><dd>su una via per andarci</dd></dl>`}`);
    this.list.replaceChildren(el('h3', '', 'Vai a'), ...this.places.best().map(entry), fly, told); }
   
  private point(k: number, move = true) { const n = this.hits.length; if (!n) return; this.row = (k + n) % n; this.rows.forEach((r, q) => r.classList.toggle('at', q === this.row)); this.map.peek(this.hits[this.row], move); }

   
  private title(text: string) { return el('h3', '', text); }
   
  private pick<T>(label: string, of: [T, string][], get: () => T, set: (v: T) => void, note?: () => string) {
    const row = el('div', 'j-pick'), name = el('span', '', label), box = el('div'), said = el('em'), all = of.map(([v, t]) => { const b = button(t, () => { set(v); this.fresh(); }); b.setAttribute('aria-pressed', 'false'); box.append(b); return b; }); box.setAttribute('role', 'group'); box.setAttribute('aria-label', label); row.append(name, box);
    if (note) row.append(said); this.paint.push(() => { const now = get(); all.forEach((b, k) => b.setAttribute('aria-pressed', String(of[k][0] === now))); if (note) said.textContent = note(); }); return row;
  }
  private slide(label: string, [min, max, step]: [number, number, number], get: () => number, set: (v: number) => void, say: (v: number) => string) {
    const row = el('label', 'j-slide'), name = el('span', '', label), out = el('output'), i = el('input'); Object.assign(i, { type: 'range', min: String(min), max: String(max), step: String(step) }); row.append(name, out, i);
    const show = (v: number) => { out.textContent = say(v); i.style.setProperty('--at', `${(v - min) / (max - min) * 100}%`); }; i.oninput = () => { const v = Number(i.value); set(v); show(v); }; this.paint.push(() => { const v = get(); i.value = String(v); show(v); }); return row;
  }
   
  private keep<K extends Name>(name: K, label: string, of: [Settings[K], string][], note?: () => string) { return this.pick(label, of, () => settings[name], v => { put(name, v); this.act(name); }, note); }
  private city(): HTMLElement[] {
    const { ctx, deeds } = this, c = ctx as any, gov = c.governor as Governor, percent = (v: number) => v < .005 ? 'spento' : `${Math.round(v * 100)}%`, onoff: [boolean, string][] = [[true, 'Sì'], [false, 'No']];
    const loud = (name: 'volume' | 'city' | 'rider', label: string) => this.slide(label, [0, 1, .05], () => settings[name], v => { put(name, v); this.act(name); }, percent);
    const quality = this.pick<string>('Qualità', [['', 'Auto'], ['low', 'Bassa'], ['mid', 'Media'], ['high', 'Alta']], () => settings.quality, q => { if (q !== settings.quality) deeds.quality(q); }, () => settings.quality ? '' : `Si regola da sola. Ora: ${{ low: 'bassa', mid: 'media', high: 'alta' }[ctx.quality]}.`);
    return [
      this.title('Luce e meteo'), this.slide('Ora', [0, 24, .25], () => c.hour ?? 17, v => { ctx.emit('daytime', { hour: v % 24, now: true }); }, clock),
      this.pick('Il tempo', [[true, 'Scorre'], [false, 'Fermo']], deeds.day.get, deeds.day.set), this.pick<string>('Meteo', SKIES, () => c.weather?.auto ? 'auto' : c.weather?.kind ?? 'auto', k => ctx.emit('weather', k === 'auto' ? k : { kind: k, now: true })),
      this.title('Audio'), loud('volume', 'Volume generale'), loud('city', 'La città'), loud('rider', 'Tu e la bici'),
      this.title('Strade'), this.keep('traffic', 'Traffico', [[.5, 'Poco'], [1, 'Normale'], [1.5, 'Tanto']]), this.keep('people', 'Persone', [[.4, 'Poche'], [1, 'Normale'], [1.6, 'Tante']]),
      this.title('Grafica'), quality, this.keep('shadows', 'Ombre', [['', 'Auto'], ['low', 'Basse'], ['mid', 'Medie'], ['high', 'Alte']] as [Quality | '', string][], () => gov?.lean ? 'Solo ombre piccole' : ''), this.slide('Campo visivo', [50, 96, 2], () => settings.fov, v => { put('fov', v); this.act('fov'); }, v => `${v}\u00b0`), this.keep('fps', 'Fotogrammi al secondo', [[true, 'Mostra'], [false, 'Nascondi']]),
      this.title('In sella'), this.keep('behind', 'Vista', [[false, 'Dai tuoi occhi'], [true, 'Da dietro']]), this.keep('sway', 'Oscillazione della vista', onoff), this.keep('units', 'Unità', [['km', 'Chilometri'], ['mi', 'Miglia']]), this.keep('stories', 'Schede dei luoghi', onoff), ...(finger.on ? this.looks() : [this.keep('hints', 'Suggerimenti sui tasti', onoff)]), this.keep('hud', 'Via, mappa e velocità', [[true, 'Mostra'], [false, 'Nascondi']]),
      this.deedsRow([['Scatta una foto', deeds.photo], ['Torna sulla strada', deeds.road], ...(ctx.trail ? [[ctx.trail.on ? 'Ferma la registrazione' : 'Registra il giro', () => { deeds.ride(); ctx.trail!.toggle(); }] as [string, () => void]] : []), ...(ctx.trail?.many ? [['I tuoi giri', () => ctx.trail!.show()] as [string, () => void]] : []), ['Sorvola di nuovo la città', deeds.again]])
    ];
  }
  private deedsRow(l: [string, () => void][]) { const d = el('div', 'j-deeds'); for (const [t, f] of l) d.append(button(t, f)); return d; }
   
  private act(n: Name) {
    const { ctx } = this, c = ctx as any; if (n === 'shadows' || n === 'people' || n === 'traffic') { suit(); ctx.emit('quality', ctx.quality); } else if (n === 'fps') this.rate.classList.toggle('on', settings.fps); else if (n === 'volume') ctx.emit('volume', settings.volume); else if (n === 'behind') c.eyes.third = settings.behind;
    ctx.emit('set', n); if (this.open && (n === 'volume' || n === 'rider')) this.ring();
  }
   
  private rang = 0;
  private ring() { clearTimeout(this.rang); this.rang = window.setTimeout(() => { const r = this.ctx.ride; if (this.open) this.ctx.emit('bell', { x: r.x, z: r.z, yaw: r.yaw }); }, 160); }

   
  private keys(): HTMLElement[] {
    const rows = WORK.map(([work, does]) => { const b = el('button', 'j-key'), n = el('span', '', does), k = el('kbd'); b.append(n, k); b.onclick = () => { this.wants = this.wants === work ? '' : work; this.fresh(); }; this.paint.push(() => { const w = this.wants === work; k.textContent = w ? 'premi un tasto' : cap(work.replace(/^Key/, '')); k.classList.toggle('wants', w); k.classList.toggle('none', !w && !key(work)); }); return b; });
    const reset = button('Ripristina tutti i tasti', () => { put('keys', {}); this.act('keys'); this.fresh(); }, 'j-reset'); this.paint.push(() => { reset.hidden = !Object.keys(settings.keys).length; });
    return [this.title('Clicca un tasto per cambiarlo'), ...rows, reset, this.title('Mouse'), ...this.looks()];
  }
  private looks() {
    return [this.slide('Velocità dello sguardo', [.3, 3, .1], () => settings.look, v => { put('look', v); this.act('look'); }, v => `${Math.round(v * 100)}%`), this.keep('flip', 'Sguardo su e giù', [[false, 'Normale'], [true, 'Invertito']])];
  }

   
  press(e: KeyboardEvent): boolean {
    if (this.wants) { if (fit(e.code)) { give(this.wants, e.code); this.wants = ''; this.act('keys'); this.fresh(); } return true; }
    if (this.tab !== 'map' || e.metaKey || e.ctrlKey || e.altKey) return false; const typing = document.activeElement === this.input;
    if (!typing) { const a = document.activeElement; if (this.ctx.input.code(e) === 'KeyM') return false; if (a?.closest('.j-map')) { if (/^[a-z0-9]$/i.test(e.key)) { this.input.focus(); return true; } this.map.steer(e); return true; } return false; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { this.point(this.row + (e.key === 'ArrowDown' ? 1 : -1)); e.preventDefault(); } else if (e.key === 'Enter') { const p = this.hits[this.row]; if (p) this.deeds.go(p); } return true;
  }
    get waiting() { return !!this.wants; }
   
  escape() { if (this.wants) { this.wants = ''; this.fresh(); return true; } if (this.tab === 'map' && this.input.value) { this.input.value = ''; this.type(); this.map.focus(); return true; } return false; }
   
  frame(dt: number) { if (!settings.fps || (this.tick -= dt) > 0) return; this.tick = .5; const t: number[] = (window as any).scoot?.times ?? [], n = Math.min(t.length, 90); this.rate.textContent = `${n > 5 ? Math.round((n - 1) * 1000 / (t[t.length - 1] - t[t.length - n])) : 0} fps`; }

}
