import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import { type Mask, pull } from './shared'; import { Heap, read, table, type Run } from './heap'; import { taken } from '../../core/taken'; import { looks } from './looks'; import { bands, hue } from '../../core/windows'; import { beacons } from './beacons'; import { T } from '../../core/tile';
const { Fn, attribute, varyingProperty, vec2, vec3, vec4, float, positionLocal, cameraPosition, mix, max, min, abs, smoothstep, fract, floor, fwidth, select, pow, cos, sin, step, dot, transformNormalToView, positionWorld, normalize, length, mod } = TSL as any;
export const FLAT = 0, GABLE = 1, HIP = 2, MANSARD = 3, SPIRE = 4;
const REACH = 26, LOT = 16;
const STACK = { gap: 13.5, thick: 1.15, deep: .34, high: 1.7, reach: 3600 };
class List { at: Float32Array; size: Float32Array; wall: Uint8Array; roof: Uint8Array; win: Uint8Array; n = 0; runs: Run[] = []; private r: Run | null = null;
  constructor(most: number) { this.at = new Float32Array(most * 4); this.size = new Float32Array(most * 4); this.wall = new Uint8Array(most * 4); this.roof = new Uint8Array(most * 4); this.win = new Uint8Array(most * 4); }
  begin(i: number, j: number) { this.r = { from: this.n, n: 0, i, j, x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9, lo: 1e9, top: -1e9 }; }
  add(x: number, y: number, z: number, yaw: number, w: number, d: number, eave: number, form: number, rise: number) { const o = this.n++ * 4, r = this.r!, R = Math.hypot(w, d) / 2; this.at.set([x, y, z, yaw], o); this.size.set([w, d, eave, form * 256 + rise], o); r.n++; r.x0 = Math.min(r.x0, x - R); r.x1 = Math.max(r.x1, x + R); r.z0 = Math.min(r.z0, z - R); r.z1 = Math.max(r.z1, z + R); r.lo = Math.min(r.lo, y); r.top = Math.max(r.top, y + eave + rise); return o; }
  end() { if (this.r!.n) this.runs.push(this.r!); }
  heap(u: any, mask: Mask, share: ((d: number) => number) | null, reach?: number) { const mat = material({ at: table(this.at), size: table(this.size), wall: table(this.wall), roof: table(this.roof), win: table(this.win) }, u); return new Heap(solid(), mat, this.runs, Math.max(this.n, 1), mask, share, reach); }
}
export function boxes(things: any, mask: Mask, u: any) {
  const a = things.a, { walls, roofs } = things.meta, all = a.x.length, L = new List(Math.max(all, 1)), tops: number[][] = [], stacks: [number, number, number, number, number, number, number, number][] = [], stackRuns: [number, number, number][] = [];
  for (let r = 0, k = 0; r < a.run.length; r += 4) {
    const [i, j, n, far] = a.run.subarray(r, r + 4), first = stacks.length; L.begin(far ? -999 : i, far ? -999 : j);
    for (const end = k + n; k < end; k++) {
      const x = i * T + a.x[k] / 25, z = j * T + a.z[k] / 25; if (!far && taken(x, z)) continue; const y = a.y[k] / 10, w = a.w[k] / 10, d = a.d[k] / 10, eave = a.eave[k] / 10, rise = a.rise[k] / 5, yaw = a.yaw[k] / 65535 * Math.PI, form = a.form[k], kind = a.kind[k], id = a.seed[k] + (a.w[k] & 7) * 256, o = L.add(x, y, z, yaw, w, d, eave, form, rise);
      looks(kind, a.mat[k], form, a.seed[k] * 977 + i * 31 + j, a.wall[k] < 255 || a.roof[k] < 255 ? { wall: walls[a.wall[k]], roof: roofs[a.roof[k]], glass: a.glass[k] / 15 } : null, L.wall, L.roof, L.win, o); if (form === SPIRE) L.roof.set(L.wall.subarray(o, o + 3), o);
      if (eave + rise > 45) tops.push([x, y, z, w, d, eave + rise, yaw]);
      if ((kind < 2 || kind === 4) && a.mat[k] < 4 && (form === GABLE || form === HIP || form === MANSARD) && w > 9 && d > 6 && d < 24 && !far) { const n = Math.max(1, Math.round(w / STACK.gap)), c = Math.cos(yaw), s = Math.sin(yaw), g = w / n; for (let q = 0; q <= n; q++) { if (n > 1 && q === n && id & 1) continue;   const t = Math.max(-w / 2 + .7, Math.min(w / 2 - .7, q * g - w / 2)); stacks.push([x + t * c, y + eave + rise * .55, z + t * s, yaw, STACK.thick, Math.max(1.6, d * STACK.deep), rise * .45 + STACK.high, o]); } }
    }
    L.end(); if (stacks.length > first) stackRuns.push([i, j, first]);
  }
  const S = new List(stacks.length || 1); stackRuns.forEach(([i, j, from], r) => { const to = stackRuns[r + 1]?.[2] ?? stacks.length; S.begin(i, j); for (let q = from; q < to; q++) { const [x, y, z, yaw, w, d, h, src] = stacks[q], o = S.add(x, y, z, yaw, w, d, h, FLAT, 0); for (let c = 0; c < 3; c++) S.wall[o + c] = L.wall[src + c] * .86; S.wall[o + 3] = 0; S.roof.set([138, 104, 78, 0], o);   S.win.set([255, 255, 0, 0], o); } S.end(); });
  const heap = L.heap(u, mask, d => d < 4000 ? 1 : d < 7000 ? .72 : .5), cans = S.heap(u, mask, d => d < 1800 ? 1 : .999, STACK.reach); heap.mesh.name = 'far buildings'; cans.mesh.name = 'far chimneys'; return { heap, cans, count: L.n, stacks: S.n, lights: beacons(tops, u) };
}
function solid() {
  const P: number[] = [], F: number[] = [], I: number[] = [], quad = (v: number[][], f: number[]) => { const o = P.length / 3; for (const p of v) { P.push(...p); F.push(...f); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }, h = .5;
  quad([[h, 0, -h], [h, 1, -h], [h, 1, h], [h, 0, h]], [1, 1, 0]); quad([[-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h]], [2, 1, 0]);
  for (const s of [1, -1]) { quad([[s * h, 1, -h], [s * h, 2, -h], [s * h, 2, h], [s * h, 1, h]], [1, s, 1]); quad([[-h, 1, s * h], [h, 1, s * h], [h, 2, s * h], [-h, 2, s * h]], [2, s, 1]); }
  quad([[-h, 2, -h], [-h, 2, h], [h, 2, h], [h, 2, -h]], [3, 1, 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('face', new THREE.BufferAttribute(new Float32Array(F), 3)); g.setIndex(I); return g;
}
const stripe = Fn(([x, duty, w]: any[]) => { const a = x.sub(w.mul(.5)), b = x.add(w.mul(.5)), I = (q: any) => floor(q).mul(duty).add(min(fract(q), duty)); return I(b).sub(I(a)).div(w); });
function material(t: Record<'at' | 'size' | 'wall' | 'roof' | 'win', THREE.Texture>, u: any) {
  const mat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, metalness: 0 });
  const vN = varyingProperty('vec3', 'vBoxN'), vA = varyingProperty('vec4', 'vBoxA'), vW = varyingProperty('vec4', 'vBoxW'), vR = varyingProperty('vec4', 'vBoxR'), vO = varyingProperty('vec4', 'vBoxO'), vF = varyingProperty('vec4', 'vBoxF');
  mat.positionNode = Fn(() => {
    const A = read(t.at).toVar(), S = read(t.size).toVar(), WALL = read(t.wall).toVar(), ROOF = read(t.roof).toVar(), WIN = read(t.win).toVar(), form = floor(S.w.div(256)).toVar(), rise = mod(S.w, 256).toVar(), c = cos(A.w), s = sin(A.w), e = cameraPosition.sub(A.xyz), l = positionLocal, face = attribute('face', 'vec3'), isEnd = face.x.lessThan(1.5), isTop = face.x.greaterThan(2.5), slope = face.z.greaterThan(.5);
    const is = (k: number) => form.sub(k).abs().lessThan(.5), half = S.xy.mul(.5),   inset = select(is(GABLE), vec2(0, half.y), select(is(HIP), vec2(min(half.y.mul(.95), half.x), half.y), select(is(MANSARD), min(vec2(rise.mul(.55).add(.4)), half.mul(.8)), select(is(SPIRE), half, vec2(0))))).toVar(), up = step(1.5, l.y);
    const turn = select(slope, vec2(1), vec2(step(0, e.x.mul(c).add(e.z.mul(s))), step(0, e.z.mul(c).sub(e.x.mul(s)))).mul(2).sub(1)).toVar(), x = l.x.mul(2).mul(half.x.sub(inset.x.mul(up))).mul(turn.x), z = l.z.mul(2).mul(half.y.sub(inset.y.mul(up))).mul(turn.y), y = min(l.y, 1).mul(S.z).add(up.mul(rise));
    const lean = select(isEnd, inset.x, inset.y), run = max(length(vec2(lean, rise)), .01), flatN = select(slope, rise.div(run), float(1)), upN = select(slope, lean.div(run), float(0)), nx = select(isEnd, flatN.mul(face.y).mul(turn.x), float(0)), nz = select(isEnd.or(isTop), float(0), flatN.mul(face.y).mul(turn.y)), ny = select(isTop, float(1), upN); vN.assign(vec3(nx.mul(c).sub(nz.mul(s)), ny, nx.mul(s).add(nz.mul(c))));
    const len = select(isEnd, S.y, S.x), wall = slope.not().or(isEnd.and(is(GABLE))), pitch = WIN.x.mul(12), bays = max(floor(len.div(pitch).add(.5)), 1), front = select(isEnd, step(S.x, S.y.mul(1.25)), float(1));
    vA.assign(vec4(select(isTop, x.add(half.x), select(isEnd, z, x).add(len.mul(.5))), select(isTop, z.add(half.y), select(wall, S.z.sub(y), up.mul(run))), select(wall, float(0), float(1)), y)); vF.assign(vec4(bays.div(len), WIN.y.mul(8), len, select(wall, front, select(isTop, S.y, run)))); vO.assign(vec4(WIN.zw, select(isTop, float(1), float(0)), S.x.mul(S.y))); vW.assign(vec4(pow(WALL.xyz, vec3(2.2)), WALL.w)); vR.assign(vec4(pow(ROOF.xyz, vec3(2.2)), ROOF.w));
    return pull(vec3(A.x.add(x.mul(c)).sub(z.mul(s)), A.y.add(y), A.z.add(x.mul(s)).add(z.mul(c))));
  })();
  mat.normalNode = transformNormalToView(normalize(vN));
  const uv = vA.xy, isRoof = step(.5, vA.z), fw = max(fwidth(uv), 1e-3), seed = vR.w, glassy = vW.w;
  const bu = uv.x.mul(vF.x), row = uv.y.sub(.7).div(vF.y), fu = fw.x.mul(vF.x), fv = fw.y.div(vF.y), side = max(mix(float(.16), 1, vF.w), step(.01, glassy)), cu = stripe(bu.sub(vO.x.oneMinus().mul(.5)), vO.x, fu), cv = stripe(row.sub(vO.y.oneMinus().mul(.35)), vO.y, fv), inside = smoothstep(.2, .7, uv.y).mul(smoothstep(.2, 1.4, vA.w)), glass = cu.mul(cv).mul(inside).mul(side).toVar('farGlass');
  const cell = vec2(floor(bu), floor(row)), rnd = fract(sin(dot(cell, vec2(12.99, 78.23)).add(seed.mul(371.7))).mul(43758.55)), sharp = smoothstep(.9, .35, max(fu, fv));
  const streak = fract(sin(floor(uv.x.div(1.7)).mul(12.7).add(seed.mul(57))).mul(4375.5)), foot = smoothstep(-1, 8, vA.w).mul(.36).add(.64), lip = smoothstep(.0, .06, uv.y).mul(smoothstep(.6, .4, uv.y)).mul(smoothstep(1.2, .4, fw.y)), wallC = vW.xyz.mul(foot).mul(mix(1, .8, lip)).mul(mix(.9, 1, vF.w)).mul(mix(float(1), streak.mul(.2).add(.9), smoothstep(2.4, .8, fw.x)));
  const D = normalize(positionWorld.sub(cameraPosition)), out = dot(D, vN).abs().max(.14), away = float(REACH).div(out), along3 = vec3(vN.z.negate(), 0, vN.x), along = dot(positionWorld, along3).add(dot(D, along3).mul(away)).div(LOT), up = vA.w.add(D.y.mul(away)), row2 = (k: any) => fract(sin(dot(vec2(floor(along.add(k)), floor(seed.mul(97))), vec2(41.7, 289.3))).mul(9341.7));
  const own2 = row2(0), line = own2.mul(own2).mul(22).add(12), soft = away.mul(.02).add(fw.y.mul(1.5)).add(1.5), low = smoothstep(line.add(soft), line.sub(soft), up).mul(.75).add(smoothstep(60, 0, up).mul(.25)), across = mix(float(1.28), row2(17).mul(.4).add(.3), low), pane = mix(vec3(.04, .045, .05), vec3(.15, .19, .21), glassy).mul(mix(float(1), rnd.mul(1.1).add(.45), sharp)).mul(mix(float(1), across, glassy));
  const edge = min(min(uv.x, vF.z.sub(uv.x)), min(uv.y, vF.w.sub(uv.y))), rim = smoothstep(.45, .3, edge).mul(smoothstep(1.3, .5, max(fw.x, fw.y))), spots = smoothstep(4, 1.6, max(fw.x, fw.y)), patch = fract(sin(dot(floor(uv.div(vec2(4.3, 2.6))), vec2(41.3, 289.1)).add(seed.mul(91))).mul(9341.7));
  const flatC = vR.xyz.mul(mix(float(1), patch.mul(.3).add(.85), spots)).mul(mix(float(1), select(patch.greaterThan(.9), float(.5), select(patch.lessThan(.06), float(1.5), float(1))), spots.mul(smoothstep(180, 500, vO.w)))).mul(mix(1, .8, rim)), moss = smoothstep(.2, -.6, vN.z.negate()).mul(0).add(smoothstep(.1, .55, vN.z.negate())).mul(smoothstep(.75, .1, uv.y.div(max(vF.w, .1)))).mul(.35), ridge = smoothstep(.45, .15, vF.w.sub(uv.y)).mul(smoothstep(1.4, .4, fw.y)), slate = mix(vR.xyz.mul(mix(float(1), patch.mul(.24).add(.88), spots)), vec3(.075, .085, .04), moss).mul(ridge.mul(.45).add(1));
  mat.colorNode = mix(mix(wallC, pane, glass), select(vO.z.greaterThan(.5), flatC, slate), isRoof);
  mat.roughnessNode = mix(mix(float(.9), mix(float(.3), .16, glassy), glass), select(vO.z.greaterThan(.5), float(.92), float(.62)), isRoof);
  mat.metalnessNode = glass.mul(glassy).mul(.8).mul(isRoof.oneMinus());
  if (u.night) {
    const home = step(glassy, .01), own = fract(seed.mul(29.3)), run = mix(floor(own.mul(5)).add(3), 1, home), some = mix(own.mul(own).mul(.42).add(.12), own.mul(.22).add(.3), home), wide = floor(bu.div(run).add(fract(cell.y.mul(.618)))), rm = fract(sin(dot(vec2(wide, cell.y), vec2(12.99, 78.23)).add(seed.mul(371.7))).mul(43758.55)), lit = mix(bands(bu, row, fu, fv, run, seed).mul(some), step(some.oneMinus(), rm).mul(rnd.mul(.7).add(.65)), sharp);
    mat.emissiveNode = hue(seed, home, rnd).mul(glass).mul(lit).mul(isRoof.oneMinus()).mul(u.night).mul(mix(2.2, 3.6, home));
  }
  return mat;
}
