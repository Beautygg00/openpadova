import type { Ctx } from './types'; import { STORE } from './settings'; import { spare } from './tiers';
const NOTE = `${STORE}-figures`, EVERY = 1000;
interface Life { n: number;   lived: number; doing: string;   began: number }
 
function came(ctx: Ctx) { let n = (window as any).__came ?? 0; for (const e of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) n += e.transferSize > 400 ? e.transferSize : 0; return (n + ctx.world.slots.size * 26e3) / 1e6; }
export function figures(ctx: Ctx) {
  try { performance.setResourceTimingBufferSize(4000); } catch {   } const title = (window as any).journeyTitle, alive = title?.alive; if (alive) title.alive = (n: number, all: number) => { (window as any).__came = ((window as any).__came ?? 0) + n; alive.call(title, n, all); };
  let life: Life = { n: 0, lived: 0, doing: '', began: 0 }, was: Life | null = null; try { was = JSON.parse(sessionStorage.getItem(NOTE) ?? 'null'); } catch {   } life = { n: (was?.n ?? 0) + 1, lived: 0, doing: 'start', began: Date.now() };
  const box = document.createElement('button'); box.type = 'button'; box.setAttribute('aria-label', 'Figures, tap to copy'); box.style.cssText = 'position:fixed;z-index:80;top:max(6px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);margin:0;border:0;padding:7px 10px;text-align:left;white-space:pre;font:400 10px/1.45 "DM Mono",ui-monospace,Menlo,monospace;color:#fff;background:rgba(16,19,22,.72);pointer-events:auto;touch-action:manipulation'; document.body.append(box);
  const t0 = performance.now(), gaps: number[] = []; let last = 0, stops = 0, worst = 0, rode = 0, km = 0, ox = NaN, oz = NaN, text = '', next = 0, slow = 0;
  const state = () => (window as any).scoot?.features?.find((f: any) => f.name === 'journey')?.state ?? 'title';
  const tell = (now: number) => {
    const l = [...gaps].sort((a, b) => a - b), mid = l[l.length >> 1] ?? 0, ninth = l[Math.floor(l.length * .9)] ?? 0, r = ctx.renderer as any, m = r.info?.memory ?? {}, i = r.info?.render ?? {}, st = state(), gov = (ctx as any).governor, heap = (performance as any).memory?.usedJSHeapSize;
    life.lived = Math.round((now - t0) / 1000); life.doing = st; try { sessionStorage.setItem(NOTE, JSON.stringify(life)); } catch {   }
    const s = life.lived, t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    text = [`${mid ? Math.round(1000 / mid) : 0} pictures/s  slowest tenth ${ninth ? Math.round(1000 / ninth) : 0}`, `stops over 150 ms: ${stops}  longest ${Math.round(worst)} ms`, `${ctx.quality}${spare.on ? ' spare' : ''}  ${r.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2'}  ${ctx.canvas.width}x${ctx.canvas.height} (${Math.round(((ctx as any).share ?? 1) * 100)} %)`, `${((i.triangles ?? 0) / 1e6).toFixed(2)} M triangles  ${i.drawCalls ?? 0} draws`, `loaded ${came(ctx).toFixed(0)} MB  card about ${((m.total ?? 0) / 1e6 - (gov?.slim?.saved ?? 0) / 1e6).toFixed(0)} MB${heap ? `  page ${(heap / 1e6).toFixed(0)} MB` : ''}`, `${st}  ${t}  ${km.toFixed(1)} km  pages ${life.n}${was ? ` (before: ${was.lived} s, ${was.doing})` : ''}`].join('\n'); if (now > slow) box.textContent = text;
  };
  const look = (now: number) => {
    requestAnimationFrame(look); const d = now - last; if (last && !document.hidden && d < 5000) { gaps.push(d); if (gaps.length > 240) gaps.shift(); if (state() === 'ride') { rode ||= now; if (now - rode > 3000) { if (d > 150) stops++; if (d > worst) worst = d; } const { x, z } = ctx.ride, w = Math.hypot(x - ox, z - oz); if (w < 30) km += w / 1000; ox = x; oz = z; } } last = document.hidden ? 0 : now; if (now > next) { next = now + EVERY; tell(now); }
  };
  requestAnimationFrame(look); box.onclick = e => { e.stopPropagation(); void navigator.clipboard?.writeText(`${text}\n${navigator.userAgent}\n${screen.width}x${screen.height}@${devicePixelRatio}`).then(() => { box.textContent = 'copied'; slow = performance.now() + 1200; }, () => {   }); };
}
