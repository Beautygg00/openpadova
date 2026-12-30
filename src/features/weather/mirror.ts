import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import { uniform, uniformArray } from '../../core/uniform'; import type { Ctx } from '../../core/types'; import { W } from './state';
const { Fn, If, Loop, Break, float, int, vec2, vec3, vec4, uv, texture, max, min, mix, smoothstep, log2, exp, reference, dot, normalize, length, cameraPosition } = TSL as any;
export const STREAK = { night: [.55, 1.5], day: [1.9, 2.8], looks: 44, rough: .085, lamps: 20, power: .34, lamp: 26, far: 130 };
  const NEAR = 1.3;
  const FEW = 8;
export const LOOK = { first: .28, grow: 1.42, steps: 17 };
  const GAP = 1 / 16, PART = .5, ALL = 1 + GAP + PART;
const BLACK = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); BLACK.needsUpdate = true;
  export interface Picture { color: any; depth: any }
let ctx: Ctx, rt: THREE.RenderTarget | null = null, small: THREE.RenderTarget | null = null, quad: THREE.QuadMesh | null = null, pick: THREE.QuadMesh | null = null, fresh = 0; const map = texture(BLACK), lights = texture(BLACK), on = uniform(0), was = uniform(new THREE.Matrix4()), next = new THREE.Matrix4(), tall = uniform(450), size = new THREE.Vector2();
const lens2 = uniform(new THREE.Vector2(1600, 900)), eye = uniform(new THREE.Matrix4()), eyeAt = uniform(new THREE.Vector3()), lens = uniform(new THREE.Vector2(1, 1)), dark = uniform(0), posts = uniformArray(Array.from({ length: STREAK.lamps }, () => new THREE.Vector4())), hues = uniformArray(Array.from({ length: STREAK.lamps }, () => new THREE.Vector4())), many = uniform(0);
const full = (c: any) => { const m = max(c.r, max(c.g, c.b)).max(1e-4), o = m.sub(3).max(0); return c.mul(m.min(3).add(o.div(o.mul(.25).add(1))).div(m)); };
  const pic = (u: any) => vec2(u.x, u.y.clamp(.002, .995).div(ALL));
