import type { Ctx } from './types'; import { lost } from './lost'; import { Shed } from './shed'; import { Slim } from './slim'; import { Press } from './press'; import { settings, STORE } from './settings'; import { spare, TIERS, weak, type Quality } from './tiers';
const NOTE = `${STORE}-auto`, ORDER: Quality[] = ['high', 'mid', 'low'],   COST = { high: 1, mid: .5, low: .24 }, FIXED = { high: .35, mid: .4, low: .45 };
  const SLOW = 19.5, EVEN = 17.7, FULL = 12.5;
export interface First { quality: Quality; share: number;   fixed: boolean; key: string;   small: boolean }
 
export async function first(params: URLSearchParams): Promise<First> {
  const n = navigator as any, asked = params.get('q') as Quality | null, small = (params.has('cityOnly') && matchMedia('(pointer:coarse)').matches) || /Mobi|Android|iPhone|iPad/.test(n.userAgent) || n.maxTouchPoints > 1 && /Mac/.test(n.platform ?? ''), robot = n.webdriver && !params.has('auto'); if (asked && TIERS[asked]) return { quality: asked, share: 0, fixed: true, key: '', small }; if (robot) return { quality: small ? 'low' : 'high', share: 0, fixed: true, key: '', small };
  let i: any = null; if (!params.has('webgl')) try { i = (await Promise.race([n.gpu?.requestAdapter({ powerPreference: 'high-performance' }), new Promise(ok => setTimeout(ok, 4000  ))]) as any)?.info ?? null; } catch {   }
  const who = `${i?.vendor ?? ''} ${i?.architecture ?? ''}`.toLowerCase(), key = `${who} ${n.hardwareConcurrency} ${screen.width * screen.height * Math.min(devicePixelRatio, 1.5) ** 2 | 0}`, cores = n.hardwareConcurrency ?? 4, memory = n.deviceMemory ?? 8;
  try { const k = JSON.parse(localStorage.getItem(NOTE) ?? 'null'); if (k?.key === key && TIERS[k.quality as Quality]) return { quality: small ? 'low' : k.quality, share: k.share, fixed: false, key, small }; } catch {   }
  const quality: Quality = small || !i || i.isFallbackAdapter || memory <= 2 || cores <= 2 || /qualcomm|arm|img|samsung|swiftshader|microsoft|gen-[789]\b|gen-11/.test(who) ? 'low' : memory <= 4 || cores <= 4 ? 'mid' : /apple/.test(who) ? cores > 8 ? 'high' : 'mid' : /nvidia/.test(who) ? /kepler|maxwell/.test(who) ? 'mid' : 'high' : /xe-?2|xe-hpg/.test(who) ? 'high' : 'mid';
  return { quality, share: 0, fixed: false, key, small };
}
interface Rung { q: Quality; share: number; cost: number }
export class Governor {
    ladder: Rung[] = []; at = 0; fixed: boolean;   readonly lean: boolean; readonly slim: Slim | null;   readonly press: Press | null;   readonly shed: Shed | null; private load: number; log: string[] = [];   now = { frame: 0, code: 0, card: 0 };
  private times: number[] = []; private codes: number[] = []; private cards: number[] = []; private last = 0; private rest = 0; private next = -1; private calm = 0; private patience = 6; private raised = -1e9; private changed = 0; private start = { frame: 0, at: 0 }; private stuck = 0; private asking = false; private noted = -1; private goal: number;   private lid = { at: -1, until: 0 }; private busyCode = 0; private mild = 0;   private uneven = 0;
  constructor(private ctx: Ctx, private from: First) {
    this.fixed = from.fixed; this.goal = this.aim; this.lean = from.quality === 'low'; this.slim = (this.lean || ((navigator as any).deviceMemory ?? 8) <= 4) && ctx.params.get('slim') !== '0' ? new Slim(ctx) : null; this.press = !this.slim && ctx.params.get('press') !== '0' ? new Press(ctx) : null; this.shed = ctx.params.get('shed') !== '0' ? new Shed(ctx) : null; this.load = Number(ctx.params.get('burn')) || 1; this.build(); this.at = this.find(from.quality, from.share || this.usual(from.quality)); this.set(); lost(ctx, () => this.lighter()); const again = () => this.pause(1500); document.addEventListener('visibilitychange', again); addEventListener('focus', again); ctx.on('ready', () => this.pause(2500));   ctx.on('resize', () => { const r = this.ladder[this.at]; this.build(); this.at = this.find(r.q, r.share); this.set(); this.pause(800); });
  }
   
