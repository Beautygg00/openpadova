import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from './types'; import { uniform } from './uniform'; import { FINE, ROOM } from './things'; import { T } from './tile';
const { abs, attribute, clamp, cos, dot, float, floor, fract, ivec2, length, log, max, mix, mod, modelWorldMatrix, positionLocal, positionWorld, select, sin, smoothstep, textureLoad, vec2, vec3, vec4 } = TSL as any; type N = any;
  const REACH = 1000, DOOR = 12;
export const ORDERS = ['middle', 'age', 'kind', 'maker', 'made'] as const; export type Order = typeof ORDERS[number];
type Kind = 'ground' | 'bridges' | 'stone' | 'ornament' | 'shops' | 'things' | 'trees' | 'cars' | 'people'; interface Sort { kind: Kind;   high: number;   made: number }
const SORTS: [RegExp, Sort][] = ([[/^(ground|ground-near|far|sky|water)$/, 'ground', 0, 13], [/^(bridges|rail)$/, 'bridges', 45, 20], [/^(motorway|freeway)$/, 'bridges', 45, 14], [/^blocks$/, 'stone', 110, 14], [/^buildings$/, 'stone', 110, 11], [/^landmarks$/, 'stone', 140, 60], [/^homes$/, 'stone', 80, 13.5], [/^tenements$/, 'stone', 110, 18], [/^yards|^yard fences/, 'things', 8, 17], [/^ornament$/, 'ornament', 25, 90], [/^skyline/, 'ornament', 60, 280], [/^shops$/, 'shops', 18, 13.4], [/^furniture$|^blinking/, 'things', 9, 12], [/^(wear|tags|fuel)$/, 'things', 3, 12.5], [/^parked|^in reach/, 'things', 5, 10.4], [/^cranes$/, 'stone', 140, 281], [/^trees$/, 'trees', 16, 37], [/^(cars|wheels|vehicles|buses)$/, 'cars', 12, 12.7], [/^people$|^leads$/, 'people', 6, 16], [/^life/, 'people', 8, 47]] as [RegExp, Kind, number, number][]).map(([r, kind, high, made]) => [r, { kind, high, made }]);
const KINDS: Kind[] = ['ground', 'bridges', 'stone', 'ornament', 'shops', 'things', 'trees', 'cars', 'people'], MAKERS = [...new Set(SORTS.map(s => s[1].made))].sort((a, b) => a - b);
  const FALL = .07;
  const ANCHOR = ['i0', 'iA', 'at', 'ra', 'h0'];
  const LAST = /^(rider|player|rain|splashes|steam)$/, OVER = .985;
function when(o: Order, s: Sort): [number, number] {
  const k = KINDS.indexOf(s.kind), after = [0, .03, .04, .075, .1, .14, .18, .22, .26][k]; if (o === 'middle') return s.kind === 'ground' ? [0, .5] : [.03 + after * .5, .78];
  if (o === 'age') return s.kind === 'ground' ? [0, .06] : s.kind === 'bridges' ? [.3, .2] : k <= 4 ? [after, .62] : [.8 + (k - 5) * .04, .06]; if (o === 'kind') return [[0, .1], [.08, .08], [.12, .4], [.15, .4], [.18, .4], [.62, .1], [.72, .08], [.8, .08], [.88, .08]][k] as [number, number];
  const at = o === 'maker' ? MAKERS.indexOf(s.made) / MAKERS.length : Math.sqrt((s.made - MAKERS[0]) / (MAKERS.at(-1)! - MAKERS[0])) * .88; return [at, o === 'maker' ? .9 / MAKERS.length : .1];
}
  const BY: Record<Order, [number, number, number]> = { middle: [0, .97, .03], age: [.94, 0, .06], kind: [0, .7, .3], maker: [0, .6, .4], made: [0, .6, .4] };
  const PAPER = 1.6, ROAD = .2, HATCH = .24, INK = .01;
