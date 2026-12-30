import type { Ctx, Feature } from '../../core/types'; import { rnd } from '../../core/shapes'; import { KINDS, colour } from '../cars/kinds'; import { quat } from '../cars/build'; import { busy, FADE, look, net, type Net, type Track } from './tracks'; import { Draw } from './draw';
import * as THREE from 'three/webgpu'; import { loadPacked } from '../../core/pack'; import { hire } from '../../core/net'; import { glow } from '../../core/glow'; import { ARM, MAST, masts } from '../../core/freeway'; import { uniform } from '../../core/uniform';
import { Guard } from '../bridges/guard'; import { Shape, PAINT, type P3 } from '../bridges/shape'; import { materials, type Mats } from './mat'; import { BAR, furnish, mesh, roadsOf, type Roads, type Signs } from './furniture'; import { MOTORWAY, type Way } from './strip'; import type { Built, Extra } from './viaduct';
const code = import.meta.glob('../cars/index.ts'), GAP = { high: 40, mid: 52, low: 80 }, FAR = { high: 3000, mid: 2200, low: 1000 }, Q = new Float32Array(4), X = [0, 0, 0], Y = [0, 0, 0], F = [0, 0, 0]; let N: Net | null = null, draw: Draw | null = null,   cars: any = null, near: Track[] = [], ox = 1e9, oz = 1e9, C: Ctx, share = 1;
 
function close(dark: number, lit: number) {
  const fleet = cars?.fleet; if (!N || !fleet?.ready) return; const R = fleet.far[3] * fleet.scale + 60, e = C.camera.position, P = N.p, time = C.time, ride = C.ride; if (Math.hypot(e.x - ox, e.z - oz) > 60) { ox = e.x; oz = e.z; near = look(N, ox, oz, R + 60); }
  for (const t of near) for (let i = 0; i < t.near.length; i += 2) {
    const go = time * t.v, n = t.to - t.from, k0 = Math.floor((t.near[i] - go) / t.gap) - 1, k1 = Math.min(k0 + n - 1, Math.ceil((t.near[i + 1] - go) / t.gap) + 1); for (let k = k0; k <= k1; k++) {
      const c = t.from + ((k % n) + n) % n, on = Math.min(1, (share - N.rank[c]) * 30); if (on <= 0) continue; let s = (N.at[c] + go) % t.len; const u = s / t.step, j = Math.min(u | 0, t.n - 2), f = u - j, o = (t.start + j) * 4; if (!P[o + 3] || !P[o + 7]) continue; const x = P[o] + (P[o + 4] - P[o]) * f, y = P[o + 1] + (P[o + 5] - P[o + 1]) * f, z = P[o + 2] + (P[o + 6] - P[o + 2]) * f;
      const g = (m: number, q: number) => { const w = (t.start + Math.min(t.n - 1, Math.max(0, m))) * 4 + q; return P[w]; }, d = (q: number) => (g(j + 1, q) - g(j - 1, q)) * (1 - f) + (g(j + 2, q) - g(j, q)) * f; let fx = d(0), fy = d(1), fz = d(2); const l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l; const h = Math.hypot(fx, fz) || 1;
      let here = Math.min(on, s / FADE, (t.len - s) / FADE); const rx = ride.x - x, rz = ride.z - z; if (rx * rx + rz * rz < 3600 && Math.abs(rx * fz - rz * fx) < 2.6 && Math.abs((ride as any).y - y) < 4) here = Math.min(here, (Math.hypot(rx, rz) - 25) / 30); if (here <= 0) continue;       
      X[0] = fz / h; X[1] = -(N.lean[t.start + j] * (1 - f) + N.lean[t.start + j + 1] * f); X[2] = -fx / h; F[0] = fx; F[1] = fy; F[2] = fz; { const d = X[0] * fx + X[1] * fy + X[2] * fz, m = 1 / Math.hypot(X[0] - fx * d, X[1] - fy * d, X[2] - fz * d); X[0] = (X[0] - fx * d) * m; X[1] = (X[1] - fy * d) * m; X[2] = (X[2] - fz * d) * m; } Y[0] = F[1] * X[2] - F[2] * X[1]; Y[1] = F[2] * X[0] - F[0] * X[2]; Y[2] = F[0] * X[1] - F[1] * X[0]; quat(X, Y, F, Q, 0); const kd = N.kind[c], sd = N.seed[c]; fleet.add(kd, x, y, z, Q, 0, colour(kd, rnd(sd, 6)) + Math.min(.998, rnd(sd, 7)), 0, s / KINDS[kd].r % 6.28318, lit, here); if (lit) fleet.beam(kd, x, y, z, Q, dark * here, false);
    } }
}
 
