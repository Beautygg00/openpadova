/** Models the monuments away from the page. */
import { Shape } from '../landmarks/kit'; import { luoghi } from './luoghi';
self.onmessage = e => { const { id, n, lod } = e.data; try { const t0 = performance.now(), s = new Shape(lod); luoghi[n].build(s); const out = s.done(); (self as any).postMessage({ id, out, ms: performance.now() - t0 }, [out.position, out.normal, out.color, out.kind, out.win, out.more, out.uv, out.index].map(b => b.buffer)); } catch (x: any) { (self as any).postMessage({ id, error: String(x?.stack ?? x) }); } };