  get whole() { return Math.min(devicePixelRatio, 1.5); }
  get rung() { return this.ladder[this.at]; }
  get burn() { return this.load; } set burn(n: number) { this.load = n; this.next = this.at; }
  private build() {
    this.ladder = []; this.lid.at = -1; for (const q of ORDER) { const t = TIERS[q], usual = this.usual(q), top = this.from.small && q === 'low' && !spare.on ? 1 : usual, low = Math.min(usual, Math.max(t.least, t.least / t.sharp * usual)), n = Math.max(1, Math.round(Math.log(top / low) / .08)); for (let k = 0; k <= n; k++) { const share = top * (low / top) ** (k / n); this.ladder.push({ q, share, cost: COST[q] * (FIXED[q] + (1 - FIXED[q]) * (share / t.sharp) ** 2) }); } }
  }
   
  private usual(q: Quality) {
    const t = TIERS[q], pixels = q === 'low' && this.ctx.params.has('cityOnly') && !spare.on
      ? (this.from.small ? .72e6 : 1.25e6) : t.pixels;
    return Math.min(1, Math.max(t.sharp, Math.sqrt(pixels / (innerWidth * innerHeight * this.whole ** 2))));
  }
   
  private get aim() { return this.from.small ? EVEN : SLOW; }
   
  private get roof() { return Math.max(this.from.small ? this.ladder.findIndex(r => r.q === 'low') : 0, performance.now() < this.lid.until ? this.lid.at + 1 : 0); }
  private find(q: Quality, share: number) { let best = 0, d = 9e9; this.ladder.forEach((r, k) => { const e = (r.q === q ? 0 : 99) + Math.abs(r.share - share); if (e < d) { d = e; best = k; } }); return best; }
   
  private set() {
    const { ctx } = this, r = this.rung, own = this.fixed && settings.sharp; ctx.world.radius = TIERS[r.q].radius; if (ctx.quality !== r.q) { ctx.quality = r.q; ctx.emit('quality', r.q); } const ratio = (own ? Math.min(devicePixelRatio, 2) * own : this.whole * r.share) * this.burn, share = own ? ratio / this.whole : r.share; if (Math.abs(ctx.renderer.getPixelRatio() - ratio) > .001) ctx.renderer.setPixelRatio(ratio); (ctx as any).share = share; ctx.emit('share', share);
  }
    again() { if (this.next < 0) this.next = this.at; }
   
  pick(q: Quality | null): boolean { if (q && q !== 'low' && this.lean) return false; this.fixed = !!q; if (q) this.next = this.find(q, this.usual(q));
    else { const u = new URLSearchParams(this.ctx.params); u.delete('q'); void first(u).then(f => { if (this.fixed) return; this.from.key = f.key; const b = this.lean ? 'low' : f.quality; this.next = this.find(b, f.share && b === f.quality ? f.share : this.usual(b)); }); }  
    this.patience = 6; this.pause(1000); return true; }
   
  private lighter() { if (this.rung.q === 'low') weak(); const q = ORDER[Math.min(2, ORDER.indexOf(this.rung.q) + 1)]; try { if (this.from.key) localStorage.setItem(NOTE, JSON.stringify({ key: this.from.key, quality: q, share: q === this.rung.q ? this.rung.share * .8 : this.usual(q) })); } catch {   } }
   
  pause(ms: number) { this.times.length = this.codes.length = this.cards.length = 0; this.last = 0; this.calm = 0; this.rest = Math.max(this.rest, performance.now() + ms); }
   
