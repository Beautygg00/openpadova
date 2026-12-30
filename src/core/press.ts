import type { Ctx } from './types';
  const QUIET = 1500, GONE = 1500;
  const WORTH = 3e5;
  const LEAST = 37, POOR = .035;
  const MUCH = 4e5, FEW = 48e3,   MOST = 1 << 17;
const TO: Record<string, string> = { 'rgba8unorm': 'bc7-rgba-unorm', 'rgba8unorm-srgb': 'bc7-rgba-unorm-srgb', 'rg8unorm': 'bc5-rg-unorm' };
interface Work { t: any; d: any; version: number; old: GPUTexture; now: GPUTexture; layer: number; level: number; row: number; dots: number; sum: GPUBuffer; two: boolean; bytes: number }
export class Press {
    saved = 0; list: { name: string; size: string; db: number; poor: number; kept: boolean }[] = []; private wait = new Map<any, number>(); private gone: { t: GPUTexture; at: number }[] = []; private off = new WeakMap<object, any>(); private done = new WeakSet<object>(); private work: Work | null = null; private asking = false; private stop = false; private r: any; private b: any; private dev!: GPUDevice; private pipe: Record<string, GPUComputePipeline> = {}; private through!: GPUBuffer; private jobs!: GPUBuffer;   readonly able: boolean = false;
  constructor(private ctx: Ctx) {
    const r = this.r = ctx.renderer as any, b = this.b = r.backend; if (!b?.isWebGPUBackend || !b.device?.features.has('texture-compression-bc') || !b.generateMipmaps || !r._textures) return; this.able = true; this.dev = b.device; const mips = b.generateMipmaps, update = b.updateTexture;
    b.generateMipmaps = (t: any, ...q: any[]) => { mips.call(b, t, ...q); if (!t.isRenderTargetTexture && !t.isStorageTexture && !t.isFramebufferTexture && !t.isCubeTexture && !t.userData?.exact && !this.done.has(t)) this.wait.set(t, performance.now()); };
    b.updateTexture = (t: any, ...q: any[]) => { if (this.off.has(t) && !t.shed) this.back(t); return update.call(b, t, ...q); };
  }
    get idle() { return !this.work && !this.wait.size; }
   
