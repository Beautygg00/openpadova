import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import { pull, type heaven } from './shared'; import type { Layers } from './land';
const { Fn, If, Discard, vec2, vec3, vec4, float, texture, positionLocal, positionWorld, cameraPosition, mix, max, min, abs, clamp, smoothstep, normalize, length, dot, exp, pow, sqrt, select, log2, sin } = TSL as any;
export let SEA = 1.2; export const setSea = (y: number) => { SEA = y; };
const LAYERS = [[1.7, .55, 10, 70, .22, .9], [6.3, .5, 50, 380, .4, .35], [31, .4, 240, 2100, .7, -.5], [173, .3, 1500, 9000, 1.4, .12]];
export const TUNE = { slope: .05, firth: .12, river: [.03, .028, .019], sea: [.014, .026, .028], foam: .5, bank: 11,   town: .3 };
export function water(o: { waves: THREE.Texture; shore: THREE.Texture; nor: THREE.DataArrayTexture; u: any; light: ReturnType<typeof heaven>; quality: string; layers: Layers }) {
  const [[A0], [A1, S1], [A2, S2]] = o.layers, { waves, shore, nor, u, light } = o, t = u.time, mesh = new THREE.Mesh(sheet(), new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide })), mat = mesh.material; waves.wrapS = waves.wrapT = THREE.RepeatWrapping;
  const shoreAt = (p: any) => {
    const n = texture(shore, p.add(A0).div(A0 * 2)).level(0), m = max(abs(p.x), abs(p.y)), out = (a: number, s: number, l: number, k: number) => texture(nor, p.add(a).div(s).add(.5).div(1024)).depth(l).level(0).z.mul(255).sub(128).mul(k);
    return select(m.lessThan(A0 - 12), select(n.r.greaterThan(.98), n.g.mul(255 * 4), n.r.mul(255).sub(128).div(2)), select(m.lessThan(A1 - 14), out(A1, S1, 1, 8), select(m.lessThan(A2 - 1036), out(A2, S2, 2, 16), select(p.x.lessThan(-A2 * .8), 900, -900))));
  };
  const soft = (p: any, size: number, m: any) => texture(waves, p.div(size)).level(log2(max(m.div(size).mul(256), 1))).b;
  mat.positionNode = Fn(() => { const q = positionLocal, p = q.xz.add(cameraPosition.xz); return pull(vec3(p.x, mix(float(SEA), cameraPosition.y.sub(1), q.y), p.y)); })();
  mat.colorNode = Fn(() => {
    const eye = cameraPosition, w = positionWorld.sub(eye).toVar(), view = normalize(w).toVar(), dw = length(w).toVar(), d = select(dw.greaterThan(1200), min(eye.y.sub(SEA).div(max(view.y.negate(), 1e-5)), 2e5), dw).toVar(), p = eye.xz.add(view.xz.mul(d)).toVar(), s = shoreAt(p).toVar(); If(s.lessThan(-45), () => { Discard(); });
    const px = d.mul(.0014).toVar(), wide = px.div(sqrt(max(abs(view.y), .02))).toVar();
    const open = smoothstep(120, 900, s).toVar(), gust = texture(waves, p.div(913).add(t.mul(.0013))).b.mul(.55).add(texture(waves, p.div(vec2(290, 1270)).add(t.mul(.002))).b.mul(.45)).sub(.5).toVar(), slope = mix(TUNE.slope, TUNE.firth, open), blow = clamp(gust.mul(mix(3.4, 1.8, open)).add(mix(.8, 1, open)), .16, 1.6).mul(smoothstep(-1, 14, s).mul(.45).add(.55)).toVar(), m = vec2(0).toVar(), v = float(0).toVar();
    for (const [size, amp, from, to, drift, turn] of LAYERS) {
      const c = Math.cos(turn), n = Math.sin(turn), q = p.div(size), a = q.sub(u.wind.mul(t.mul(drift / size))), b = vec2(q.x.mul(c).sub(q.y.mul(n)), q.x.mul(n).add(q.y.mul(c))).mul(1.37).sub(u.wind.mul(t.mul(drift * .72 / size))).add(.37), x = texture(waves, a).xy.sub(.5).mul(2), y0 = texture(waves, b).xy.sub(.5).mul(2), y = vec2(y0.x.mul(c).add(y0.y.mul(n)), y0.y.mul(c).sub(y0.x.mul(n))), k = smoothstep(to, from, d).mul(amp * 4 * .707).mul(slope).toVar();
      m.addAssign(x.add(y).mul(k)); v.addAssign(slope.mul(amp).pow(2).sub(k.div(4 * .707).pow(2)));
    }
    v.addAssign(clamp(px.div(max(abs(view.y), .03)).div(18), 0, 1).mul(slope.mul(slope)).mul(.35)); m.mulAssign(blow); v.assign(v.mul(blow.mul(blow)).add(.0005));
    const N = normalize(vec3(m.x.negate(), 1, m.y.negate())).toVar(), E = view.negate(), sig = sqrt(v).toVar(), cv = max(dot(E, N), 0).toVar(), far = smoothstep(25000, 90000, d).toVar(), F = mix(float(.02).add(float(.98).mul(pow(float(1).sub(cv), exp(sig.mul(-2.69)).mul(5)).div(pow(sig, 1.5).mul(22.7).add(1)))), 1, far.mul(.8)).toVar();
    const r = view.sub(N.mul(dot(view, N).mul(2))).toVar(); r.y.assign(mix(abs(r.y).add(sig.mul(1.1)).add(.012), .03, far)); const up = normalize(r).toVar();
    const S = light.dir, H = normalize(E.add(S)).toVar(), hz = max(H.y, .02), z = vec2(H.x, H.z).div(hz).add(m), vv = v.add(.0006), pdf = exp(dot(z, z).div(vv.mul(-2))).div(vv.mul(6.2832)), fr = float(.02).add(pow(float(1).sub(max(dot(E, H), 0)), 5).mul(.98)), at = vec3(p.x, SEA, p.y), clear = light.through(at).toVar(), sunny = light.sun.mul(clear).mul(light.shade(at)).toVar(), glint = pdf.mul(fr).div(hz.pow(4).mul(4).mul(max(E.y, .02).add(sig.mul(.35)))).mul(S.y.greaterThan(0).select(1, 0)), E0 = light.flat.add(sunny.mul(max(S.y, 0))).toVar();
    const f = r.xz.div(max(length(r.xz), 1e-4)).toVar(), el = r.y.div(max(length(r.xz), 1e-3)).toVar(), bank = float(0).toVar();
    if (o.quality !== 'low') If(d.lessThan(2600).and(s.lessThan(300)), () => { for (const k of [9, 24, 55, 110, 190]) { const land = smoothstep(5, -6, shoreAt(p.add(f.mul(k)))), top = soft(p.add(f.mul(k)), 260, float(9)).sub(.35).mul(1.9).clamp(.2, 1.35).mul(TUNE.bank); bank.assign(max(bank, land.mul(smoothstep(top.div(k).add(sig).add(.02), top.div(k).sub(sig).sub(.02), el)))); } bank.mulAssign(smoothstep(2600, 1600, d)); });
    const air = mix(light.fog(up), light.sky(up, .12), clear.mul(clear)).toVar(),   sky = mix(air, vec3(dot(air, vec3(.3, .55, .15))).mul(vec3(.92, 1, 1.12)), float((u as any).night ?? 0).mul(.6)), stone = light.flat.mul(vec3(.075, .07, .06)).add(sunny.mul(vec3(.03, .026, .02))), mirror = mix(sky, stone, bank.mul(.88)).toVar();
    const body = mix(vec3(...TUNE.river), vec3(...TUNE.sea), smoothstep(-15000, -27000, p.x)).mul(gust.mul(.3).add(1)), out = body.mul(E0).div(Math.PI).mul(float(1).sub(F)).add(mirror.add(light.town(p, up, sig, m.x.sub(m.y).mul(9)).mul(TUNE.town)).mul(F)).add(sunny.mul(min(glint, 9)).mul(bank.mul(-.8).add(1))).toVar();
    If(s.lessThan(6).and(d.lessThan(700)), () => { const a = soft(p.add(vec2(t.mul(.04), t.mul(-.03))), 2.9, wide).toVar(), b = soft(p.sub(t.mul(.05)), .83, wide), lap = s.add(sin(t.mul(.6).add(p.x.mul(.09)).add(p.y.mul(.07))).mul(.18)).add(a.sub(.5).mul(1.4)); out.assign(mix(out, E0.mul(TUNE.foam / Math.PI), smoothstep(.8, .1, lap).mul(smoothstep(-1.2, -.3, s)).mul(smoothstep(.46, .7, b.mul(.5).add(a.mul(.5)))).mul(smoothstep(.4, .62, soft(p, 47, wide))).mul(.4).mul(smoothstep(700, 150, d)))); });
    return vec4(out, 1);
  })();
  mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.name = 'sea'; mesh.renderOrder = 5;
  const look = (cam: THREE.PerspectiveCamera) => {
    const e = cam.matrixWorld.elements, t = Math.tan(cam.fov * Math.PI / 360) / cam.zoom, w = t * cam.aspect, steep = Math.abs(e[1]) < w * Math.abs(e[9]) + .05 && Math.abs(e[5]) < t * Math.abs(e[9]) + .05, mid = Math.atan2(-e[10], -e[8]); let half = 0;
    if (!steep) for (const [u, v] of [[-w, -t], [w, -t], [-w, t], [w, t]]) { const x = e[0] * u + e[4] * v - e[8], z = e[2] * u + e[6] * v - e[10]; let a = Math.atan2(z, x) - mid; a -= Math.round(a / (2 * Math.PI)) * 2 * Math.PI; half = Math.max(half, Math.abs(a)); }
    const step = 2 * Math.PI / SEG, n = steep ? SEG : Math.min(SEG, Math.ceil(2 * half / step) + 4), from = ((Math.floor((mid - half) / step) - 2) % SEG + SEG) % SEG; mesh.geometry.setDrawRange(steep ? 0 : from * ONE, n * ONE);
  };
  return { mesh, mat, look };
}
const RINGS = 120, SEG = 96,   ONE = 3 + (RINGS - 1) * 6;
function sheet() {
  const R = 130000, P: number[] = [0, 0, 0], I: number[] = [], id = (k: number, s: number) => k ? 1 + (k - 1) * SEG + s % SEG : 0;
  for (let k = 1; k <= RINGS; k++) { const r = R * (Math.exp(k / RINGS * 8.4) - 1) / (Math.exp(8.4) - 1); for (let s = 0; s < SEG; s++) { const a = (s + (k & 1) * .5) / SEG * Math.PI * 2; P.push(Math.cos(a) * r, k === RINGS ? 1 : 0, Math.sin(a) * r); } }
  for (let s = 0; s < SEG; s++) { I.push(0, id(1, s + 1), id(1, s)); for (let k = 1; k < RINGS; k++) { const a = id(k, s), b = id(k, s + 1), c = id(k + 1, s), d = id(k + 1, s + 1); if (k & 1) I.push(a, b, d, a, d, c); else I.push(a, b, c, b, d, c); } }
  for (let k = 0, n = I.length; k < n; k++) I.push(I[k]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); return g;
}