const root = new THREE.Group(); root.name = 'motorway'; const px = uniform(.0015); let M: Mats, guard: Guard | null = null, made: Promise<Ready>, ready: Ready | null = null;
type Ready = { roads: Roads; signs: Signs | null };
 
export function waysOf(ctx: Ctx): Way[] { return ctx.graph.edges.filter(e => MOTORWAY(e.cls, e.name) && !e.tunnel).map(e => ({ id: e.id, name: e.name, pts: e.pts, at: e.at, len: e.len, ys: e.bridge ? e.ys ?? new Float32Array([e.ya, e.yb]) : undefined, wl: e.wl, wr: e.wr, lanes: e.lanes, link: e.cls === 'motorway_link', deck: e.bridge, theirs: e.name === 'Kingston Bridge' })); }
 
function columns(l: Float32Array, lights: number[]) {
  const cells = new Map<string, Shape[]>();
  for (let k = 0; k < l.length; k += 5) {
    const [x, y, z, a, b] = l.subarray(k, k + 5), i = Math.floor(x / 500), j = Math.floor(z / 500), id = `${i}_${j}`; let c = cells.get(id); if (!c) cells.set(id, c = [new Shape([(i + .5) * 500, 0, (j + .5) * 500]), new Shape([(i + .5) * 500, 0, (j + .5) * 500])]); const [s, lens] = c;
    const ring = (r: number): [number, number][] => Array.from({ length: 6 }, (_, n) => [x + Math.cos(-n * 1.047) * r, z + Math.sin(-n * 1.047) * r]), H = MAST - .05; s.tint(PAINT.silver2, .85).column(ring(.14), y - .3, y + 1.1, ring(.13)); s.tint(PAINT.silver, .9).column(ring(.11), y + 1.1, y + H - .5, ring(.07));
    const P = (d: number, h: number): P3 => [x + a * d, y + h, z + b * d]; s.beam(P(0, H - .55), P(.5, H - .1), .09, .09); s.beam(P(.5, H - .1), P(ARM - .3, H + .05), .08, .08); s.tint(PAINT.silver2, .9).beam(P(ARM - .35, H + .05), P(ARM + .35, H + .02), .28, .13, [0, 1, 0], true); lens.tint([255, 225, 190]).beam(P(ARM - .15, H - .06), P(ARM + .3, H - .08), .2, .04, [0, 1, 0], true); lights.push(x + a * (ARM + .08), y + H - .12, z + b * (ARM + .08), 2);
  }
  for (const [s, lens] of cells.values()) for (const o of [mesh(s.done('columns'), M.steel, false), mesh(lens.done('lamps'), M.lens, false)]) if (o) { o.userData.reach = 700;   root.add(o); }
}
async function build(ctx: Ctx, ways: Way[], signs: Promise<Signs | null>) {
  const extra = await loadPacked(new URL('bridges/bridges.bin', document.baseURI).href).then(p => p.meta.edges === ctx.graph.edges.length ? p : null).catch(e => { console.error('bridges.bin', e); return null; });
  const x: Extra | null = extra && { ids: extra.a.e_id, e_n: extra.a.e_n, gl: extra.a.gl, gr: extra.a.gr, c_e: extra.a.c_e, c_s: extra.a.c_s, c_o: extra.a.c_o, c_g: extra.a.c_g, c_r: extra.a.c_r, c_n: extra.a.c_n };
  const r = await new Promise<Built>((ok, no) => { const w = hire(() => new Worker(new URL('./work.ts', import.meta.url), { type: 'module' })); w.onmessage = (e: MessageEvent<Built>) => { w.terminate(); ok(e.data); }; w.onerror = e => no(new Error(e.message)); w.postMessage({ ways, extra: x }); });
  const lights: number[] = []; for (const p of r.parts) { const o = mesh(p, p.name === 'road' ? M.road : p.name === 'steel' ? M.steel : M.concrete, p.name === 'concrete'); if (o) root.add(o); }
  await ctx.rest(); columns(await masts(), lights); const lit = new Shape(); for (let k = 0; k < r.under.length; k += 3) { const [a, b, c] = r.under.slice(k, k + 3); lit.tint([255, 214, 170]).block(a - .14, b, c - .14, a + .14, b + .12, c + .14); lights.push(a, b - .04, c, 7); } const u = mesh(lit.done('lamps'), M.lens, false); if (u) root.add(u);
  root.add(glow(lights, px, M.night, ctx.u.time));
   
  const S = await signs, rails = Array.from(r.rails); for (const s of S?.ends ?? []) if (s.kind === 'start') { const fx = Math.sin(s.yaw), fz = -Math.cos(s.yaw), x = s.x + fx * BAR, z = s.z + fz * BAR, h = s.w / 2 + .4; rails.push(x + fz * h, z - fx * h, x - fz * h, z + fx * h, 500, 500, 1000); }
  const G = Guard as any, args: any[] = [new Float32Array(rails), r.posts, new Float32Array(0), ctx, .02]; if (G.length === 6) args.splice(3, 0, null); guard = new G(...args) as Guard; Object.assign(feature, { guard });
}
export const feature: Feature = {
  name: 'freeway',
  init(ctx) {
    C = ctx; M = materials(ctx); ctx.scene.add(root); const ways = waysOf(ctx), signs: Promise<Signs | null> = fetch(new URL('freeway/signs.json', document.baseURI)).then(r => r.ok ? r.json() : null).catch(() => null);
    made = signs.then(s => ready = { roads: roadsOf(ways), signs: s }); ctx.wait(made); ctx.wait(build(ctx, ways, signs).catch(e => console.error('motorway', e)));
    for (const k in code) code[k]().then((m: any) => { cars = m.feature; (cars.guests as Set<any>)?.add(close); }, () => {});
    ctx.wait(net(GAP[ctx.quality]).then(n => { N = n; draw = new Draw(n, ctx.u.time, Math.min(n.cars, 9000)); draw.hi.value = FAR[ctx.quality]; ctx.scene.add(draw.root); Object.assign(feature, { net: n, draw }); }).catch(e => console.error('freeway', e)));
    ctx.on('quality', () => { if (draw) { draw.hi.value = FAR[ctx.quality]; draw.frame(1e9, 1e9); } });
  },
  tile(t, ctx) {
    const object = new THREE.Group(); let gone = false, f: ReturnType<typeof furnish> | null = null; const put = (b: Ready) => { if (gone) return; f = furnish(t, ctx, b.roads, b.signs, M); object.add(f.group); f.group.traverse(o => { o.static = true; }); f.group.updateMatrixWorld(true); }; ready ? put(ready) : made.then(put).catch(e => console.error('motorway tile', e));
    return { object, dispose() { gone = true; f?.dispose(); } };
  },
  step() { guard?.step(); },
  frame(_dt, ctx) {
    px.value = 2 * Math.tan(ctx.camera.fov * Math.PI / 360) / ctx.camera.zoom / Math.max(1, ctx.renderer.domElement.height);
    share = busy(ctx.hour ?? 12); if (!draw) return; const fleet = cars?.fleet; const cam = ctx.camera, dark = ctx.night ?? 0; draw.share.value = share; draw.night.value = dark; draw.lamps.visible = dark > .04; draw.road.visible = dark > .04 && ctx.quality !== 'low'; draw.lo.value = fleet?.ready ? fleet.far[3] * fleet.scale - 60 : 0; draw.px.value = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, ctx.renderer.domElement.height); draw.frame(cam.position.x, cam.position.z);
  }
};
