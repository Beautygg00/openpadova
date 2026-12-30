import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import { thin } from '../../core/thin'; import { loadPacked } from '../../core/pack'; import { bitmap, lean } from '../../core/image'; import { W } from '../weather/state';
const { Fn, If, attribute, cameraViewMatrix, cos, cross, dot, faceDirection, float, fract, int, ivec2, max, min, mix, normalize, normalWorld, diffuseColor, positionView, positionWorld, screenCoordinate, select, sin, smoothstep, texture, textureLoad, varyingProperty, vec2, vec3, vec4, vertexIndex } = TSL as any;
 
export const MAX = 720, TEX = 14;   export const NYLON = 0, WOOL = 1, FLEECE = 2, RUBBER = 3;   export const TEXT = 2, CALL = 4, PHOTO = 8, BAG = 16, PACK = 32, HAT = 64, SCARF = 128, TIPS = 256;
  export const LID = 512, VEST = 1024, STRIPES = 2048, GLOVES = 4096, SMALL = 8192;   export const COAT = 32768;   export const OPEN = 262144;
export interface Clip { start: number; n: number; dist: number; time: number }
export interface Rig { row: number; bones: number; cols: number; clips: Record<string, Clip>; joints: number[][]; names: string[] }
export interface Figure { name: string; rig: Rig; rigName: string; hat: boolean; coat: boolean; own: any; lod: number[][] }
const LOD = [{ tris: 7680, bones: 4 }, { tris: 1600, bones: 2 }, { tris: 340, bones: 1 },   { tris: 460, bones: 4 }, { tris: 130, bones: 2 },   { tris: 3900, bones: 4 }, { tris: 1090, bones: 2 }, { tris: 170, bones: 1 },   { tris: 1200, bones: 4 }], COATS = 5, SMALLS = 8,   CAP = 720, WORN = 2000;
export class Herd {
  group = new THREE.Group(); table = new Float32Array(MAX * TEX * 4); figures: Record<string, Figure> = {}; rigs: Record<string, Rig> = {}; private tab: THREE.DataTexture; private lists: { a: THREE.InstancedBufferAttribute; g: THREE.InstancedBufferGeometry; n: number; mesh: THREE.Mesh }[] = []; private move!: Int16Array; private off: Record<string, number> = {}; near = 13; mid = 46; shown = LOD.map(() => 0);
  constructor() { this.tab = data(this.table, TEX, MAX, THREE.RGBAFormat, THREE.FloatType); this.group.name = 'people'; }
  async load(base: string, small: boolean) {
    const img = async (n: string, srgb: boolean) => { let b = await bitmap(base + n); if (small && !lean.on) { const q = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: b.width / 2, resizeHeight: b.height / 2, resizeQuality: 'high' }); b.close(); b = q; } const t = new THREE.Texture(b as any); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
    const [{ meta, a }, colour, detail, mask, folds, trim] = await Promise.all([loadPacked(base + 'crowd.bin'), img('colour.webp', true), img('detail.webp', false), img('mask.webp', false), img('coats.webp', false), img('coatmask.webp', false)]);
    for (const [n, r] of Object.entries<any>(meta.rigs)) { const clips: Record<string, Clip> = {}; for (const [k, c] of Object.entries<any>(r.clips)) clips[k] = { start: c[0], n: c[1], dist: c[2], time: c[3] }; this.rigs[n] = { ...r, clips }; }
    for (const [n, f] of Object.entries<any>(meta.figures)) this.figures[n] = { name: n, rigName: f.rig, rig: this.rigs[f.rig], hat: !!f.hat, coat: !!f.coat, own: meta.own[n] ?? {}, lod: [] }; for (const t of meta.table) this.figures[t[0]].lod[t[1]] = t;
     
