import type { Cast } from './cast';
interface List { buffer: WebGLBuffer; type: number; bytes: number }
const sent = new WeakMap<Cast, List>();
export function runsGL(renderer: any, drawn: () => number) {
  const b = renderer.backend, gl = b.gl as WebGL2RenderingContext; if (b._runs || !gl) return; b._runs = true; const draw = b._draw, starts = new Int32Array(80), counts = new Int32Array(80);
  const simple = (g: any, c: Cast): List => {
    let s = sent.get(c); if (s) return s; const a = c.index, buffer = gl.createBuffer()!; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW); sent.set(c, s = { buffer, type: a instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, bytes: a.BYTES_PER_ELEMENT }); c.index = new Uint16Array(0);
    const gone = () => { g.removeEventListener('dispose', gone); sent.delete(c); g.userData.cast = undefined; gl.deleteBuffer(buffer); }; g.addEventListener('dispose', gone); return s;
  };
  b._draw = function (o: any, R: any, first: number, count: number, copies: number, program: any) {
    const r: number[] | null = o.runs; if (!r || r[0] < 1 || R.index === 0 || copies > 1 || !o.geometry.userData.parts) return draw.call(this, o, R, first, count, copies, program);
    const c = drawn() < 0 ? null : o.cast as Cast | null, type = R.type; let bytes = type === gl.UNSIGNED_INT ? 4 : type === gl.UNSIGNED_SHORT ? 2 : 1; if (c) { const l = simple(o.geometry, c); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, l.buffer); R.type = l.type; bytes = l.bytes; }
    const n = Math.min(r[0], starts.length); if (n === 1) R.render(r[1] * bytes, r[2]); else { for (let k = 0; k < n; k++) { starts[k] = r[k * 2 + 1] * bytes; counts[k] = r[k * 2 + 2]; } R.renderMultiDraw(starts, counts, n); }
    if (c) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.get(o.geometry.index).bufferGPU); R.type = type; }
  };
}