export const mirror = {
    on, get target() { return rt; },   dark,
  lamps(n: number, at: (k: number) => ArrayLike<number>) { n = Math.min(n, STREAK.lamps); many.value = n; for (let k = 0; k < STREAK.lamps; k++) { const p = (posts as any).array[k] as THREE.Vector4, c = (hues as any).array[k] as THREE.Vector4; if (k < n) { const l = at(k); p.set(l[0], l[1], l[2], l[3]); c.set(l[4], l[5], l[6], 0); } else p.w = 0; } },
  from(c: Ctx, p: Picture | null) {
    ctx = c; on.value = 0; fresh = 0; quad = pick = null; if (!p || c.quality === 'low') return; const cam = c.camera, near = reference('near', 'float', cam), far = reference('far', 'float', cam), rev = (c.renderer as any).reversedDepthBuffer === true, zOf = (d: any) => rev ? near.mul(far).div(near.add(d.mul(far.sub(near)))) : near.mul(far).div(far.sub(d.mul(far.sub(near)))), plain = (name: string) => { const m = new THREE.NodeMaterial(); m.depthTest = m.depthWrite = false; m.toneMapped = false; m.fog = false; m.name = name; return m; };
    const a = plain('mirror lights'); a.fragmentNode = Fn(() => { const px = vec2(1).div(lens2), sum = vec4(0).toVar(), lo = mix(STREAK.day[0], STREAK.night[0], dark), hi = mix(STREAK.day[1], STREAK.night[1], dark); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = uv().add(vec2(x, y).mul(px)), col = p.color.sample(q).rgb.clamp(0, 14).toVar(), top = max(col.r, max(col.g, col.b)), z = zOf(p.depth.sample(q).r).toVar(), k = smoothstep(lo, hi, top).mul(smoothstep(NEAR, NEAR + .6, z)).mul(mix(smoothstep(6000, 3000, z), 1, dark)), e = col.mul(k).toVar(); sum.addAssign(vec4(e, dot(e, vec3(1 / 3)).div(z.max(.5)))); } return sum.mul(.25); })(); pick = new THREE.QuadMesh(a);
    const m = plain('mirror'); m.fragmentNode = Fn(() => {
      const v = uv().y.mul(ALL).toVar(), out = vec4(0).toVar();
      If(v.lessThan(1 + GAP / 2), () => { const q = vec2(uv().x, v.min(1)), z = zOf(p.depth.sample(q).r); out.assign(vec4(p.color.sample(q).rgb.clamp(0, 30), min(z, 30000))); }).Else(() => {
        const u = vec2(uv().x, v.sub(1 + GAP).div(PART).clamp(0, 1)).toVar(), ray = (q: any) => eye.mul(vec4(q.x.mul(2).sub(1).div(lens.x), q.y.mul(-2).add(1).div(lens.y), -1, 0)).xyz, r0 = ray(u).toVar(), z0 = zOf(p.depth.sample(u).r).toVar(), rel = r0.mul(z0).toVar(), v0 = normalize(r0).toVar();
        If(v0.y.lessThan(-.004).and(z0.lessThan(STREAK.far)).and(z0.greaterThan(NEAR)).and(rel.y.lessThan(-.5)), () => {
          const sum = vec3(0).toVar(), a2 = STREAK.rough * STREAK.rough;
          const lobe = (l: any) => { const h = l.sub(v0).toVar(), s = h.xz.div(h.y.max(.0005)), k = dot(s, s).div(a2).add(1); return float(1).div(k.mul(k)); };
          const r = vec3(v0.x, v0.y.negate(), v0.z), e = eye.transpose().mul(vec4(r, 0)).xyz.toVar(), end = vec2(e.x.div(e.z.negate().max(.05)).mul(lens.x), e.y.div(e.z.negate().max(.05)).mul(lens.y).negate()).mul(.5).add(.5).toVar(), way = end.sub(u).mul(1.5).toVar(), cut = u.y.sub(.01).div(way.y.negate().max(.001)).min(1).toVar(); way.mulAssign(cut); const n = STREAK.looks, lod = log2(way.y.abs().mul(tall).mul(.5 / n).max(1)).clamp(0, 4).toVar();
          If(way.y.lessThan(-.002), () => { Loop({ start: int(0), end: int(n), type: 'int', condition: '<' }, ({ i }: any) => { const q = u.add(way.mul(float(i).add(.5).div(n))).toVar(), s = lights.sample(q).level(lod).toVar(), l = dot(s.rgb, vec3(1 / 3)).toVar(); If(l.greaterThan(.0004), () => { const z = l.div(s.a.max(1e-7)).toVar(), to = ray(q).mul(z).sub(rel).toVar(); sum.addAssign(s.rgb.mul(lobe(normalize(to))).mul(smoothstep(.12, .5, to.y))); }); }); sum.mulAssign(way.y.abs().mul(tall).div(n).mul(STREAK.power)); });
          If(dark.greaterThan(.02), () => { Loop({ start: int(0), end: int(STREAK.lamps), type: 'int', condition: '<' }, ({ i }: any) => { const L = posts.element(i).toVar(); If(L.w.greaterThan(.01), () => {
            const at = L.xyz.sub(eyeAt).toVar(), to = at.sub(rel).toVar(), d2 = dot(to, to), k = lobe(normalize(to)).mul(L.w).div(d2.add(30)).toVar(); If(k.greaterThan(.00002), () => {
              const c = eye.transpose().mul(vec4(at, 0)).xyz.toVar(), w = c.z.negate().max(.01), s = vec2(c.x.div(w).mul(lens.x), c.y.div(w).mul(lens.y).negate()).mul(.5).add(.5).toVar(), inside = c.z.lessThan(-1).and(s.x.greaterThan(.002)).and(s.x.lessThan(.998)).and(s.y.greaterThan(.002)).and(s.y.lessThan(.998)); k.mulAssign(inside.select(smoothstep(w.sub(3.5), w.sub(1.5), zOf(p.depth.sample(s.clamp(.002, .998)).r)), 1)); sum.addAssign(hues.element(i).xyz.mul(k)); }); }); }); });
          out.assign(vec4(full(sum).mul(smoothstep(STREAK.far, STREAK.far * .6, z0)), 1));
        }); }); return out; })(); quad = new THREE.QuadMesh(m);
  },
  take() {
    if (!quad || !pick) return; if ((W.wet.value as number) < .03) { on.value = 0; fresh = 0; return; } const r = ctx.renderer as any; r.getDrawingBufferSize(size); const w = Math.max(2, size.x >> 1), h = Math.max(2, size.y >> 1), H = Math.round(h * ALL);
    if (!rt || !small || rt.width !== w || rt.height !== H) { const old = [rt, small], make = (a: number, b: number, name: string) => { const t = new THREE.RenderTarget(a, b, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }); t.texture.name = name; return t; }; rt = make(w, H, 'mirror'); small = make(Math.max(2, w >> 1), Math.max(2, h >> 1), 'mirror lights'); map.value = rt.texture; lights.value = small.texture; tall.value = h; lens2.value.copy(size); r.era = (r.era ?? 0) + 1;   if (old[0]) setTimeout(() => old.forEach(t => t?.dispose()), 2000); fresh = 0; }
    const c = ctx.camera, P = c.projectionMatrix.elements; eye.value.copy(c.matrixWorld); eyeAt.value.setFromMatrixPosition(c.matrixWorld); lens.value.set(P[0], P[5]);
    const to = r.getRenderTarget(), auto = r.autoClear; r.autoClear = false; r.setRenderTarget(small); pick.render(r); r.setRenderTarget(rt); quad.render(r); r.setRenderTarget(to); r.autoClear = auto; next.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); was.value.copy(next); if (++fresh > 1) on.value = 1;
  },
  streak: (p: any) => { const c = was.mul(vec4(p, 1)).toVar(), u = c.xy.div(max(c.w, .01)).mul(vec2(.5, -.5)).add(.5).toVar(); return map.sample(vec2(u.x, u.y.clamp(.004, .992).mul(PART).add(1 + GAP).div(ALL))).level(0).rgb.mul(smoothstep(-.02, .01, u.x)).mul(smoothstep(1.02, .99, u.x)).mul(on); },
  few: Fn(([p]: any[]) => {
    const rel = p.sub(cameraPosition).toVar(), z = length(rel).toVar(), v = rel.div(z.max(.01)).toVar(), sum = vec3(0).toVar(), a2 = STREAK.rough * STREAK.rough;
    If(dark.greaterThan(.02).and(z.lessThan(STREAK.far)), () => { Loop({ start: int(0), end: int(FEW), type: 'int', condition: '<' }, ({ i }: any) => { const L = posts.element(i).toVar(), to = L.xyz.sub(p).toVar(), d2 = dot(to, to).toVar(), h = to.div(d2.max(.01).sqrt()).sub(v).toVar(), s = h.xz.div(h.y.max(.0005)).toVar(), k = dot(s, s).div(a2).add(1).toVar(); sum.addAssign(hues.element(i).xyz.mul(L.w.div(k.mul(k)).div(d2.add(30)))); }); });
    return full(sum).mul(smoothstep(STREAK.far, STREAK.far * .6, z)).mul(dark);
  }),
  look: Fn(([p, r, blur, grain]: any[]) => {
    const out = vec4(0).toVar(), t = float(LOOK.first).toVar(), last = float(0).toVar(), hit = float(0).toVar(), at = vec3(0).toVar(), end = vec2(-1).toVar(), depth = float(1).toVar();
      const see = (q: any) => { const c = was.mul(vec4(q, 1)).toVar(); return vec3(c.xy.div(max(c.w, .01)).mul(vec2(.5, -.5)).add(.5), c.w); }, seen = (u: any) => u.x.greaterThan(.002).and(u.x.lessThan(.998)).and(u.y.greaterThan(.002)).and(u.y.lessThan(.998)).and(u.z.greaterThan(.1)), far = (u: any) => map.sample(pic(u)).level(0).a, gone = float(0).toVar(); end.assign(see(p).xy.clamp(.003, .997));
    Loop({ start: int(0), end: int(LOOK.steps), type: 'int', condition: '<' }, () => {
      at.assign(see(p.add(r.mul(t)))); If(seen(at).not(), () => {   const w = at.xy.sub(end).toVar(), room = (a: any, d: any) => d.greaterThan(0).select(float(.997).sub(a), a.sub(.003)).max(0).div(d.abs().max(1e-5)); end.addAssign(w.mul(min(room(end.x, w.x), room(end.y, w.y)).min(1))); gone.assign(1); Break(); }); const z = far(at).toVar(), behind = at.z.sub(z).toVar(); end.assign(at.xy); depth.assign(at.z);
      If(z.greaterThan(NEAR).and(behind.greaterThan(.04)).and(behind.lessThan(t.sub(last).mul(1.15).add(.35))), () => { hit.assign(1); Break(); }); last.assign(t); t.mulAssign(LOOK.grow);
    });
    If(hit.greaterThan(.5), () => { const a = last.toVar(), b = t.toVar(); for (let k = 0; k < 5; k++) { const m = a.add(b).mul(.5).toVar(), q = see(p.add(r.mul(m))).toVar(), in1 = q.z.sub(far(q)).greaterThan(.03); a.assign(in1.select(a, m)); b.assign(in1.select(m, b)); end.assign(q.xy); depth.assign(q.z); } t.assign(b); });
    If(end.x.greaterThan(0), () => {
      const   weight = max(mix(smoothstep(8, 40, t).mul(.95), 1, hit), gone.mul(.94)), wide = blur.mul(t).div(max(depth, .5)).mul(lens.y).mul(.5).toVar()  , lod = max(log2(max(wide.mul(tall).mul(.55), 1)), gone.mul(3)).clamp(0, 5).toVar(), sum = vec3(0).toVar(), all = float(0).toVar();
      for (let k = 0; k < 5; k++) { const s = float(k).add(grain).div(5).mul(2).sub(1), y = end.y.add(s.mul(wide).mul(1.7)).toVar(), w = exp(s.mul(s).mul(-2)); sum.addAssign(map.sample(pic(vec2(end.x, y))).level(lod).rgb.min(mix(1.7, 2.4, dark)).mul(w)); all.addAssign(w); }
      out.assign(vec4(sum.div(all), 1).mul(weight));
    }); return out.mul(on);
  }),
};
