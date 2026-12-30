import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from '../../core/types'; import { uniform } from '../../core/uniform'; import { W } from '../weather/state';
import { CONE_KINDS, coneRadius, coneShape, sizeOf, type ConeKind, type Part } from './cone-shape'; import { paint } from './cone-paint';
export { CONE_KINDS, coneRadius, type ConeKind };
const { attribute, abs, clamp, dot, floor, fract, length, max, mix, normalMap, normalViewGeometry, faceDirection, positionLocal, positionView, sin, smoothstep, sqrt, step, texture, transformNormalToView, uv, vec3 } = TSL as any;

function geometry(parts: Part[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), pos: number[] = [], nor: number[] = [], tex: number[] = [], ao: number[] = [], idx: number[] = []; for (const p of parts) { const b = pos.length / 3; for (const v of p.pos) pos.push(v); for (const v of p.nor!) nor.push(v); for (const v of p.uv) tex.push(v); for (const v of p.ao) ao.push(v); for (const v of p.idx) idx.push(b + v); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setAttribute('shade', new THREE.Float32BufferAttribute(ao, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
const geos = new Map<string, THREE.BufferGeometry>();
 
export function coneGeometry(kind: ConeKind, seed = 0, lod = 0, tall = .75, piece: 1 | 2 = 2): THREE.BufferGeometry { const key = `${kind}|${seed}|${lod}|${tall}|${piece}`; let g = geos.get(key); if (!g) geos.set(key, g = geometry(coneShape({ kind, seed, lod, tall, piece }))); return g; }

const mats = new Map<string, THREE.MeshStandardNodeMaterial>(), skins = new Map<string, ReturnType<typeof paint>>(), dark = uniform(0);
const skin = (kind: ConeKind, firm: string, S: number) => { const key = `${kind}|${firm}|${S}`; let s = skins.get(key); if (!s) skins.set(key, s = paint(kind, firm, S)); return s; };
 
export function coneMaterial(ctx: Ctx, kind: ConeKind, firm = '', fine = 1): THREE.MeshStandardNodeMaterial {
  const key = `${kind}|${firm}|${fine}`; let m = mats.get(key); if (m) return m; const night = (ctx.u as any).night ?? dark, time = (ctx.u as any).time ?? dark, pics = skin(kind, firm, fine);
  const col = texture(pics.map, uv()), dat = texture(pics.data, uv()), wet = W.wet, P = positionLocal, shade = attribute('shade', 'float');
  m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }); m.name = `cone ${kind}`;
   
  const cell = floor(P.mul(150)), h1 = fract(sin(dot(cell, vec3(12.99, 78.23, 37.72))).mul(43758.55)), h2 = fract(h1.mul(91.7)), mid = vec3(h1, h2, fract(h1.mul(47.3))).mul(.4).add(.3);
  const rel = fract(P.mul(150)).sub(mid), bead = max(h2.mul(.14).add(.09).sub(length(rel).pow(2)), 0).mul(step(.62, h1)).mul(wet), on = smoothstep(0, .02, bead);
  const run = smoothstep(.93, 1, sin(P.x.mul(190).add(sin(P.y.mul(31)).mul(1.8)).add(P.z.mul(77))).mul(sin(P.z.mul(143).add(sin(P.y.mul(47)).mul(1.3))))).mul(smoothstep(.2, .8, sin(P.y.mul(26).add(time.mul(2.3)).add(P.x.mul(60))).mul(.5).add(.5))).mul(wet);
  const slope = dat.xy.mul(2).sub(1), up = sqrt(max(dot(slope, slope).oneMinus(), .05)), skinN = normalMap(vec3(dat.xy, up.mul(.5).add(.5)));
  m.normalNode = skinN.add(transformNormalToView(rel).mul(on).mul(.8)).normalize();       
  m.colorNode = col.rgb.mul(wet.mul(-.16).add(1)).mul(shade.mul(.45).add(.55)); m.aoNode = shade;
  m.roughnessNode = clamp(mix(dat.b, dat.b.mul(.3), wet).sub(run.mul(.2)).sub(on.mul(.25)), .05, 1); m.metalnessNode = dat.a.mul(.12);
   
  const toEye = positionView.normalize().negate(), aim = smoothstep(.8, .97, toEye.z), far = length(positionView), face = abs(dot(normalViewGeometry, toEye)).pow(.4), glint = fract(sin(dot(floor(P.mul(520)), vec3(41.3, 17.9, 63.1))).mul(9631.7)).mul(.7).add(.65);
  m.emissiveNode = col.rgb.mul(dat.a).mul(night).mul(aim).mul(face).mul(glint).mul(2.6).div(far.mul(far).mul(.0035).add(1));
  mats.set(key, m); return m;
}
let white: THREE.MeshStandardNodeMaterial | null = null;
const snowMaterial = () => { if (white) return white; const P = positionLocal, cell = floor(P.mul(900)), h = fract(sin(dot(cell, vec3(12.99, 78.23, 37.72))).mul(43758.55)); white = new THREE.MeshStandardNodeMaterial(); white.name = 'cone snow'; white.colorNode = vec3(.86, .89, .94).mul(h.mul(.07).add(.95)).mul(attribute('shade', 'float')); white.roughnessNode = mix(.92, .3, step(.985, h)); return white; };

interface Wish { kind?: ConeKind; seed?: number;   tall?: number; piece?: 1 | 2;   firm?: string; far?: number;   snow?: number }
const kindOf = (o: Wish) => o.kind ?? CONE_KINDS[Math.abs((o.seed ?? 0) * 7 + ((o.seed ?? 0) >> 3)) % CONE_KINDS.length];
 
export function cone(ctx: Ctx, o: Wish = {}): THREE.LOD {
  const seed = o.seed ?? 0, kind = kindOf(o), lod = new THREE.LOD(), m = coneMaterial(ctx, kind, o.firm), n = Math.abs(seed) % 3;
  for (const [q, from] of [[0, 0], [1, 5], [2, 28]]) { const mesh = new THREE.Mesh(coneGeometry(kind, n, q, o.tall ?? .75, o.piece ?? 2), m); mesh.name = `cone ${kind} ${q}`; mesh.castShadow = q < 2; mesh.receiveShadow = true;
    if (o.snow) { const s = coneShape({ kind, seed: n, lod: q, tall: o.tall, piece: o.piece, snow: o.snow }).filter(p => p.name === 'snow'); if (s.length) { const w = new THREE.Mesh(geometry(s), snowMaterial()); w.name = 'cone snow'; w.castShadow = w.receiveShadow = true; mesh.add(w); } } lod.addLevel(mesh, from); }
  lod.addLevel(new THREE.Object3D(), o.far ?? 260); lod.userData.kind = kind; return lod;
}
 
function covered(kind: ConeKind, seed: number, lod: number, tall: number, piece: 1 | 2): THREE.BufferGeometry {
  const key = `${kind}|${seed}|${lod}|${tall}|${piece}|covered`; let g = geos.get(key); if (g) return g; const top = sizeOf(tall).thick + .03; g = geometry(coneShape({ kind, seed, lod, tall, piece }).filter(p => p.name === 'foot' || p.name === 'body').map(p => { const idx: number[] = []; for (let i = 0; i < p.idx.length; i += 3) { const t = p.idx.slice(i, i + 3); if (t.every(v => p.pos[v * 3 + 1] < top)) idx.push(...t); } return { ...p, idx }; })); geos.set(key, g); return g;
}
 
export function coneStack(ctx: Ctx, count: number, o: Wish = {}): THREE.Group {
  const g = new THREE.Group(), tall = o.tall ?? .75, S = sizeOf(tall), rise = S.thick + .014; g.name = 'cones, stacked';
  for (let k = 0; k < count; k++) { const seed = (o.seed ?? 0) + k * 5, pick = kindOf({ ...o, seed }), kind = pick === 'squashed' || pick === 'taped' ? 'faded' : pick; let c = cone(ctx, { ...o, seed, kind }); if (k < count - 1) { c = new THREE.LOD(); for (const [q, from] of [[0, 0], [1, 5], [2, 28]]) { const m = new THREE.Mesh(covered(kind, Math.abs(seed) % 3, q, tall, o.piece ?? 2), coneMaterial(ctx, kind, o.firm)); m.castShadow = q < 2; m.receiveShadow = true; c.addLevel(m, from); } c.addLevel(new THREE.Object3D(), o.far ?? 260); }
    c.position.set(Math.sin(seed * 9.1) * .004, k * rise, Math.cos(seed * 5.3) * .004); c.rotation.y = Math.sin(seed * 3.7) * .14 + (seed % 4) * Math.PI / 2; g.add(c); } return g;
}
 
export function coneParts(ctx: Ctx, o: Wish & { lod?: number;   fine?: number } = {}): THREE.Group {
  const kind = kindOf(o), lod = o.lod ?? -1, fine = o.fine ?? 3, g = new THREE.Group(), m = coneMaterial(ctx, kind, o.firm, fine), s = skin(kind, o.firm ?? '', fine), all = coneShape({ kind, seed: Math.abs(o.seed ?? 0) % 3, lod, tall: o.tall, piece: o.piece, snow: o.snow, relief: s.relief }); g.name = `cone ${kind}`;
  for (const n of ['foot', 'body', 'sleeve', 'tape', 'snow'] as const) for (const p of all) if (p.name === n) { const mesh = new THREE.Mesh(geometry([p]), n === 'snow' ? snowMaterial() : m); mesh.name = n; mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); }
  return g;
}
 
export function layCone(o: THREE.LOD, roll = 0, tall = .75) {
  const S = sizeOf(tall), top = S.thick - .006, tilt = Math.PI / 2 + Math.atan((S.half - S.lip) / (S.tall - top)); for (const l of o.levels) { l.object.rotation.set(0, roll, -tilt, 'YZX'); l.object.position.set(0, S.half * Math.sin(tilt) - top * Math.cos(tilt), 0); } return o;
}