    const nv = a.part.length, step = (b: any, k: number, n: number, m: number) => { const o = new Float32Array(n); for (let v = 0, q = 0; v < n; v++) { const z = b[k * 2 * n + v] | b[(k * 2 + 1) * n + v] << 8; q += z >> 1 ^ -(z & 1); o[v] = q / m; } return o; }, P = [0, 1, 2].map(k => step(a.pos, k, nv, 8191)), U = [0, 1].map(k => step(a.uv, k, nv, 16383)), W = 2048, V = new Float32Array(W * Math.ceil(nv * 3 / W) * 4), nn = [0, 0, 0];
    for (const [, , v0, n, , , lx, ly, lz, sx, sy, sz] of meta.table) for (let v = v0; v < v0 + n; v++) {
      const o = v * 12, b = v * 4; V[o] = lx + P[0][v] * sx; V[o + 1] = ly + P[1][v] * sy; V[o + 2] = lz + P[2][v] * sz; V[o + 3] = a.bone[b] + a.bone[b + 1] * 64 + a.bone[b + 2] * 4096 + a.bone[b + 3] * 262144;
      let x = a.nor[v * 2] / 127, y = a.nor[v * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = t; } const l = Math.hypot(x, y, z) || 1; nn[0] = x / l; nn[1] = y / l; nn[2] = z / l;
      V[o + 4] = nn[0]; V[o + 5] = nn[1]; V[o + 6] = nn[2]; V[o + 7] = a.band[v] / 8 + 64 * a.cover[v]; V[o + 8] = U[0][v]; V[o + 9] = U[1][v]; V[o + 10] = a.wgt[b] + a.wgt[b + 1] * 256 + a.wgt[b + 2] * 65536; V[o + 11] = a.part[v] + 16 * a.mix[v] + 4096 * a.vest[v];
    }
    const ni = a.idx.length / 2, I = new Float32Array(W * Math.ceil(ni / W)); for (const t of meta.table) for (let k = t[4], top = 0; k < t[4] + t[5]; k++) { const i = top - (a.idx[k] | a.idx[ni + k] << 8); I[k] = i; if (i === top) top++; } const verts = data(V, W, V.length / 4 / W, THREE.RGBAFormat, THREE.FloatType), index = data(I, W, I.length / W, THREE.RedFormat, THREE.FloatType);
     
    const cols = Math.max(...Object.values(this.rigs).map(r => r.cols)), H = meta.rows * 3, B = new Uint16Array(cols * H * 4), hf = THREE.DataUtils.toHalfFloat; this.move = a.move; let o = 0;
    for (const [name, r] of Object.entries(this.rigs)) {
      this.off[name] = o; const m = a.move as Int16Array; for (let k = o; k < o + r.bones * 7 * r.cols; k += r.cols) for (let c = 1; c < r.cols; c++) m[k + c] = m[k + c - 1] + m[k + c];  
      for (let b = 0; b < r.bones; b++) for (let c = 0; c < r.cols; c++) {
        const k = o + b * 7 * r.cols + c, C = r.cols; let x = m[k], y = m[k + C], z = m[k + 2 * C], w = m[k + 3 * C]; const l = Math.hypot(x, y, z, w) || 1; x /= l; y /= l; z /= l; w /= l; const tx = m[k + 4 * C] * 4 / 32767, ty = m[k + 5 * C] * 4 / 32767, tz = m[k + 6 * C] * 4 / 32767, p = ((r.row + b) * 3 * cols + c) * 4, s = cols * 4;
        B[p] = hf(1 - 2 * (y * y + z * z)); B[p + 1] = hf(2 * (x * y - z * w)); B[p + 2] = hf(2 * (x * z + y * w)); B[p + 3] = hf(tx); B[p + s] = hf(2 * (x * y + z * w)); B[p + s + 1] = hf(1 - 2 * (x * x + z * z)); B[p + s + 2] = hf(2 * (y * z - x * w)); B[p + s + 3] = hf(ty); B[p + 2 * s] = hf(2 * (x * z - y * w)); B[p + 2 * s + 1] = hf(2 * (y * z + x * w)); B[p + 2 * s + 2] = hf(1 - 2 * (x * x + y * y)); B[p + 2 * s + 3] = hf(tz);
      } o += r.bones * 7 * r.cols;
    }
    const bones = data(B, cols, H, THREE.RGBAFormat, THREE.HalfFloatType); bones.minFilter = bones.magFilter = THREE.LinearFilter; const T = { verts, index, bones, cols, H, tab: this.tab, colour, detail, mask, folds, trim }, made: Record<string, THREE.MeshStandardNodeMaterial> = {};
    LOD.forEach((L, k) => {
      const g = new THREE.InstancedBufferGeometry(), n = L.tris * 3, ix = new Uint16Array(n); for (let q = 0; q < n; q++) ix[q] = q; g.setIndex(new THREE.BufferAttribute(ix, 1)); const at = new THREE.InstancedBufferAttribute(new Float32Array((k < COATS ? CAP : WORN) * 4), 4); at.setUsage(THREE.StreamDrawUsage); g.setAttribute('who', at);
       
      g.setAttribute('position', new THREE.InstancedBufferAttribute(new Float32Array((k < COATS ? CAP : WORN) * 3), 3)); g.instanceCount = 0; const mesh = new THREE.Mesh(g, made[`${k < COATS ? 's' : 'c'}${L.bones}`] ??= (k < COATS ? skin : cloth)(T, L.bones)); mesh.name = `people ${k}`; mesh.frustumCulled = false; mesh.castShadow = k > 0 && k !== COATS && k !== SMALLS; mesh.receiveShadow = true; this.group.add(mesh); this.lists.push({ a: at, g, n: 0, mesh });
    });
  }
   
  joint(rig: string, bone: number, col: number, out: THREE.Vector3) { const r = this.rigs[rig], m = this.move, C = r.cols, k = this.off[rig] + bone * 7 * C + Math.round(col), J = r.joints[bone], x = m[k] / 32767, y = m[k + C] / 32767, z = m[k + 2 * C] / 32767, w = m[k + 3 * C] / 32767, a = J[0], b = J[1], c = J[2], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return out.set(a + w * tx + y * tz - z * ty + m[k + 4 * C] * 4 / 32767, b + w * ty + z * tx - x * tz + m[k + 5 * C] * 4 / 32767, c + w * tz + x * ty - y * tx + m[k + 6 * C] * 4 / 32767); }
  begin() { for (const l of this.lists) l.n = 0; }
   
  add(who: number, f: Figure, d: number, seen: boolean, shade: boolean) {
    if ((this.table[who * TEX * 4 + 13] & (HAT | LID)) === HAT) { const b = this.figures[f.rigName + '+beanie']; if (b) this.gear(who, b, d, seen, shade); }  
    const n = d < this.near ? 0 : d < this.mid ? 1 : 2;
    if (n === 0) { if (seen) this.put(who, f, 0, false); if (shade) this.put(who, f, 1, true); } else if (seen || shade) this.put(who, f, n, !seen);
  }
    gear(who: number, f: Figure, d: number, seen: boolean, shade: boolean) { if (!seen && !shade) return; const n = d < this.near ? 0 : d < this.mid ? 1 : 2; if (!f.coat) { this.put(who, f, n, !seen, n ? 4 : 3); return; } if (n) { const q = f.lod[n][5] / 3; this.put(who, f, n, !seen, COATS + (n === 1 && q <= LOD[COATS + 1].tris || q > LOD[COATS + 2].tris ? 1 : 2)); } else { if (seen) this.put(who, f, 0, false, f.lod[0][5] / 3 <= LOD[SMALLS].tris ? SMALLS : COATS); if (shade) this.put(who, f, 1, true, COATS + 1); } }
  private put(who: number, f: Figure, lod: number, ghost: boolean, c = -1) { const t = f.lod[lod], tris = t[5] / 3; if (c < 0) c = tris > LOD[1].tris ? 0 : tris > LOD[2].tris ? 1 : 2; const l = this.lists[c]; if (l.n >= l.a.count) return; const a = l.a.array as Float32Array, o = l.n++ * 4; a[o] = ghost ? who + 4096 : who; a[o + 1] = t[4]; a[o + 2] = t[5]; a[o + 3] = t[2]; }
  end() { this.tab.needsUpdate = true; this.lists.forEach((l, k) => { l.g.instanceCount = l.n; this.shown[k] = l.n; l.mesh.visible = l.n > 0; l.a.clearUpdateRanges(); l.a.addUpdateRange(0, l.n * 4); l.a.needsUpdate = true; }); }
}
function data(a: any, w: number, h: number, f: any, t: any) { const x = new THREE.DataTexture(a, w, h, f, t); x.minFilter = x.magFilter = THREE.NearestFilter; x.generateMipmaps = false; x.flipY = false; x.unpackAlignment = 1; x.needsUpdate = true; return x; }
 