  tidy() {
    if (!this.able || this.stop) return; const now = performance.now(), c = this.ctx as any; while (this.gone.length && now - this.gone[0].at > GONE) this.gone.shift()!.t.destroy(); if (this.asking) return;
    if (!this.work) for (const [t, at] of this.wait) { if (now - at < QUIET || t.layerUpdates?.size || c.warm?.sending(t)) continue; this.wait.delete(t); if (this.begin(t)) break; }
    if (this.work) try { this.go(c.curtain || c.titled ? MUCH : FEW); } catch (e) { console.warn('press:', e); this.drop(); }
  }
  private begin(t: any) {
    const d = this.b.get(t), old = d.texture as GPUTexture, to = TO[old?.format]; if (!to || old.dimension !== '2d' || old.mipLevelCount < 4 || old.width % 4 || old.height % 4 || old.width * old.height * old.depthOrArrayLayers * 4 < WORTH || t.magFilter === 1003   || !d.textureDescriptorGPU) return false;
    const now = this.dev.createTexture({ label: old.label, size: { width: old.width, height: old.height, depthOrArrayLayers: old.depthOrArrayLayers }, mipLevelCount: old.mipLevelCount, format: to as GPUTextureFormat, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
    this.through ??= this.dev.createBuffer({ label: 'press', size: MOST * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC }); this.jobs ??= this.dev.createBuffer({ label: 'press jobs', size: 256 * 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.work = { t, d, version: t.version, old, now, layer: 0, level: 0, row: 0, dots: 0, two: to.startsWith('bc5'), bytes: old.width * old.height * old.depthOrArrayLayers * 4 / 3 * (to.startsWith('bc5') ? 1 : 3), sum: this.dev.createBuffer({ size: 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC }) }; return true;
  }
    private fail() { console.warn('press: nothing came out; pictures stay as they are'); this.wait.clear(); this.stop = true; }
  private drop() { const w = this.work; if (!w) return; w.now.destroy(); w.sum.destroy(); this.work = null; }
   
  private go(blocks: number) {
    const w = this.work!, { dev } = this, kind = w.two ? 'two' : 'four'; if (this.b.get(w.t).texture !== w.old || w.t.version !== w.version) return this.drop();  
    const pipe = this.pipe[kind] ??= dev.createComputePipeline({ label: `press ${kind}`, layout: 'auto', compute: { module: dev.createShaderModule({ code: CODE }), entryPoint: kind } }), e = dev.createCommandEncoder(), srgb = w.old.format.endsWith('srgb') ? 1 : 0;
    for (let slot = 0; slot < 64 && blocks > 0 && w.layer < w.old.depthOrArrayLayers; slot++) {
      const W = Math.max(1, w.old.width >> w.level), H = Math.max(1, w.old.height >> w.level), bw = Math.ceil(W / 4), bh = Math.ceil(H / 4), wide = Math.ceil(bw / 16) * 16, rows = Math.max(1, Math.min(bh - w.row, Math.floor(Math.min(blocks, MOST) / wide)));
      dev.queue.writeBuffer(this.jobs, slot * 256, new Uint32Array([W, H, w.row, rows, wide, srgb])); const p = e.beginComputePass(); p.setPipeline(pipe);
      p.setBindGroup(0, dev.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: w.old.createView({ dimension: '2d', baseArrayLayer: w.layer, arrayLayerCount: 1, baseMipLevel: w.level, mipLevelCount: 1 }) }, { binding: 1, resource: { buffer: this.through } }, { binding: 2, resource: { buffer: w.sum } }, { binding: 3, resource: { buffer: this.jobs, offset: slot * 256, size: 32 } }] }));
      p.dispatchWorkgroups(Math.ceil(bw / 8), Math.ceil(rows / 8)); p.end(); e.copyBufferToTexture({ buffer: this.through, bytesPerRow: wide * 16, rowsPerImage: rows }, { texture: w.now, mipLevel: w.level, origin: { x: 0, y: w.row * 4, z: w.layer } }, { width: bw * 4, height: rows * 4, depthOrArrayLayers: 1 });
      blocks -= rows * wide; w.dots += bw * rows * 16; w.row += rows; if (w.row >= bh) { w.row = 0; if (++w.level >= w.old.mipLevelCount) { w.level = 0; w.layer++; } }
    }
    if (w.layer < w.old.depthOrArrayLayers) return void dev.queue.submit([e.finish()]); const back = dev.createBuffer({ size: 16, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }); e.copyBufferToBuffer(w.sum, 0, back, 0, 16); dev.queue.submit([e.finish()]); this.asking = true;
    back.mapAsync(GPUMapMode.READ).then(() => { const n = new Uint32Array(back.getMappedRange()).slice(); back.destroy(); this.asking = false; this.end(n); }, () => { this.asking = false; this.drop(); });
  }
  private end(n: Uint32Array) {
    const w = this.work; if (!w) return; const off = (n[0] + n[1] * 2 ** 32) / 4 / (w.dots * (w.two ? 2 : 4)), db = off ? 10 * Math.log10(255 * 255 / off) : 99, poor = n[2] / (w.dots / 16), good = db >= LEAST && poor <= POOR && n[3] === w.dots / 16 * (w.two ? 2 : 1)  , { t, d } = w; if (n[3] === 0) this.fail(); this.list.push({ name: t.name || t.userData?.name || w.old.label || '', size: `${w.old.width}x${w.old.height}x${w.old.depthOrArrayLayers} ${w.old.format}`, db: +db.toFixed(1), poor: +poor.toFixed(4), kept: good });
    if (!good || this.b.get(t).texture !== w.old || t.version !== w.version) { if (!good) this.done.add(t); return this.drop(); } this.off.set(t, d.textureDescriptorGPU); for (const k in d) if (k.startsWith('view-')) delete d[k]; d.texture = w.now; this.gone.push({ t: w.old, at: performance.now() }); this.saved += w.bytes; w.sum.destroy(); this.work = null;
     
    const own = this.r._textures.get(t); t.version++; own.version = own.generation = t.version; this.r.era = (this.r.era | 0) + 1;
  }
   