  frame(t0: number, on: boolean) {
    this.slim?.tidy(); this.press?.tidy(); this.shed?.tidy();
    if (this.next >= 0) { const was = this.rung.q; this.at = this.next; this.next = -1; this.set(); this.pause(this.rung.q !== was ? 1800 : 500); this.changed = t0; }
    if (this.fixed) return; if (!on || document.hidden || t0 < this.rest) { this.last = 0; return; }
    const d = t0 - this.last; if (this.last && d > 350) return this.pause(1200);  
    if (this.last) this.times.push(d); this.last = t0; queueMicrotask(() => this.after(t0)); const sum = this.times.length && this.times.reduce((a, b) => a + b, 0); if (sum > 1100 && this.times.length >= 12) { this.judge(sum / 1000); this.times.length = this.codes.length = this.cards.length = 0; }
  }
  private after(t0: number) {
    const t1 = performance.now(); this.codes.push(t1 - t0); const dev = (this.ctx.renderer as any).backend?.device; if (!dev?.queue?.onSubmittedWorkDone || this.asking) return; this.asking = true; dev.queue.onSubmittedWorkDone().then(() => { this.asking = false; this.cards.push(performance.now() - t1); }, () => { this.asking = false; });
  }
  private judge(seconds: number) {
    const mean = (a: number[], cut: number) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), n = Math.max(1, Math.ceil(s.length * cut)); let t = 0; for (let k = 0; k < n; k++) t += s[k]; return t / n; };       
    const frame = mean(this.times, this.from.small ? .95 : .9), code = mean(this.codes, .9), seen = mean(this.cards, .8), late = this.times.filter(t => t > 24).length / (this.times.length || 1), top = [...this.cards].sort((x, y) => x - y)[Math.floor(this.cards.length * .88)] ?? 0, slow = frame > this.goal, card = slow && seen > frame * .6 ? Math.max(frame, Math.min(seen, frame * 1.5)) : seen, { ladder, at } = this, now = performance.now(), n = ladder.length - 1; this.now = { frame, code, card };
    if (slow) {
      this.calm = 0; if (!this.start.frame) this.start = { frame, at };
      if (now - this.raised < 25000) { this.patience = Math.min(300, this.patience * 2.5); this.raised = -1e9; if (!seen) this.lid = { at, until: now + 3e5 }; if (at < n && ladder[at + 1].q === ladder[at].q && frame < this.goal * 1.4) return this.go(at + 1, `${frame.toFixed(1)} ms a picture: one too many`); }  
      if (seen && seen < 11 && code < 11) { this.stuck++; return; }        
      if (code > 13 && (seen < frame * .6 || code > frame * .72)) { if (++this.busyCode < (code > 30 ? 1 : 3)) return; this.busyCode = 0;   const k = ladder.findIndex((r, i) => i > at && r.q !== ladder[at].q); if (k > 0) this.go(k, `our own code takes ${code.toFixed(0)} ms`); return; } this.busyCode = 0;
      if (at === n) { if (frame > this.start.frame * .9 && this.start.at < n) { this.goal = frame * 1.1; this.go(this.start.at, 'nothing helped: back'); this.start.frame = 0; } return; }
      if (this.from.small && frame < this.goal * 1.3 && ++this.mild < 2) return; this.mild = 0;   const want = ladder[at].cost * Math.max(.2, (seen ? FULL : 15) / Math.max(card, frame)); let k = at + 1; const far = at + (Math.max(card, frame) > 40 ? 10 : 5); while (k < n && k < far && ladder[k].cost > want) k++; if (frame < 40 && ladder[at + 1].q === ladder[at].q) while (ladder[k].q !== ladder[at].q) k--;   this.go(k, `${frame.toFixed(1)} ms a picture`); return;
    }
      if (late > .125 && top > 13 && at < n && ladder[at + 1].q === ladder[at].q) { this.calm = 0; if (++this.uneven >= 2) { this.uneven = 0; this.patience = Math.min(300, this.patience * (now - this.raised < 25000 ? 2.5 : 1.5)); this.raised = -1e9; return this.go(at + 1, `${(late * 100).toFixed(0)} % of the pictures late`); } return; } this.uneven = 0;
    this.start.frame = 0; this.busyCode = this.mild = 0; if (frame < this.aim) this.goal = this.aim; const calm = !this.ctx.world.busy || this.calm > 3; this.calm += calm ? seconds : seconds * .4; if (now - this.changed > 20000 && this.noted !== at && this.from.key) { this.noted = at; try { localStorage.setItem(NOTE, JSON.stringify({ key: this.from.key, quality: ladder[at].q, share: ladder[at].share })); } catch {   } }
    if (at <= this.roof || (this.ctx.cameraman && !this.ctx.params.has('eye'))) return; const up = ladder[at - 1], more = up.cost / ladder[at].cost, step = up.q !== ladder[at].q; if (seen ? card * more < FULL && frame < this.goal - .5 : true) { if (this.calm > this.patience * (step ? 1.6 : 1) * (seen ? 1 : 2.5)) { this.raised = now; this.go(at - 1, seen ? `room for more: the card works ${card.toFixed(1)} ms` : 'every picture in time: a try'); } } else this.calm = Math.min(this.calm, this.patience * .5);
  }
  private go(k: number, why: string) { this.next = k; this.calm = 0; const r = this.ladder[k]; this.log.push(`${(performance.now() / 1000).toFixed(1)} s: ${r.q} ${(r.share * 100).toFixed(0)} % (${why})`); if (this.log.length > 60) this.log.shift(); }
}