function placed(m: any, T: any, bones: number) {
  const full = bones === 4, far = bones === 1, vUv = varyingProperty('vec2', 'pUv'), vN = varyingProperty('vec3', 'pN'), vX = varyingProperty('vec4', 'pX'), vV = varyingProperty('vec2', 'pV'), vH = varyingProperty('vec4', 'pH');  
  const row = (who: any, k: number) => textureLoad(T.tab, ivec2(k, who));
  const place = (shadow: boolean) => Fn(() => {
    const at = attribute('who', 'vec4'), ghost = at.x.greaterThan(4095), who = int(select(ghost, at.x.sub(4096), at.x)).toVar(), c = int(at.y.add(min(float(vertexIndex), at.z.sub(1)))).toVar(), v = int(at.w).add(int(textureLoad(T.index, ivec2(c.bitAnd(2047), c.shiftRight(11))).x)).mul(3).toVar();
    const tex = (k: number) => { const q = v.add(k).toVar(); return textureLoad(T.verts, ivec2(q.bitAnd(2047), q.shiftRight(11))); };
    const V0 = tex(0).toVar(), V1 = tex(1).toVar(), V2 = tex(2).toVar(), t0 = row(who, 0).toVar(), t1 = row(who, 1).toVar(), t2 = row(who, 2).toVar(), t3 = row(who, 3).toVar(), extra = int(V2.w).toVar(), part = extra.bitAnd(15).toVar(), fat = float(extra.shiftRight(4).bitAnd(15)).div(15), cloth = float(extra.shiftRight(8).bitAnd(15)).div(15).toVar(), person = row(who, 4).w.lessThan(.5).toVar(), flags = int(t3.y).toVar(), hat = flags.bitAnd(HAT | LID).notEqual(0), inside = extra.shiftRight(12).bitAnd(63).toVar();
    const p = V0.xyz.toVar(), n = V1.xyz.toVar(), push = fat.mul(t3.z).add(cloth.mul(t3.w).mul(fat.mul(.5).add(.5)).mul(.022)).toVar(); push.addAssign(select(flags.bitAnd(VEST).notEqual(0), smoothstep(32, 35, float(inside)).mul(.013), float(0))); p.addAssign(n.mul(push));
     
    if (!far) If(hat.and(person).and(part.equal(8).or(part.equal(0).and(int(V1.w.div(64)).equal(7)))), () => {
      const c = vec3(0, row(who, 5).w, row(who, 6).w.add(.026)), d = p.sub(c).toVar(), e = vec2(d.x.div(.0925), d.z.div(.1165)).toVar(), l = e.length().max(.001).toVar(), z = e.y.div(l).toVar(), rim = select(z.greaterThan(0), z.max(0).pow(1.3).mul(.034).add(.150), z.mul(.018).add(.150)).toVar(), up = d.y.sub(rim).toVar(), hair = int(V1.w.div(64)).equal(7);
      const y = rim.add(up.mul(.62)).min(rim.max(.226)).toVar(), q = y.sub(rim).div(float(.236).sub(rim).max(.02)).clamp(0, 1), high = q.pow(1.8).oneMinus().max(.02).sqrt().mul(.90), low = select(hair, up.negate().max(0).div(.06).pow(1.6).mul(.42).add(.97), float(9)), k = min(l, select(up.greaterThan(-.004), high, low)).div(l);
      p.assign(vec3(d.x.mul(k), select(up.greaterThan(-.004), y, d.y), d.z.mul(k)).add(c)); });
    { const big = float(flags.shiftRight(13).bitAnd(3)).toVar(); If(big.greaterThan(0), () => { const g = float(0).toVar(), i = int(V0.w).toVar(), w = int(V2.z).toVar(); for (let k = 0; k < Math.min(3, bones); k++) g.addAssign(select(i.shiftRight(6 * k).bitAnd(63).equal(5), float(w.shiftRight(8 * k).bitAnd(255)).div(255), float(0))); if (far) g.assign(g.greaterThan(.01).select(float(1), float(0))); const J = vec3(0, row(who, 5).w, row(who, 6).w); p.assign(mix(p, J.add(p.sub(J).mul(big.mul(.08).add(1))), g)); }); }
     
    const cov = int(V1.w.div(64)).toVar(), long = flags.shiftRight(15).bitAnd(7).toVar(), hid = long.greaterThan(0).and(cov.greaterThan(0)).and(cov.lessThanEqual(long).or(cov.greaterThan(8))).toVar(), chest = hid.and(flags.bitAnd(OPEN).notEqual(0)).and(cov.lessThan(5)).and(p.z.greaterThan(-.02)).and(p.x.abs().lessThan(.085)).and(p.y.greaterThan(row(who, 5).w.sub(.33))).toVar();
    If(chest, () => { p.subAssign(n.mul(.022)); }); If(long.greaterThan(0).and(part.equal(5)), () => { p.addAssign(vec3(0, 0, select(p.z.lessThan(-.10), float(-.028), float(0))).add(n.mul(select(p.z.lessThan(-.10), float(0), float(.034))))); });
     
    const b = int(V0.w).toVar(), wt = int(V2.z).toVar(), id: any[] = [], w: any[] = []; for (let k = 0; k < bones; k++) id.push(b.shiftRight(6 * k).bitAnd(63).toVar()); for (let k = 0; k < Math.min(3, bones); k++) w.push(float(wt.shiftRight(8 * k).bitAnd(255)).div(255).toVar()); if (full) w.push(max(0, float(1).sub(w[0]).sub(w[1]).sub(w[2])).toVar()); else if (bones === 2) { const s = w[0].add(w[1]).toVar(); w[0] = w[0].div(s).toVar(); w[1] = w[1].div(s).toVar(); } else w[0] = float(1);
    const M = [vec4(0).toVar(), vec4(0).toVar(), vec4(0).toVar()], add = (col: any, k: any) => { for (let q = 0; q < bones; q++) for (let r = 0; r < 3; r++) M[r].addAssign(texture(T.bones, vec2(col.add(.5).div(T.cols), t3.x.add(float(id[q])).mul(3).add(r + .5).div(T.H))).level(0).mul(w[q].mul(k))); };
    if (far) add(t1.x, float(1)); else { add(t1.x, t1.z.oneMinus()); If(t1.z.greaterThan(.002), () => add(t1.y, t1.z)); }
    const P = vec4(p, 1), q = vec3(dot(M[0], P), dot(M[1], P), dot(M[2], P)).toVar(), N = vec3(dot(M[0].xyz, n), dot(M[1].xyz, n), dot(M[2].xyz, n)).toVar();
    if (full) If(person.and(t2.z.abs().greaterThan(.002)), () => {  
      const g = float(0).toVar(); for (let k = 0; k < bones; k++) g.addAssign(w[k].mul(select(id[k].equal(5), 1, select(id[k].equal(4), .45, 0)))); If(g.greaterThan(.01), () => { const J = vec4(0, row(who, 5).w, row(who, 6).w, 1), c0 = vec3(dot(M[0], J), dot(M[1], J), dot(M[2], J)), a = t2.z.mul(g), s = sin(a), k = cos(a), d = q.sub(c0).toVar(), r = N.toVar(); q.assign(c0.add(vec3(d.x.mul(k).add(d.z.mul(s)), d.y, d.z.mul(k).sub(d.x.mul(s))))); N.assign(vec3(r.x.mul(k).add(r.z.mul(s)), r.y, r.z.mul(k).sub(r.x.mul(s)))); }); });
    const s = sin(t0.w), k = cos(t0.w), high = q.y.toVar(), tips = flags.bitAnd(TIPS).notEqual(0).toVar(); q.mulAssign(t1.w);
    If(tips, () => { const a = sin(t2.x), b = cos(t2.x), c = sin(t2.y), d = cos(t2.y); for (const v of [q, N]) { v.assign(vec3(v.x.mul(d).sub(v.y.mul(c)), v.y.mul(d).add(v.x.mul(c)), v.z)); v.assign(vec3(v.x, v.y.mul(b).sub(v.z.mul(a)), v.y.mul(a).add(v.z.mul(b)))); } }); const o = vec3(q.x.mul(k).add(q.z.mul(s)), q.y, q.z.mul(k).sub(q.x.mul(s))).toVar(), hold = select(tips, float(0), select(person, smoothstep(.12, .95, high).oneMinus(), float(1))); o.y.addAssign(o.x.mul(t2.x).add(o.z.mul(t2.y)).mul(hold));
    const bit = flags.shiftRight(part).bitAnd(1).equal(1), show = part.equal(0).or(part.greaterThan(7)).or(bit), all = shadow ? show : show.and(ghost.not());
    if (!shadow) { vUv.assign(V2.xy); vV.assign(vec2(float(inside), float(extra.shiftRight(18).bitAnd(63)))); vN.assign(vec3(N.x.mul(k).add(N.z.mul(s)), N.y, N.z.mul(k).sub(N.x.mul(s)))); vX.assign(vec4(float(who), select(part.equal(8), float(0), float(part)), fract(V1.w.div(64)).mul(64), cloth)); vH.assign(vec4(V0.x, V0.y.sub(row(who, 5).w), V0.z.sub(row(who, 6).w), select(hid.and(chest.not()), float(1), float(0)))); }
    return select(all, o.add(t0.xyz), vec3(0, -500, 0));
  })();
  m.positionNode = place(false); m.castShadowPositionNode = place(true);
  const who = int(vX.x.add(.5));
  m.maskNode = Fn(() => { const f = row(who, 2).w, n = fract(fract(dot(screenCoordinate.xy, vec2(.06711056, .00583715))).mul(52.9829189)); return f.greaterThan(n.mul(.999)).and(vH.w.lessThan(.5)); })();
  return { full, far, vUv, vN, vX, vV, vH, row, who };
}
 