export function rewind(ctx: Ctx) {
  const B = ctx.u.built, by = uniform(new THREE.Vector3()), ink = uniform(new THREE.Vector4(PAPER, ROAD, HATCH, INK)), mid = uniform(new THREE.Vector2()), scene = ctx.scene as THREE.Object3D, SIZE = 2048, map = new THREE.DataTexture(new Uint8Array(SIZE * SIZE * 4), SIZE, SIZE); let order: Order = 'middle', stale = false, sent = 0;
  const sorts = new WeakMap<THREE.Object3D, Sort | null>(), sortOf = (o: THREE.Object3D): Sort | null => { let s = sorts.get(o); if (s !== undefined) return s; let name = '', q: THREE.Object3D | null = o; for (; q; q = q.parent) { if (q.userData.feature) { name = q.userData.feature; break; } if (q.parent === scene) { name = q.name; break; } } if (!q) return null;   s = SORTS.find(([r]) => r.test(name))?.[1] ?? null; sorts.set(o, s); return s; };
    const far = (p: N): N => clamp(log(length(p.sub(mid)).div(DOOR).add(1)).div(Math.log(REACH / DOOR + 1)), 0, 1);
  const windows = new Map<Sort, THREE.Vector3>(), pick = (o: Order) => { order = ORDERS.includes(o) ? o : 'middle'; by.value.set(...BY[order]); windows.clear(); }, NEVER = new THREE.Vector3(-1, 0, 0), C = new THREE.Vector3();
  const win = (s: Sort | null) => { if (!s) return NEVER; let w = windows.get(s); if (!w) { const [a, b] = when(order, s); windows.set(s, w = new THREE.Vector3(a, b, s.high)); } return w; };
    const span = (): N => (TSL as any).uniform(new THREE.Vector3()).onObjectUpdate(({ object }: any, u: any) => u.value.copy(win(sortOf(object)))), centre = (): N => (TSL as any).uniform(new THREE.Vector3()).onObjectUpdate(({ object }: any, u: any) => { const b = object.geometry.boundingBox ?? (object.geometry.computeBoundingBox(), object.geometry.boundingBox); return u.value.copy(b.getCenter(C)).applyMatrix4(object.matrixWorld); });
  const place = (p: N): N => vec3(.9, far(p.xz), fract(sin(dot(floor(p.xz.mul(2)), vec2(12.9898, 78.233))).mul(43758.5453)));
  const P = THREE.NodeMaterial.prototype as any, position = P.setupPosition, output = P.setupOutput;
  P.setupPosition = function (b: any) {
    const r = position.call(this, b), o = b.object, s = o && sortOf(o); if (!s || !s.high) return r; const g = b.geometry, W = span(), a = ANCHOR.find(k => g.hasAttribute(k)); let thing: N;
    if (g.hasAttribute('thing')) { const q = attribute('thing', 'vec4'), m = q.xy.mul(65535 / FINE).sub(ROOM); thing = vec3(q.z, far(modelWorldMatrix.mul(vec4(m.x, 0, m.y, 1)).xz), q.w); }
    else if (s.kind === 'ornament') {   const A = a ? attribute(a, 'vec4') : modelWorldMatrix.mul(vec4(positionLocal, 1)), q = a ? A.xz.sub(vec2(sin(A.w).negate(), cos(A.w)).mul(.8)) : A.xz, c = ivec2(mod(floor(q), SIZE)), m = textureLoad(map, c).mul(255).add(.5).floor(); thing = select(mod(m.a, 4).greaterThan(.5), vec3(m.z.div(255), far(floor(q).add(m.xy).sub(127.5)), m.a.div(255)), place(a ? A : centre())); }
    else if (a) thing = place(modelWorldMatrix.mul(vec4(attribute(a, 'vec4').xyz, 1)).xyz); else if (o.isInstancedMesh) thing = place(modelWorldMatrix.mul(vec4(positionLocal, 1)).xyz).mul(vec3(1, 1, 0)); else thing = place(centre());
    const t: N = clamp(B.sub(W.x.add(W.y.mul(dot(thing, by))).mul(1 - FALL)).div(FALL), 0, 1).toVar(), fall = float(1).sub(t.div(.82).pow(2)), hop = sin(t.sub(.82).div(.18).mul(Math.PI)).mul(.018);
    positionLocal.assign(select(t.lessThanEqual(0), vec3(0, -1e5, 0), positionLocal.add(vec3(0, select(t.lessThan(.82), fall, hop).mul(W.z), 0)))); return r;
  };
    const inside = (p: N): N => { const c = floor(p), f = p.sub(c), w = [f.oneMinus().pow(2).mul(.5), float(.75).sub(f.sub(.5).pow(2)), f.pow(2).mul(.5)]; let sum: N = float(0); for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) sum = sum.add(mod(textureLoad(map, ivec2(mod(c.add(vec2(x - 1, z - 1)), SIZE))).a.mul(255).add(.5).floor(), 4).greaterThan(1.5).select(1, 0).mul(w[x].x).mul(w[z].y)); return sum; };
  P.setupOutput = function (b: any, node: any) {
    const out = output.call(this, b, node), o = b.object, s = o && sortOf(o); if (!s || s.kind !== 'ground' || this.isShadowPassMaterial) return out; const W = span(), g = b.geometry, sky = o.name === 'sky', d = sky ? float(1) : far(positionWorld.xz);
      const cls = g.hasAttribute('cls') ? attribute('cls', 'vec4').x.mul(g.getAttribute('cls').normalized ? 255 : 1).add(.5).floor() : null; let plan: N = ink.x;
    if (cls) { plan = select(cls.lessThan(.5).or(cls.equal(9)), ink.y, select(cls.greaterThan(10.5), ink.w, plan));
      const p = positionWorld.xz, h = inside(p), l = length(p.sub(mid)), thin = clamp(l.mul(.0016), .08, .3), hatch = smoothstep(.72, .8, abs(fract(p.x.add(p.y).div(2.2)).sub(.5)).mul(2)), near = smoothstep(260, 120, l); plan = mix(plan, mix(ink.x.mul(.45), mix(ink.x.mul(.75), ink.z, hatch), near), smoothstep(.5, .6, h)); plan = mix(plan, ink.w, smoothstep(thin.add(.1), thin, abs(h.sub(.5))).mul(smoothstep(700, 250, l))); }
    return vec4(mix(vec3(plan), out.rgb, smoothstep(0, 1, clamp(B.sub(W.x.add(W.y.mul(d)).mul(.88)).div(.12), 0, 1))), out.a);
  };
  ctx.on('tile', (t: any) => { const m: Uint8Array | undefined = t.built?.things; if (!m) return; const D = map.image.data as Uint8Array, x = ((t.i * T) % SIZE + SIZE) % SIZE, z = ((t.j * T) % SIZE + SIZE) % SIZE; for (let j = 0; j < T; j++) D.set(m.subarray(j * T * 4, (j + 1) * T * 4), ((z + j) * SIZE + x) * 4); stale = true; });
  ctx.on('look', () => { if (!whole) hide(); });   const hid: THREE.Object3D[] = [], hide = () => { for (const o of scene.children) if (o.visible && LAST.test(o.name)) { o.visible = false; if (!hid.includes(o)) hid.push(o); } }; let whole = true;
  let run = 0, secs = 30; const play = (s = secs) => { secs = s; run = 1; B.value = 0; stand(); },   stand = () => { const p = ctx.cameraman ? ctx.camera.position : ctx.ride; mid.value.set(p.x, p.z); }; pick(ctx.params.get('order') as Order); const ask = ctx.params.get('built') ?? ''; B.value = 1; if (/^play/.test(ask)) { secs = Number(ask.split(':')[1]) || 30; ctx.on('ready', () => play()); B.value = 0; } else if (ask !== '' && Number.isFinite(Number(ask))) B.value = Math.max(0, Math.min(1, Number(ask)));
  addEventListener('keydown', e => { if (e.code === 'KeyB' && !e.repeat) play(); });
    const frame = (dt: number) => { const u = (ctx as any).unseen; if (u) u.on = B.value >= 1;   if (stale && ctx.time - sent > .5 || stale && !sent) { sent = ctx.time || 1e-3; stale = false; map.needsUpdate = true; } if (!run) stand(); else { B.value = Math.min(1, B.value + dt / secs); if (B.value >= 1) run = 0; }
    const over = B.value >= OVER; if (over !== whole) { whole = over; ctx.ui.style.transition = 'opacity .6s'; ctx.ui.style.opacity = over ? '1' : '0'; } if (over && hid.length) { for (const o of hid) o.visible = true; hid.length = 0; } };
  return { order: pick, play, orders: ORDERS, frame, get now() { return order; }, ink };
}