  private back(t: any) { const { b, r } = this, full = this.off.get(t), d = b.get(t); this.off.delete(t); this.done.add(t); t.clearLayerUpdates?.(); this.gone.push({ t: d.texture, at: performance.now() }); for (const k in d) if (k.startsWith('view-')) delete d[k]; d.texture = b.device.createTexture(full); r._textures.get(t).generation = t.version; r.era = (r.era | 0) + 1; }
}
const CODE =  `
struct Job { size: vec2u, first: u32, rows: u32, wide: u32, srgb: u32 }
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var<storage, read_write> packed: array<vec4u>;
@group(0) @binding(2) var<storage, read_write> sum: array<atomic<u32>, 4>;
@group(0) @binding(3) var<uniform> job: Job;
var<private> P: array<vec4f, 16>;
var<private> K: array<u32, 16>;
const W = array<f32, 16>(0., 4., 9., 13., 17., 21., 26., 30., 34., 38., 43., 47., 51., 55., 60., 64.);
fn curve(c: vec3f) -> vec3f { return select(1.055 * pow(max(c, vec3f(1e-6)), vec3f(1. / 2.4)) - .055, c * 12.92, c <= vec3f(.0031308)); }
fn take(g: vec2u) { for (var i = 0u; i < 16u; i++) { let c = min(vec2u(g.x * 4u + (i & 3u), (g.y + job.first) * 4u + (i >> 2u)), job.size - 1u); var v = textureLoad(src, c, 0); if (job.srgb == 1u) { v = vec4f(curve(v.rgb), v.a); } P[i] = round(v * 255.); } }
// how far off a block is: added up in quarters, in two halves of 32 bits; blocks further off than 29 dB are counted
fn tell(err: f32, n: f32) { let e = u32(err * 4. + .5); let was = atomicAdd(&sum[0], e); if (was + e < was) { atomicAdd(&sum[1], 1u); } if (err > n * 82.) { atomicAdd(&sum[2], 1u); } atomicAdd(&sum[3], 1u); }
struct End { q: vec4f, p: f32 }
fn value(e: End) -> vec4f { return e.q * 2. + e.p; }
fn short(e: vec4f, full: bool) -> End { let a = clamp(round(e / 2.), vec4f(0.), vec4f(127.)); let b = clamp(round((e - 1.) / 2.), vec4f(0.), vec4f(127.)); let x = a * 2. - e; let y = b * 2. + 1. - e; if (full || dot(y, y) < dot(x, x)) { return End(b, 1.); } return End(a, 0.); }
struct Try { a: End, b: End, err: f32 }
fn attempt(a: vec4f, b: vec4f, full: bool, keep: ptr<function, array<u32, 16>>) -> Try {
  let A = short(a, full); let B = short(b, full); let x = value(A); let y = value(B); let d = y - x; let l = max(dot(d, d), 1e-6); var err = 0.;
  for (var i = 0u; i < 16u; i++) { let k = u32(clamp(round(dot(P[i] - x, d) / l * 15.), 0., 15.)); (*keep)[i] = k; let w = W[k]; let o = floor(((64. - w) * x + w * y + 32.) / 64.) - P[i]; err += dot(o, o); }
  return Try(A, B, err);
}
@compute @workgroup_size(8, 8) fn four(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= (job.size.x + 3u) / 4u || g.y >= job.rows) { return; } take(g.xy); var mid = vec4f(0.); var full = true; for (var i = 0u; i < 16u; i++) { mid += P[i]; if (P[i].a < 255.) { full = false; } } mid /= 16.;
  var c = mat4x4f(); for (var i = 0u; i < 16u; i++) { let d = P[i] - mid; c[0] += d * d.x; c[1] += d * d.y; c[2] += d * d.z; c[3] += d * d.w; }
  var v = c[0]; var top = c[0].x; if (c[1].y > top) { top = c[1].y; v = c[1]; } if (c[2].z > top) { top = c[2].z; v = c[2]; } if (c[3].w > top) { top = c[3].w; v = c[3]; }
  var lo = 0.; var hi = 0.; if (top > 1e-3) { for (var k = 0; k < 6; k++) { v = c * v; let m = max(max(abs(v.x), abs(v.y)), max(abs(v.z), abs(v.w))); v /= max(m, 1e-9); } v = normalize(v); for (var i = 0u; i < 16u; i++) { let t = dot(P[i] - mid, v); lo = min(lo, t); hi = max(hi, t); } } else { v = vec4f(0.); }
  var keep: array<u32, 16>; var best = attempt(clamp(mid + v * lo, vec4f(0.), vec4f(255.)), clamp(mid + v * hi, vec4f(0.), vec4f(255.)), full, &keep); K = keep;
  // the ends moved to where they serve these steps best, twice
  for (var r = 0; r < 2 && best.err > 0.; r++) { var a = 0.; var b = 0.; var d = 0.; var x = vec4f(0.); var y = vec4f(0.); for (var i = 0u; i < 16u; i++) { let w = W[K[i]] / 64.; let u = 1. - w; a += u * u; b += u * w; d += w * w; x += P[i] * u; y += P[i] * w; } let det = a * d - b * b; if (abs(det) < 1e-4) { break; }
    let t = attempt(clamp((x * d - y * b) / det, vec4f(0.), vec4f(255.)), clamp((y * a - x * b) / det, vec4f(0.), vec4f(255.)), full, &keep); if (t.err >= best.err) { break; } best = t; K = keep; }
  tell(best.err, 64.); var A = best.a; var B = best.b; if (K[0] > 7u) { let s = A; A = B; B = s; for (var i = 0u; i < 16u; i++) { K[i] = 15u - K[i]; } }
  let a = vec4u(A.q); let b = vec4u(B.q); var o = vec4u(64u | (a.r << 7u) | (b.r << 14u) | (a.g << 21u) | (b.g << 28u), (b.g >> 4u) | (a.b << 3u) | (b.b << 10u) | (a.a << 17u) | (b.a << 24u) | (u32(A.p) << 31u), u32(B.p) | (K[0] << 1u), 0u);
  for (var i = 1u; i < 8u; i++) { o.z |= K[i] << (4u * i); } for (var i = 8u; i < 16u; i++) { o.w |= K[i] << (4u * (i - 8u)); } packed[g.y * job.wide + g.x] = o;
}
fn one(q: u32) -> vec2u {
  var lo = 255.; var hi = 0.; for (var i = 0u; i < 16u; i++) { lo = min(lo, P[i][q]); hi = max(hi, P[i][q]); } var o = vec2u(u32(hi) | (u32(lo) << 8u), 0u); if (hi == lo) { tell(0., 32.); return o; } var err = 0.;
  for (var i = 0u; i < 16u; i++) { let k = round((hi - P[i][q]) / (hi - lo) * 7.); let d = (hi * (7. - k) + lo * k) / 7. - P[i][q]; err += d * d; let c = select(select(u32(k) + 1u, 1u, k == 7.), 0u, k == 0.); let at = 16u + i * 3u; if (at < 32u) { o.x |= c << at; if (at > 29u) { o.y |= c >> (32u - at); } } else { o.y |= c << (at - 32u); } }
  tell(err, 32.); return o;
}
@compute @workgroup_size(8, 8) fn two(@builtin(global_invocation_id) g: vec3u) { if (g.x >= (job.size.x + 3u) / 4u || g.y >= job.rows) { return; } take(g.xy); packed[g.y * job.wide + g.x] = vec4u(one(0u), one(1u)); }
`;