function skin(T: any, bones: number) {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, metalness: 0 }) as any, { full, far, vUv, vN, vX, vV, vH, row, who } = placed(m, T, bones);
  const part = int(vX.y.add(.5)), c = texture(T.colour, vUv), mk = texture(T.mask, vUv).rgb, G = .40;
  const kind = Fn(() => {  
    const p = part.equal(0), s = row(who, 7).xyz, l = c.rgb; const same = dot(normalize(l.add(1e-4)), normalize(s)), k = smoothstep(.965, .99, same).mul(smoothstep(.02, .06, l.r)).mul(max(max(mk.r, mk.g), mk.b).oneMinus()); return vec3(select(p, k, 0), select(p, mk.b, 0), select(p, max(mk.r, mk.g), float(1)));
  })().toVar('pKind');
  m.colorNode = Fn(() => {
    const top = row(who, 4).xyz, low = row(who, 5).xyz, hair = row(who, 6).xyz, tone = row(who, 8).xyz, ex = row(who, 9), l = c.rgb.toVar();
    const dye = l.mul(mk.r.oneMinus().add(top.mul(mk.r.div(G)))).mul(mk.g.oneMinus().add(low.mul(mk.g.div(G)))).mul(mk.b.oneMinus().add(hair.mul(mk.b.div(G)))).toVar(); dye.mulAssign(mix(vec3(1), tone, kind.x));  
    if (!far) {  
      const h = vec3(vH.x.abs(), vH.y, vH.z), spot = (x: number, y: number, z: number, r: number) => { const d = h.sub(vec3(x, y, z)); return dot(d, d).div(-r * r).exp(); };
      const red = spot(0, .127, .152, .019).mul(.75).add(spot(.043, .117, .122, .026).mul(.45)).add(spot(.078, .13, .03, .026).mul(.6)).clamp(0, 1).mul(kind.x).mul(select(part.equal(0).and(row(who, 4).w.lessThan(.5)), float(1), float(0))).mul(smoothstep(.05, .28, l.r.mul(tone.x))); dye.mulAssign(mix(vec3(1), vec3(1.04, .62, .60), red)); }
    const a = l.mul(ex.xyz.div(G)), code = int(ex.w).toVar(), hat = vec3(float(code.bitAnd(31)), float(code.shiftRight(5).bitAnd(31)), float(code.shiftRight(10).bitAnd(31))).div(31), h = l.mul(hat.mul(hat).div(G));
    const flags = int(row(who, 3).y).toVar(), on = part.equal(0).toVar();
    If(on.and(flags.bitAnd(VEST).notEqual(0)), () => {  
      const v = int(row(who, 7).w).toVar(), q = vec3(float(v.bitAnd(31)), float(v.shiftRight(5).bitAnd(31)), float(v.shiftRight(10).bitAnd(31))).div(31), k = smoothstep(32.2, 32.9, vV.x).mul(mk.b.oneMinus()).toVar(), fold = dot(l, vec3(.3, .6, .1)).div(G).clamp(.35, 1.5), down = vX.z;
      const bar = (x: any, a: number, w: number) => smoothstep(w, w - .08, x.sub(a).abs()), across = max(bar(down, 6.7, .34), bar(down, 8.4, .34)), up = smoothstep(18.2, 19, vV.y).mul(smoothstep(28.8, 28, vV.y)).mul(smoothstep(6.5, 6.4, down)), s = max(across, up).mul(select(flags.bitAnd(STRIPES).notEqual(0), float(1), float(0))), hem = smoothstep(34.4, 33.8, vV.x).mul(.45).oneMinus();
      dye.assign(mix(dye, mix(q.mul(q), vec3(.52, .54, .56), s).mul(mix(float(1), fold, .55)).mul(hem), k)); });
    If(on.and(flags.bitAnd(GLOVES).notEqual(0)).and(vV.y.greaterThan(46)), () => { dye.assign(vec3(.035, .037, .042).mul(dot(l, vec3(.5, .5, .5)).add(.5))); });
    const out = select(on, dye, select(part.equal(6).or(part.equal(7)).or(part.equal(12)), h, select(part.lessThan(4).or(part.equal(11)), l, a))); return vec4(out, c.a);
  })();
  m.alphaTest = .42; m.alphaToCoverage = true; m.roughnessNode = float(.88).sub(kind.x.mul(.27)).sub(kind.y.mul(.32)).sub(row(who, 3).w.clamp(0, 1).mul(vX.w).mul(.36)).sub(select(part.greaterThan(0).and(part.lessThan(4)), .7, select(part.equal(12), .35, 0)));
  m.normalNode = Fn(() => {
    const N = normalize(cameraViewMatrix.mul(vec4(vN, 0)).xyz).mul(faceDirection).toVar(); if (far) return N;
    const dx = positionView.dFdx().toVar(), dy = positionView.dFdy().toVar(), u0 = vUv.dFdx().toVar(), u1 = vUv.dFdy().toVar(), a = cross(dy, N).toVar(), b = cross(N, dx).toVar(), tu = a.mul(u0.x).add(b.mul(u1.x)).toVar(), tv = a.mul(u0.y).add(b.mul(u1.y)).toVar(), det = max(max(dot(tu, tu), dot(tv, tv)), 1e-20), k = det.inverseSqrt().toVar(), d = texture(T.detail, vUv).xy.mul(2).sub(1).toVar();
    const flip = dot(dx, cross(dy, N)).sign().toVar(), n = N.add(tu.mul(d.x.mul(k)).sub(tv.mul(d.y.mul(k))).mul(flip)).toVar();
    if (full) { const g = float(1).div(max(dot(dx, a).abs(), 1e-12)), B = vX.z, puff = row(who, 3).w.mul(vX.w), dh = cos(fract(B).mul(3.1416)).mul(.014 * 3.1416).mul(puff), gr = a.mul(B.dFdx()).add(b.mul(B.dFdy())).mul(flip).mul(g); n.subAssign(gr.mul(dh).clamp(-1.2, 1.2)); }
    return normalize(n);
  })();
  return m as THREE.MeshStandardNodeMaterial;
}
 
