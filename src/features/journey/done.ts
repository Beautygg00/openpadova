import { json } from '../../core/net'; import type { Ctx } from '../../core/types'; import type { At } from './map';
  const CLEAR = 34;
export class Done {
  ready: Promise<void>;   streets = new Set<number>();   km = 0; of = 0; private lines: Float32Array[] = []; private cv = document.createElement('canvas'); private hatch: CanvasPattern | null = null;
  constructor(ctx: Ctx, private none = false) {
    this.ready = none ? Promise.resolve() : json(new URL('journey/done.json', document.baseURI)).then((d: any) => {
      this.km = d.done; this.of = d.of; const G = ctx.graph; for (let k = 0; k < d.at.length; k += 2) { const s = G.nearest(d.at[k], d.at[k + 1], 3, e => !e.tunnel && !!e.name) ?? G.nearest(d.at[k], d.at[k + 1], 3, e => !e.tunnel); if (s && !this.streets.has(s.edge.id)) { this.streets.add(s.edge.id); this.lines.push(s.edge.pts); } }
    }).catch(e => { this.none = true; console.error('journey: not known what is finished', e); });
  }
    get known() { return !this.none && this.lines.length > 0; }
   
  veil(g: CanvasRenderingContext2D, w: number, h: number, P: At, k: number, dark: string, line: string, ox: number, oz: number) {
    if (!this.known) return; const c = this.cv; if (c.width !== Math.ceil(w) || c.height !== Math.ceil(h)) { c.width = Math.ceil(w); c.height = Math.ceil(h); this.hatch = null; } const v = c.getContext('2d')!; v.globalCompositeOperation = 'source-over'; v.clearRect(0, 0, w, h); v.fillStyle = dark; v.fillRect(0, 0, w, h);
    if (!this.hatch || this.hue !== line) { this.hue = line; const t = document.createElement('canvas'), q = t.getContext('2d')!; t.width = t.height = 8; q.strokeStyle = line; q.lineWidth = 1.1; q.beginPath(); for (const o of [-8, 0, 8]) { q.moveTo(o - 1, 9); q.lineTo(o + 9, -1); } q.stroke(); this.hatch = v.createPattern(t, 'repeat'); }
    const [px, py] = P(ox, oz); this.hatch!.setTransform(new DOMMatrix([1, 0, 0, 1, Number.isFinite(px) ? px % 8 : 0, Number.isFinite(py) ? py % 8 : 0])); v.fillStyle = this.hatch!; v.fillRect(0, 0, w, h);
    v.globalCompositeOperation = 'destination-out'; v.lineCap = v.lineJoin = 'round'; v.beginPath(); for (const l of this.lines) { let down = false; for (let q = 0; q < l.length; q += 2) { const [x, y] = P(l[q], l[q + 1]); if (x !== x) { down = false; continue; } down ? v.lineTo(x, y) : v.moveTo(x, y); down = true; } }
      for (const [wide, much] of [[1.3, .3], [1.12, .5], [1, 1]]) { v.lineWidth = Math.max(9, CLEAR * 2 * k * wide); v.strokeStyle = `rgba(0,0,0,${much})`; v.stroke(); } g.drawImage(c, 0, 0, w, h);
  }
   
  lit(g: CanvasRenderingContext2D, P: At, k: number) {
    if (!this.known) return; g.beginPath(); for (const l of this.lines) { let down = false; for (let q = 0; q < l.length; q += 2) { const [x, y] = P(l[q], l[q + 1]); if (x !== x) { down = false; continue; } down ? g.lineTo(x, y) : g.moveTo(x, y); down = true; } }
    g.lineCap = g.lineJoin = 'round'; g.lineWidth = Math.max(9, CLEAR * 1.7 * k); g.strokeStyle = 'rgba(255,250,240,.2)'; g.stroke(); g.lineWidth = Math.max(3, 9 * k); g.strokeStyle = '#fff'; g.stroke();
  }
  private hue = '';
}