function cloth(T: any, bones: number) {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, metalness: 0 }) as any, { full, far, vUv, vN, vX, vV, row, who } = placed(m, T, bones), part = int(vX.y.add(.5)), f = texture(T.folds, vUv), tr = texture(T.trim, vUv).rg, main = row(who, 10), two = row(who, 11), kind = int(main.w.add(.5)), wool = kind.equal(WOOL), fleece = kind.equal(FLEECE), inside = faceDirection.lessThan(0),   ware = part.equal(14).or(part.equal(15)), wet = W.wet.mul(.45).add(W.rain.mul(.55)).clamp(0, 1), kilt = part.equal(9);
  const at = vUv.mul(2048).toVar(), weave = far ? float(0) : hash2(at.mul(1.5).floor()).sub(.5), lines = at.y.div(512).toVar();
  m.alphaTest = .42; m.alphaToCoverage = true;
  const nylon = kind.equal(NYLON), shade = select(ware, select(inside, float(.6), f.b.pow(1.2)), f.b.pow(select(nylon, float(1.45), float(1.25))).mul(select(inside, float(.38), float(1))));
   
  const knit = (x: any, y: any) => { const m8 = x.mod(8).sub(4).abs(), m16 = x.mod(16).sub(8).abs(), on = (c: any) => select(c, float(1), float(0)), at = (a: number, h: number) => y.sub(a).greaterThanEqual(0).and(y.sub(a).lessThan(h));
    const zig = on(at(16, 5).and(y.sub(16).sub(m8).abs().lessThan(.6))).add(on(at(62, 5).and(y.sub(62).sub(m8).abs().lessThan(.6)))), tree = on(at(36, 12).and(m16.lessThan(y.sub(36).mod(4).oneMinus().add(y.sub(36).div(3).oneMinus()).add(6.2).max(.9)))), snow = on(at(26, 7).and(m8.lessThan(.6).or(y.sub(29).abs().lessThan(.6).and(m8.lessThan(3.6))).or(m8.sub(y.sub(29).abs()).abs().lessThan(.6).and(m8.lessThan(3))))).add(on(at(53, 7).and(m8.lessThan(.6).or(y.sub(56).abs().lessThan(.6).and(m8.lessThan(3.6)))))), dots = on(at(23, 1).or(at(50, 1)).or(at(70, 1)).or(at(12, 1)).and(x.mod(4).lessThan(1)));
    return vec2(zig.add(snow).add(dots).clamp(0, 1), tree); };
  m.colorNode = Fn(() => {
    const c = main.rgb.toVar(), isScarf = part.equal(13), S = row(who, 12), S2 = row(who, 13); c.assign(select(two.w.equal(1).and(tr.g.greaterThan(.5)), two.rgb, c));
     
    const bar = (x: any, a: number, w: number) => smoothstep(w, w * .8, x.sub(a).abs()), y = fract(lines).oneMinus(), silver = max(bar(y, .30, .035), bar(y, .46, .035)).mul(select(two.w.equal(2), float(1), float(0))); c.assign(mix(c, vec3(.50, .52, .54), silver));
    const st = select(fract(vUv.y.mul(2048).sub(1024).div(512).mul(S.w)).greaterThan(.5), float(1), float(0)); c.assign(select(isScarf, mix(S.rgb, S2.rgb, st), c)); c.assign(select(part.equal(12), row(who, 13).rgb.mul(0).add(vec3(.20, .155, .11)), c));
    if (!far) { const q = vUv.mul(2048), u = q.x.sub(768).mod(512).div(512), k = knit(u.mul(128).floor(), fract(lines).oneMinus().mul(80).floor()), jump = two.w.equal(3).and(part.equal(0)); c.assign(select(jump, mix(mix(c, vec3(.62, .60, .54), k.x), two.rgb, k.y), c)); }
    {  
      const u = vUv.x.mul(2048).sub(768).div(768).mul(7), v = vUv.y.mul(2048).sub(1536).div(512).mul(3.3), S2w = S2.w, line = (x: any, a: number, w: number) => select(fract(x).sub(a).abs().lessThan(w), float(1), float(0)), sett = (x: any) => { const a = line(x, .25, .16), g = line(x, .72, .17), y = line(x, .25, .014).add(line(x, .72, .012)); return mix(mix(mix(vec3(.012, .013, .018), vec3(.014, .022, .062), a), vec3(.014, .045, .024), g), select(S2w.equal(1), vec3(.45, .30, .05), vec3(.012, .012, .014)), y); }, reds = (x: any) => mix(mix(mix(vec3(.30, .014, .018), vec3(.014, .035, .022), line(x, .3, .13)), vec3(.012, .016, .045), line(x, .5, .045)), vec3(.5, .48, .42), line(x, .75, .012));
      const twill = select(fract(vUv.x.add(vUv.y).mul(2048 * .75)).greaterThan(.5), float(1), float(0)), dark = mix(sett(u), sett(v), far ? float(.5) : twill), red = mix(reds(u), reds(v), far ? float(.5) : twill); c.assign(select(kilt, select(S2w.equal(2), red, dark), c)); }
    c.assign(mix(c, c.mul(.25).add(.012), tr.r.mul(select(two.w.equal(3).or(kilt), float(0), float(1))).mul(select(isScarf, float(0), float(.85))))); c.mulAssign(shade); c.mulAssign(weave.mul(select(wool.or(isScarf), float(.13), select(fleece, float(.10), float(.03)))).add(1)); const lo = int(vV.x.add(.5)), hi = int(vV.y.add(.5)), paint = vec3(float(lo.bitAnd(15)), float(lo.shiftRight(4).add(hi.bitAnd(3).shiftLeft(2))), float(hi.shiftRight(2))).div(15).pow(2.2).toVar(), code = int(row(who, 9).w), cap = vec3(float(code.bitAnd(31)), float(code.shiftRight(5).bitAnd(31)), float(code.shiftRight(10).bitAnd(31))).div(31), dyed = select(vX.z.mul(8).sub(15).abs().lessThan(.4), cap.mul(cap), row(who, 9).rgb).mul(paint.r.div(.35));
    c.assign(select(ware, select(part.equal(15), dyed, paint).mul(select(inside, float(.55), float(1))), c)); c.mulAssign(select(ware, float(1), select(kind.equal(NYLON).or(kind.equal(RUBBER)), wet.mul(-.22).add(1), wet.mul(-.40).add(1)))); return vec4(c, select(ware.or(kilt), float(1), f.a));
  })();
  const gloss = select(vX.z.mul(8).sub(15).abs().lessThan(.4), float(0), vX.z.mul(8)), metal = gloss.greaterThan(15.5); m.metalnessNode = select(ware.and(metal), float(1), float(0));
  m.aoNode = shade; m.emissiveNode = Fn(() => { const o = vec3(0).toVar(); If(ware.and(part.equal(15)), () => { o.assign(diffuseColor.rgb.mul(thin(positionWorld, normalWorld))); }); return o; })();    
  m.roughnessNode = select(part.greaterThan(11), float(.95), select(wool, float(.93), select(fleece, float(.9), select(kind.equal(RUBBER), float(.42), float(.76))))).sub(tr.r.mul(.2)).sub(select(wool.or(fleece), wet.mul(.12), wet.mul(.34))).max(.2); m.roughnessNode = select(ware, float(.92).sub(select(metal, gloss.sub(16), gloss).mul(.055)), m.roughnessNode);
  m.normalNode = Fn(() => {
    const N = normalize(cameraViewMatrix.mul(vec4(vN, 0)).xyz).mul(faceDirection).toVar(); if (far) return N;
    const dx = positionView.dFdx().toVar(), dy = positionView.dFdy().toVar(), u0 = vUv.dFdx().toVar(), u1 = vUv.dFdy().toVar(), a = cross(dy, N).toVar(), b = cross(N, dx).toVar(), tu = a.mul(u0.x).add(b.mul(u1.x)).toVar(), tv = a.mul(u0.y).add(b.mul(u1.y)).toVar(), det = max(max(dot(tu, tu), dot(tv, tv)), 1e-20), k = det.inverseSqrt().toVar(), d = f.xy.mul(2).sub(1).mul(1.5).toVar(), flip = dot(dx, cross(dy, N)).sign().toVar(); d.addAssign(vec2(weave, hash2(at.mul(1.5).floor().add(17)).sub(.5)).mul(select(wool, float(.14), float(.0))));
    return select(ware.and(inside), N, normalize(N.add(tu.mul(d.x.mul(k)).sub(tv.mul(d.y.mul(k))).mul(flip).mul(faceDirection))));
  })(); void full;
  return m as THREE.MeshStandardNodeMaterial;
}
const hash2 = (p: any) => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.547));
