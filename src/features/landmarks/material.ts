import * as THREE from 'three/webgpu';
import { bands } from '../../core/windows'; import { bitmap, lean } from '../../core/image'; import { abs, attribute, clamp, cos, cross, dFdx, dFdy, dot, exp, float, floor, Fn, fract, fwidth, If, max, min, mix, normalLocal, normalWorld, positionLocal, positionWorld, cameraPosition, pow, property, reflect, saturate, sign, sin, smoothstep, step, texture, transformNormalToView, varying, vec2, vec3, vec4 } from 'three/tsl'; import { uniform } from '../../core/uniform';
import { ASHLAR, BLOOM, BRICK, BRONZED, CARVE, COPPER, DROVED, FLAG, GILDED, GLASS, GLAZED, GRANITE, GRID, IRONWORK, LAMP, LEAD, LEAF, LED, NEON, PANE, PICKED, POLISHED, ROCK, ROCKY, RUBBLE, RUSTIC, SHEET, SLATE, SPIN, STAINED, TILE, WATER, WOOD } from './kit';
 
const GRAIN = 0, WORN = 1, BROKEN = 2, CLEFT = 3, SPECKS = 4, PATINA = 5, PICTURES = 6;
async function pictures(t: THREE.DataArrayTexture) {
  const WIDE = t.image.width as number;
  const all = new Uint8Array(WIDE * WIDE * 4 * PICTURES), c = new OffscreenCanvas(WIDE, WIDE), x = c.getContext('2d', { willReadFrequently: true })!;
  for (const [k, b] of (await Promise.all(Array.from({ length: PICTURES }, async (_, k) => bitmap(`${import.meta.env.BASE_URL}landmarks/${k}.webp`)))).entries()) { x.drawImage(b, 0, 0, WIDE, WIDE); all.set(x.getImageData(0, 0, WIDE, WIDE).data, k * WIDE * WIDE * 4); b.close(); }
  (t.image.data as Uint8Array).set(all); t.needsUpdate = true;
}
 
function noise() {
  const n = 256, d = new Uint8Array(n * n * 4), grid = (s: number) => { const g = new Float32Array(s * s); for (let k = 0; k < g.length; k++) { let h = Math.imul(k + s * 977, 374761393); h = Math.imul(h ^ h >>> 13, 1274126177); g[k] = ((h ^ h >>> 16) >>> 0) / 4294967296; } return g; }, at = (g: Float32Array, s: number, u: number, v: number) => { const x = u * s, y = v * s, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), f = (c: number, r: number) => g[(r % s) * s + c % s]; return (f(i, j) * (1 - p) + f(i + 1, j) * p) * (1 - q) + (f(i, j + 1) * (1 - p) + f(i + 1, j + 1) * p) * q; };
  const G = [4, 8, 16, 32, 64, 128].map(grid);
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) { const u = x / n, v = y / n, o = G.map((g, i) => at(g, 4 << i, u, v)); d[k] = 255 * (o[0] * .4 + o[1] * .27 + o[2] * .16 + o[3] * .1 + o[4] * .07); d[k + 1] = 255 * (o[3] * .2 + o[4] * .35 + o[5] * .45); d[k + 2] = 255 * (at(G[4], 64, u, v / 8 % 1) * .5 + at(G[5], 128, u, v / 16 % 1) * .3 + o[1] * .2); d[k + 3] = 255 * G[5][(y >> 1) * 128 + (x >> 1)]; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export function make(ctx: { u: { time: any; sunDir: any } }) {
  const u = { night: uniform(0),   bare: uniform(1), sky: uniform(new THREE.Color(.42, .55, .72)), low: uniform(new THREE.Color(.62, .66, .68)) }, WIDE = lean.on ? 512 : 1024  , map = noise(), shots = new THREE.DataArrayTexture(new Uint8Array(WIDE * WIDE * 4 * PICTURES).fill(128), WIDE, WIDE, PICTURES); shots.userData.whole = lean.on; shots.wrapS = shots.wrapT = THREE.RepeatWrapping; shots.magFilter = THREE.LinearFilter; shots.minFilter = THREE.LinearMipmapLinearFilter; shots.generateMipmaps = true; shots.anisotropy = 8; const ready = pictures(shots).catch(e => console.error('landmarks: pictures of stone', e));
  const m = new THREE.MeshStandardNodeMaterial(); m.name = 'landmarks';
  const col = attribute('color', 'vec4'), kind = attribute('kind', 'vec4'), win = attribute('win', 'vec4'), more = attribute('more', 'vec4'), q = attribute('uv', 'vec2');
  const rough = property('float', 'lmRough'), metal = property('float', 'lmMetal'), emit = property('vec3', 'lmEmit'), glass = property('float', 'lmGlass'), spin = property('vec2', 'lmSpin'), bump = property('vec3', 'lmBump');
  const hash = (p: any) => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.547));
   
  const cover = (x: any, lo: any, hi: any, w0: any) => { const w = w0.mul(1.5); return mix(clamp(min(x.add(w.mul(.5)), hi).sub(max(x.sub(w.mul(.5)), lo)).div(w), 0, 1), hi.sub(lo), smoothstep(.6, 1.2, w)); };
  m.colorNode = Fn(() => {
    const id = floor(kind.x.mul(255).add(.5)).toVar(), pane = id.equal(PANE), grid = id.equal(GRID).or(pane), sheet = id.equal(SHEET), uvm = q.mul(grid.select(float(3), float(1))).toVar(), fw = fwidth(q).max(1e-5).toVar(), c = pow(col.rgb, vec3(2.2)).toVar();
    const a = texture(map, uvm.div(43)).toVar(), b = texture(map, uvm.div(5.7)).toVar(), s = texture(map, vec2(uvm.x.div(6.1), uvm.y.div(37))).toVar();
    rough.assign(col.a); metal.assign(kind.y); emit.assign(vec3(0)); glass.assign(0); spin.assign(vec2(0)); bump.assign(vec3(0));
    const wear = a.r.sub(.5).mul(.34).add(b.r.sub(.5).mul(.2)).add(b.g.sub(.5).mul(.14)).add(s.b.sub(.5).mul(.2)).mul(sheet.select(float(.3), float(1))).toVar();
     
    const N = normalLocal.normalize().toVar(), px = dFdx(positionLocal).toVar(), py = dFdy(positionLocal).toVar(), qx = dFdx(q).toVar(), qy = dFdy(q).toVar(), R1 = cross(py, N).toVar(), R2 = cross(N, px).toVar(), det = dot(px, R1).toVar(), over = sign(det).div(det.abs().max(1e-9)).toVar(), Gu = R1.mul(qx.x).add(R2.mul(qy.x)).mul(over).toVar(), Gv = R1.mul(qx.y).add(R2.mul(qy.y)).mul(over).toVar();
    const wide = max(fw.x, fw.y).toVar(), wall = float(1).sub(smoothstep(.5, .8, N.y.abs())).toVar(), work = floor(more.z.mul(255).add(.5)).toVar(), relief = (hu: any, hv: any) => bump.subAssign(Gu.mul(hu).add(Gv.mul(hv)));
     
    const shot = (k: number, m: number, o: any = vec2(0)): any => { const v = texture(shots, q.div(m).add(o)).depth(float(k)).grad(qx.div(m), qy.div(m)); return vec3(v.x.mul(-2).add(1.004), v.y.mul(2).sub(1.004), v.z.mul(2).sub(1)); };
    If(grid, () => {
      const cell = pane.select(vec2(win.a.mul(255).add(3), 7.7), floor(q).add(win.a.mul(97))), f = fract(q), h = hash(cell), h2 = hash(cell.add(17.3)), near = float(1).sub(smoothstep(.12, .6, max(fw.x, fw.y)));
      const g = cover(f.x, float(.5).sub(win.x.mul(.5)), float(.5).add(win.x.mul(.5)), fw.x).mul(cover(f.y, float(.5).sub(win.y.mul(.5)), float(.5).add(win.y.mul(.5)), fw.y)).toVar();
      const mirror = win.z, tint = mix(vec3(.022, .028, .034), vec3(.3, .37, .43), mirror).mul(h2.mul(.5).add(.75)).toVar();
       
      const blind = step(.7, h).mul(pane.select(float(.38), step(float(1).sub(h2.mul(.8)), f.y))).mul(near).mul(float(1).sub(mirror)); tint.assign(mix(tint, vec3(.3, .285, .25), blind.mul(.75)));
      c.mulAssign(wear.add(1)); c.assign(mix(c, tint, g)); rough.assign(mix(rough, float(.1), g)); metal.assign(mix(metal, mirror.mul(.9), g)); glass.assign(g); spin.assign(vec2(h.sub(.5), h2.sub(.5)).mul(near));
      const seed = win.a.mul(.71).add(.13), lit = mix(kind.z.mul(.62).mul(bands(q.x.add(win.a.mul(97)), q.y, fw.x, fw.y, float(4), seed)), step(float(1).sub(kind.z.mul(.7)), hash(cell.add(5.1))).mul(h2.mul(.8).add(.6)), near); emit.assign(mix(vec3(1, .66, .34), vec3(1, .85, .66), h).mul(lit).mul(g).mul(u.night).mul(pane.select(mix(vec3(1.25), vec3(.62, .52, .4), step(.99, kind.y)), vec3(1.25))));  
    }).ElseIf(id.equal(ASHLAR).or(id.equal(BRICK)).or(id.equal(TILE)).or(sheet).or(id.equal(GRANITE)).or(id.equal(GLAZED)).or(id.equal(SLATE)), () => {
      const stone = id.equal(ASHLAR).toVar(), granite = id.equal(GRANITE).toVar(), brick = id.equal(BRICK).or(id.equal(GLAZED)).toVar(), roof = id.equal(TILE).or(id.equal(SLATE)).toVar(), size = win.xy.mul(win.xy).mul(12.75).max(.02).toVar(), row = floor(q.y.div(size.y)).toVar();
      const off = sheet.select(float(0), stone.or(granite).select(row.mul(.5).add(hash(vec2(row, 7)).sub(.5).mul(.34)), brick.and(size.x.lessThan(size.y.mul(1.2))).select(float(0), row.mul(.5)))), g = vec2(q.x.div(size.x).add(off), q.y.div(size.y)).toVar(), f = fract(g).toVar(), d = min(f, float(1).sub(f)).mul(size).toVar(), jointed = step(size.y, 11).mul(step(.001, win.y)).toVar();
      const v = work.equal(RUSTIC).select(float(.024), work.equal(ROCKY).select(float(.016), roof.select(float(.002), sheet.select(float(.008), brick.select(float(.005), float(.0028)))))).toVar();
        const joint = (e: any, p: any, z: any) => mix(float(1).sub(smoothstep(v.mul(.5), v.add(p), e)).mul(min(float(1), v.mul(2).div(p.max(1e-5)))), v.mul(2).div(z), smoothstep(.2, .42, p.div(z))), jx = step(size.x, 11).mul(joint(d.x, fw.x, size.x)), jy = joint(d.y, fw.y, size.y), line = max(jx, jy).mul(jointed).toVar(), fine = float(1).sub(smoothstep(.2, .8, max(fw.x.div(size.x), fw.y.div(size.y)))).mul(jointed).toVar();
      const block = floor(g).toVar(), h = hash(block).toVar(), h2 = hash(block.add(9.7)).toVar(), o = vec2(h, h2).mul(fine), close = float(1).sub(smoothstep(.004, .02, wide)).toVar(), vary = sheet.select(float(.15), more.w).toVar(), side = f.sub(.5).negate().sign();
      const cut = (k: any, reach: any) => { const e = (a: any, p: any) => float(1).sub(smoothstep(reach.mul(.8), reach, a)).mul(float(1).sub(smoothstep(.25, 1, p.div(reach)))); relief(e(d.x, fw.x).mul(side.x).mul(k).mul(jointed).mul(step(size.x, 11)), e(d.y, fw.y).mul(side.y).mul(k).mul(jointed)); };
      If(stone, () => {
         
        const A = shot(GRAIN, .7, o).toVar(), W = shot(WORN, 1.3, o.yx).toVar(), bed = texture(map, vec2(q.x.div(5.3), q.y.div(.62)).add(o)).r.sub(.5).mul(float(1).sub(smoothstep(.02, .1, fw.y)));
        c.mulAssign(h.sub(.5).mul(vary).mul(.62).mul(fine).add(1)); c.mulAssign(vec3(1).add(vec3(.16, 0, -.2).mul(h2.sub(.5)).mul(vary).mul(fine))); c.mulAssign(A.z.mul(.34).add(W.z.mul(.3)).add(bed.mul(.26)).add(wear.mul(.5)).add(1));
        relief(A.x.mul(.55).add(W.x.mul(.9)).mul(close), A.y.mul(.55).add(W.y.mul(.9)).mul(close)); rough.addAssign(A.z.mul(.08));
        If(work.equal(DROVED), () => { const inside = smoothstep(.018, .026, min(d.x, d.y)), ph = q.x.add(q.y.mul(h.sub(.5).mul(.12))).add(texture(map, q.div(1.1)).r.mul(.03)).div(.0105), on = float(1).sub(smoothstep(.0025, .006, wide)).mul(inside), n = fract(ph), depth = texture(map, vec2(ph.floor().mul(.317), q.y.mul(.8))).g; relief(n.sub(.5).mul(1.5).mul(on).mul(depth.add(.3)), float(0)); c.mulAssign(mix(float(.95), n.mul(.24).add(.83), on)); });
        If(work.equal(PICKED), () => { const inside = smoothstep(.022, .03, min(d.x, d.y)), B = shot(WORN, .38, o); relief(B.x.mul(3).mul(close).mul(inside), B.y.mul(3).mul(close).mul(inside)); c.mulAssign(B.z.mul(.5).add(.96).mul(inside).add(float(1).sub(inside))); });
        If(work.equal(ROCKY), () => { const B = shot(BROKEN, 1.15, o).toVar(), e = f.sub(.5).mul(2), far = float(1).sub(smoothstep(.02, .12, wide)); relief(B.x.mul(1.5).mul(far).add(e.x.pow(3).mul(-.55).mul(fine)), B.y.mul(1.5).mul(far).add(e.y.pow(3).mul(-.75).mul(fine))); c.mulAssign(B.z.mul(.6).add(1)); });
        cut(work.equal(RUSTIC).select(float(1.1), float(.5)), work.equal(RUSTIC).select(float(.026), work.equal(ROCKY).select(float(.02), float(.004)))); c.mulAssign(float(1).sub(line.mul(work.equal(RUSTIC).select(float(.5), float(.42)))));
      }).ElseIf(granite, () => {
        const A = shot(SPECKS, .42, o).toVar(), W = shot(WORN, .9, o), shine = work.equal(POLISHED).select(float(1), float(0)); c.mulAssign(h.sub(.5).mul(vary).mul(.3).mul(fine).add(1)); c.assign(c.mul(A.z.mul(1.15).add(1).max(.12)).add(vec3(.05).mul(smoothstep(.45, .8, A.z)))); c.mulAssign(shine.mul(-.28).add(1)); rough.addAssign(A.z.mul(.1).mul(float(1).sub(shine)));
        relief(W.x.mul(1.1).mul(close).mul(float(1).sub(shine)), W.y.mul(1.1).mul(close).mul(float(1).sub(shine))); cut(float(.5), float(.005)); c.mulAssign(float(1).sub(line.mul(.55)));
      }).ElseIf(id.equal(GLAZED), () => {
        c.mulAssign(h.sub(.5).mul(vary).mul(.4).mul(fine).add(1).add(wear.mul(.12))); const dip = texture(map, q.div(.31).add(o)).rg.sub(.5); relief(dip.x.mul(.1).mul(close).add(h.sub(.5).mul(.035).mul(fine)), dip.y.mul(.1).mul(close).add(h2.sub(.5).mul(.035).mul(fine))); cut(float(.7), float(.007)); c.assign(mix(c, mix(c, vec3(.2, .19, .17), .35).mul(.6), line.mul(.85))); rough.assign(mix(rough, float(.85), line));
      }).ElseIf(id.equal(BRICK), () => {
        const A = shot(WORN, .5, o).toVar(); c.mulAssign(h.sub(.5).mul(vary).mul(1.1).mul(fine).add(1).add(wear.mul(.6)).add(A.z.mul(.35))); c.mulAssign(vec3(1).add(vec3(.2, -.03, -.12).mul(h2.sub(.5)).mul(fine))); relief(A.x.mul(1.2).mul(close), A.y.mul(1.2).mul(close)); cut(float(.6), float(.007)); c.assign(mix(c, vec3(.3, .275, .24), line.mul(.75)));
      }).ElseIf(roof, () => {
         
        const A = shot(CLEFT, .8, o).toVar(), clay = id.equal(TILE); c.mulAssign(h.sub(.5).mul(clay.select(float(.4), float(.62))).mul(fine).add(1).add(wear.mul(.7)).add(A.z.mul(.28))); c.mulAssign(vec3(1).add(vec3(.1, 0, .06).mul(h2.sub(.5)).mul(fine)));
        relief(A.x.mul(.4).mul(close).add(h.sub(.5).mul(.07).mul(fine)), A.y.mul(.4).mul(close).add(h2.sub(.5).mul(.07).mul(fine))); const lip = float(1).sub(smoothstep(.006, .022, f.y.mul(size.y))).mul(float(1).sub(smoothstep(.01, .05, fw.y))); c.mulAssign(float(1).sub(lip.mul(.6)).mul(float(1).sub(jx.mul(.6).mul(jointed)))); rough.addAssign(A.z.mul(.12).add(h.sub(.5).mul(.16).mul(fine)));
        c.assign(mix(c, vec3(.075, .1, .035).mul(b.g.add(.5)), smoothstep(.56, .72, a.r.mul(.5).add(b.r.mul(.5))).mul(smoothstep(.02, -.3, normalWorld.z)).mul(.75)));
      }).Else(() => { c.mulAssign(wear.add(1).mul(h.sub(.5).mul(.05).mul(fine).add(1))); c.assign(mix(c, c.mul(.5), line.mul(.8))); cut(float(.4), float(.01)); });
    }).ElseIf(id.equal(RUBBLE), () => {
       
      const size = win.xy.mul(win.xy).mul(12.75).max(.05).toVar(), p = q.div(size).add(vec2(texture(map, q.div(9)).r, texture(map, q.div(9).add(.4)).r).sub(.5).mul(1.1)).toVar(), i0 = floor(p).toVar(), n1 = float(9).toVar(), n2 = float(9).toVar(), at = vec2(0).toVar(), to = vec2(0).toVar();
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = i0.add(vec2(i, j)), e = k.add(vec2(hash(k), hash(k.add(31.7))).mul(.72).add(.14)).sub(p).toVar(), l = max(e.x.abs().mul(.92), e.y.abs()).mul(.75).add(e.length().mul(.3)).toVar(); If(l.lessThan(n1), () => { n2.assign(n1); n1.assign(l); at.assign(k); to.assign(e); }).ElseIf(l.lessThan(n2), () => { n2.assign(l); }); }
      const gap = n2.sub(n1).mul(size.y).toVar(), fine = float(1).sub(smoothstep(.15, .6, wide.div(size.y))).toVar(), h = hash(at.add(3)).toVar(), h2 = hash(at.add(11)), B = shot(BROKEN, 1.4, vec2(h, h2)).toVar(), mortar = float(1).sub(smoothstep(.014, wide.mul(1.5).add(.03), gap)).mul(fine).toVar();
      c.mulAssign(h.sub(.5).mul(more.w.add(.4)).mul(.8).mul(fine).add(1).add(B.z.mul(.5)).add(wear.mul(.6))); c.mulAssign(vec3(1).add(vec3(.2, 0, -.2).mul(h2.sub(.5)).mul(fine))); const stand = float(1).sub(mortar); relief(B.x.mul(1.1).mul(stand).add(to.x.mul(.9).mul(fine)), B.y.mul(1.1).mul(stand).add(to.y.mul(.9).mul(fine))); c.assign(mix(c, vec3(.27, .245, .2).mul(b.g.add(.5)), mortar.mul(.8)));
    }).ElseIf(id.equal(LEAD).or(id.equal(COPPER)), () => {
      const m = win.x.mul(win.x).mul(12.75).max(.05), g = q.x.div(m), e = fract(g).sub(.5).abs().sub(.5).mul(m).negate().toVar(), s1 = fract(g).sub(.5).sign().negate(), P = shot(PATINA, 1.7).toVar(), fine = float(1).sub(smoothstep(.012, .05, fw.x)).mul(step(.001, win.x)).toVar(), roll = float(1).sub(smoothstep(.02, .032, e)).toVar(), dent = texture(map, q.div(1.9)).rg.sub(.5);
      relief(roll.mul(s1).mul(-1.1).mul(fine).add(dent.x.mul(.16)), dent.y.mul(.16)); c.mulAssign(hash(vec2(floor(g), 5)).sub(.5).mul(.2).mul(step(.001, win.x)).add(1).add(wear.mul(.9))); c.mulAssign(float(1).sub(float(1).sub(smoothstep(.03, .05, e)).mul(float(1).sub(roll)).mul(.45).mul(fine)));
      If(id.equal(COPPER), () => { c.assign(mix(c, vec3(.085, .06, .042), smoothstep(.15, .75, P.z.negate().add(s.b.sub(.5).mul(.8))).mul(more.y).mul(.8))); }).Else(() => { c.assign(mix(c, vec3(.52, .53, .53), smoothstep(.5, .72, s.b).mul(.35))); rough.addAssign(b.r.sub(.5).mul(.3)); });
    }).ElseIf(id.equal(IRONWORK), () => {
      const W = shot(WORN, .45).toVar(), close = float(1).sub(smoothstep(.003, .014, wide)); relief(W.x.mul(.2).mul(close), W.y.mul(.2).mul(close)); c.mulAssign(wear.mul(.5).add(1)); rough.addAssign(W.z.mul(.2)); const rust = smoothstep(.74, .84, b.g.mul(.5).add(texture(map, q.div(.8)).r.mul(.5)).add(float(1).sub(kind.w).mul(.3))).mul(more.y); c.assign(mix(c, vec3(.13, .045, .016), rust)); rough.assign(mix(rough, float(.95), rust)); metal.mulAssign(float(1).sub(rust));
    }).ElseIf(id.equal(GILDED), () => { const n = texture(map, q.div(.6)).rg.sub(.5); relief(n.x.mul(.22), n.y.mul(.22)); c.mulAssign(b.g.mul(.5).add(.75)); rough.addAssign(b.r.sub(.5).mul(.3)); c.mulAssign(kind.w.mul(.5).add(.5));
    }).ElseIf(id.equal(BRONZED), () => {
      const P = shot(PATINA, .9).toVar(), n = texture(map, q.div(.37)).rg.sub(.5), green = smoothstep(.3, 1.05, P.z.mul(.4).add(s.b.sub(.35)).add(N.y.mul(.35)).add(float(1).sub(kind.w).mul(.5))).mul(more.y).toVar(); relief(n.x.mul(.18), n.y.mul(.18)); c.mulAssign(b.g.mul(.6).add(.7)); c.assign(mix(c, vec3(.12, .2, .165), green.mul(.8))); metal.mulAssign(float(1).sub(green)); rough.assign(mix(rough.add(b.r.sub(.5).mul(.25)), float(.88), green));
    }).ElseIf(id.equal(STAINED), () => {
       
      const size = win.xy.mul(win.xy).mul(12.75).max(.03), sk = vec2(q.x.add(q.y.mul(.5)), q.y.sub(q.x.mul(.5))).div(size).toVar(), k = floor(sk), f = fract(sk), d = min(f, float(1).sub(f)).mul(size), h = hash(k), h2 = hash(k.add(5)), fine = float(1).sub(smoothstep(.1, .5, wide.div(size.x))), came = float(1).sub(smoothstep(.004, wide.add(.008), min(d.x, d.y))).mul(fine), hue = mix(c, mix(vec3(.5, .05, .035), mix(vec3(.6, .36, .05), vec3(.05, .26, .1), step(.75, h)), step(.5, h)), step(.7, h2).mul(fine)).toVar();
      emit.assign(hue.mul(2.2).mul(kind.z).mul(u.night).mul(h.mul(.8).add(.6)).mul(float(1).sub(came))); c.assign(mix(hue.mul(.07).add(.008), vec3(.07), came)); rough.assign(mix(rough, float(.6), came)); glass.assign(float(1).sub(came).mul(.7)); relief(h.sub(.5).mul(.12).mul(fine), h2.sub(.5).mul(.12).mul(fine));
    }).ElseIf(id.equal(GLASS), () => { const n = texture(map, q.div(2.7)).rg.sub(.5); relief(n.x.mul(.012), n.y.mul(.012)); glass.assign(1); emit.assign(vec3(1, .72, .42).mul(kind.z).mul(u.night).mul(b.r.mul(.6).add(.5)));
    }).ElseIf(id.equal(NEON), () => { emit.assign(mix(c, vec3(1), .12).mul(kind.z).mul(mix(float(1.1), float(7), u.night))); c.mulAssign(.5);
    }).ElseIf(id.equal(WOOD), () => {
      const m = win.x.mul(win.x).mul(12.75), g = q.x.div(m.max(.02)), on = step(.001, win.x), k = floor(g).mul(on), e = fract(g).sub(.5).abs().sub(.5).mul(m).negate(), grain = texture(map, vec2(q.x.div(.34).add(hash(vec2(k, 2))), q.y.div(3.1))).toVar(), gap = float(1).sub(smoothstep(.003, fw.x.add(.005), e)).mul(on).mul(float(1).sub(smoothstep(.02, .08, fw.x))); c.mulAssign(hash(vec2(k, 9)).sub(.5).mul(.2).mul(on).add(1).add(grain.g.sub(.5).mul(.55)).add(wear.mul(.3))); c.mulAssign(float(1).sub(gap.mul(.75))); relief(grain.g.sub(.5).mul(.3).mul(float(1).sub(smoothstep(.003, .012, wide))), float(0)); rough.addAssign(grain.g.sub(.5).mul(.2));
    }).ElseIf(id.equal(LEAF), () => {
       
      const P = positionLocal, N3 = normalLocal.abs(), px = max(max(fwidth(P.x), fwidth(P.y)), fwidth(P.z)).toVar(), seen = float(1).sub(smoothstep(.012, .05, px)).toVar(), lawn = smoothstep(.93, .985, normalLocal.y).toVar();
      const n = b.g.mul(.35).add(b.r.mul(.3)).add(texture(map, uvm.div(1.3)).g.mul(.35)), mean = c.mul(smoothstep(.25, .78, n).mul(1.35).add(.3)).toVar(); mean.mulAssign(vec3(1).add(vec3(.35, .1, -.2).mul(a.r.sub(.5)))); rough.assign(.95);
      If(seen.greaterThan(.01), () => {
        const face = N3.y.greaterThan(max(N3.x, N3.z)).select(P.xz, N3.x.greaterThan(N3.z).select(P.zy, P.xy)).toVar();
        If(lawn.greaterThan(.5), () => { const g = texture(map, face.div(vec2(1.5, 2.1))).grad(vec2(px.div(1.5), 0), vec2(0, px.div(2.1))).g, k = texture(map, vec2(face.y, face.x).div(vec2(1.1, 1.7))).grad(vec2(px.div(1.1), 0), vec2(0, px.div(1.7))).g; mean.mulAssign(mix(float(1), smoothstep(.3, .7, g.add(k).mul(.5)).mul(1.35).add(.36), seen)); If(win.x.greaterThan(.5), () => { const f = texture(map, face.div(.31)).g, e = texture(map, vec2(face.y, face.x).div(.19)).g; mean.assign(c.mul(smoothstep(.25, .75, g.add(k).mul(.5)).mul(.3).add(smoothstep(.3, .7, f.add(e).mul(.5)).mul(.75)).add(.42))); }); }).Else(() => {
          const out = mean.mul(.2).toVar(), way = vec2(0).toVar(), leaf = (g0: any, size: number, s0: number, lit: number) => {
            const g = g0.div(size), cell = floor(g), h = hash(cell.add(s0)), h2 = hash(cell.add(s0 + 31.7)), d = fract(g).sub(vec2(h, h2).mul(.3).add(.35)), t = h.mul(41).add(h2.mul(23)), cs = cos(t), sn = sin(t), x = d.x.mul(cs).add(d.y.mul(sn)).toVar(), y = d.y.mul(cs).sub(d.x.mul(sn)).toVar(), w = px.div(size).mul(1.5).add(.03), r = vec2(x.div(.5), y.div(float(.21).sub(x.mul(.12)))).length(), on = float(1).sub(smoothstep(float(1).sub(w.mul(2)), float(1).add(w), r)).toVar();
            const tone = mean.mul(h2.mul(.75).add(lit)).mul(vec3(1).add(vec3(.3, .06, -.15).mul(h.sub(.4)))).mul(y.greaterThan(0).select(float(1.13), float(.87))); out.assign(mix(out, tone, on)); way.assign(mix(way, vec2(h.sub(.5), h2.sub(.5)), on)); };
          leaf(face, .085, 3, .28); leaf(face.add(vec2(.041, .027)), .08, 57, .45); leaf(vec2(face.x.mul(.8).add(face.y.mul(.6)), face.y.mul(.8).sub(face.x.mul(.6))), .075, 91, .62); leaf(vec2(face.x.mul(.6).sub(face.y.mul(.8)), face.y.mul(.6).add(face.x.mul(.8))).add(.03), .07, 133, .8);
          mean.assign(mix(mean, out, seen)); spin.assign(way.mul(seen).mul(16)); });
      });
        If(win.x.greaterThan(.5).and(lawn.greaterThan(.5)), () => { const lane = sin(P.x.div(win.x).mul(3.14159)); mean.assign(mix(c.mul(n.sub(.5).mul(.5).add(.98)), mean, seen).mul(smoothstep(-.12, .12, lane).sub(.5).mul(.2).add(1))); });
      c.assign(mean);
    }).ElseIf(id.equal(BLOOM), () => {
       
      const fine = texture(map, uvm.div(1.1)).g.toVar(), wob = vec2(b.r, b.g).sub(.5); const base = c.toVar(), out = vec3(.04, .085, .02).mul(b.g.mul(1.6).add(.3)).toVar();
      const heads = (g: any, s0: number, keep: number) => { const cell = floor(g), h = hash(cell.add(s0)), h2 = hash(cell.add(s0 + 31.7)), d = fract(g).sub(vec2(h, h2).mul(.44).add(.28)).length().add(fine.sub(.5).mul(.18)), r = h2.mul(.2).add(.26), on = float(1).sub(smoothstep(r.sub(.1), r.add(.04).add(fw.x.mul(2.5)), d)).mul(step(keep, h)); const tone = mix(base.mul(.6), mix(base, vec3(.74, .66, .7), .4), h2); out.assign(mix(out, tone.mul(float(1.12).sub(d.div(r).mul(.55))).mul(fine.mul(1.1).add(.45)), on)); };
      heads(vec2(q.x.mul(.82).add(q.y.mul(.57)), q.y.mul(.82).sub(q.x.mul(.57))).div(.23).add(wob.mul(2.2)), 3, .18); heads(vec2(q.x.mul(.94).sub(q.y.mul(.34)), q.y.mul(.94).add(q.x.mul(.34))).div(.26).add(wob.yx.mul(2)), 57, .3); c.assign(out); rough.assign(.95);
    }).ElseIf(id.equal(LAMP), () => {   const chase = win.x.greaterThan(.003).select(step(fract((ctx.u.time as any).mul(.45).sub(win.x)), .42).mul(.95).add(.3), float(1)); emit.assign(c.mul(u.night.mul(kind.z).mul(9).mul(chase).add(.12))); c.mulAssign(.6);
    }).ElseIf(id.equal(LED), () => {
       
      const t = ctx.u.time.mul(.09), p = q.mul(vec2(.07, .11)), n = texture(map, p.mul(.35).add(vec2(t.mul(.11), t.mul(.05)))).r, n2 = texture(map, p.mul(.8).sub(vec2(t.mul(.07), t.mul(.13)))).r, k = smoothstep(.3, .72, n.add(n2.sub(.5).mul(.6))); c.mulAssign(wear.add(1));
       
      const size = win.xy.mul(win.xy).mul(12.75).max(.02), g = q.div(size), f = fract(g), d = min(f, float(1).sub(f)).mul(size), w = fwidth(q), ln = (e: any, v: any) => float(1).sub(smoothstep(.02, v.add(.02), e)).mul(min(float(1), float(.05).div(v.max(1e-5)))), bar = max(ln(d.x, w.x), ln(d.y, w.y)), house = step(.001, win.x).toVar(), dim = mix(float(1), mix(hash(floor(g)).mul(.12).add(.74), float(1), bar), house);
      c.mulAssign(mix(vec3(1), mix(vec3(.93, 1, 1), vec3(1), bar), house).mul(dim)); rough.assign(mix(rough, mix(float(.2), float(.6), bar), house));
      emit.assign(mix(mix(vec3(.05, .2, .75), vec3(.55, .35, .95), k), vec3(1, .55, .28), smoothstep(.45, .75, n2)).mul(u.night).mul(kind.z).mul(smoothstep(.2, .6, n).mul(1.6).add(.5)).mul(dim.mul(dim)));
    }).ElseIf(id.equal(FLAG), () => { c.mulAssign(texture(map, q.mul(vec2(1.3, .6))).g.mul(.2).add(.9)); emit.assign(c.mul(.06)); rough.assign(.7);
    }).ElseIf(id.equal(WATER), () => { rough.assign(.12); spin.assign(vec2(texture(map, q.div(7).add(ctx.u.time.mul(.012))).r.sub(.5), texture(map, q.div(5).sub(ctx.u.time.mul(.015))).r.sub(.5)).mul(3)); glass.assign(1);
    }).ElseIf(id.equal(CARVE), () => {
       
      const p = vec2(abs(q.x), q.y), w = p.mul(8.6).add(texture(map, p.div(3.7)).rg.sub(.5).mul(9)).toVar(), f = (v: any) => sin(v.x.add(sin(v.y.mul(.8)).mul(1.7))).mul(sin(v.y.add(sin(v.x.mul(.7).add(1)).mul(1.7)))), n = f(w).toVar(), near = float(1).sub(smoothstep(.04, .16, max(fw.x, fw.y))).toVar();
      const dx = f(w.add(vec2(.25, 0))).sub(n).mul(step(0, q.x).mul(2).sub(1)), dy = f(w.add(vec2(0, .25))).sub(n), h = smoothstep(-.45, .3, n);
      c.mulAssign(wear.add(1)); c.mulAssign(mix(float(.9), mix(float(.62), float(1.07), h), near)); spin.assign(vec2(dx.negate(), dy.negate().mul(2).add(dx)).mul(48).mul(near));
    }).ElseIf(id.equal(ROCK), () => {
       
      const P = positionLocal, A = N.abs(), side = smoothstep(.36, .64, A.x.div(A.x.add(A.z).add(1e-4))).toVar(), level = smoothstep(.62, .88, A.y).toVar(), T = (p: any, d: number) => {   const g = p.div(d), e = g.mul(256).add(.5), f = fract(e); return texture(map, floor(e).add(f.mul(f).mul(f.mul(-2).add(3))).sub(.5).div(256)).grad(dFdx(g), dFdy(g)); }, S = (d: number, up = 1) => mix(T(vec2(P.x, P.y.mul(up)), d), T(vec2(P.z, P.y.mul(up)).add(.37 * d), d), side);
      const broad = T(P.xz.add(P.y.mul(.4)), 47).r.toVar(), t = P.y.add(P.x.mul(.31)).sub(P.z.mul(.17)).add(broad.mul(9)).toVar(), along = P.x.mul(.71).add(P.z.mul(.66)).toVar();
      const lump = mix(S(7.3), T(P.xz, 7.3), level).toVar(), beds = smoothstep(.36, .64, T(vec2(along.div(95), t.div(12)), 1).r).mul(.7).add(mix(float(.5), smoothstep(.36, .64, T(vec2(along.div(33), t.div(3.6)), 1).r), smoothstep(.4, .6, lump.r)).mul(.3)).toVar(), grain = mix(S(1.7), T(P.xz, 1.7), level).g.toVar(), crack = float(1).sub(smoothstep(.0, .045, S(17, .36).r.sub(.5).abs())).mul(float(1).sub(level.mul(.6))).mul(smoothstep(.42, .6, broad.mul(.5).add(lump.b.mul(.5))).mul(.8).add(.2)).toVar();
      const H = beds.mul(.34).add(lump.r.mul(.5)).add(grain.mul(.045)).sub(crack.mul(.12)).toVar(), grad = R1.mul(dFdx(H)).add(R2.mul(dFdy(H))).mul(over).toVar();
      const high = q.y.add(lump.r.sub(.5).mul(3)).add(broad.sub(.5).mul(2)), wet = float(1).sub(smoothstep(2.3, 3.9, high)).toVar(), grown = smoothstep(.7, .9, N.y).mul(float(1).sub(smoothstep(.5, .62, lump.r.add(float(.5).sub(q.x))))).mul(step(.02, q.x)).toVar();
      c.mulAssign(mix(float(.62), float(1.24), beds)); c.mulAssign(mix(vec3(1.05, .98, .91), vec3(.93, .98, 1.03), smoothstep(.38, .6, broad))); c.mulAssign(lump.g.mul(.5).add(.75)); c.mulAssign(grain.mul(.9).add(.55)); c.mulAssign(float(1).sub(crack.mul(.4)));
      If(win.x.greaterThan(.01), () => { c.assign(mix(c, vec3(.56, .55, .5).mul(grain.mul(.4).add(.8)), win.x.mul(smoothstep(4, 9, high)).mul(smoothstep(.42, .62, lump.b.mul(.5).add(N.y.mul(.22)).add(broad.mul(.35)))))); });
      c.assign(mix(c, c.mul(mix(vec3(.33, .35, .3), vec3(.11, .145, .075), smoothstep(.4, .56, lump.r).mul(float(1).sub(smoothstep(1.2, 2.8, high))))), wet)); c.assign(mix(c, vec3(.15, .135, .062).mul(grain.mul(1.5).add(.3)), grown.mul(.85)));
      rough.assign(mix(float(.94), float(.55), wet)); bump.assign(grad.negate().mul(min(float(1), float(1.1).div(grad.length().max(1e-4)))).mul(float(1).sub(max(grown.mul(.6), wet.mul(.45)))));
    }).ElseIf(id.equal(SPIN), () => { c.mulAssign(a.r.sub(.5).mul(.3).add(1));  
      const show = vec3(0, .33, .67).add(q.length().mul(.045)).sub((ctx.u.time as any).mul(.07)).mul(6.283).cos().mul(.5).add(.5).mul(1.5).add(.12); emit.assign(mix(c, show, win.z).mul(u.night).mul(kind.z).mul(kind.z).mul(mix(float(5), float(2.6), win.z)));
    }).Else(() => { c.mulAssign(wear.add(1)); });
     
    If(more.x.add(more.y).greaterThan(.004).and(id.lessThan(GRID).or(id.equal(CARVE)).or(id.equal(RUBBLE)).or(id.equal(GRANITE)).or(id.equal(GLAZED))), () => {
      const P = positionLocal, w = vec2(P.x.add(P.z), P.y).toVar(), T = (m: any) => texture(map, w.div(m)), n1 = T(vec2(13, 17)).r.toVar(), n2 = T(vec2(2.9, 3.7)).toVar(), run = T(vec2(3.3, 41)).b.toVar(), thin = T(vec2(1.1, 23)).b.toVar(), shade = float(1).sub(kind.w).mul(1.3).add(N.y.negate().max(0).mul(.35)).toVar();
      const k = more.x.mul(1.5).sub(.5).add(n1.sub(.5).mul(.95)).add(n2.r.sub(.5).mul(.5)).add(n2.g.sub(.5).mul(.22)).add(shade.mul(smoothstep(0, .25, more.x))).toVar(), black = smoothstep(0, .62, k).mul(smoothstep(0, .08, more.x)).mul(.93).toVar();
      const wash = smoothstep(.5, .7, run.mul(.55).add(n2.r.mul(.45))).mul(wall).mul(more.y).mul(float(.55).sub(more.x.mul(.32))); black.mulAssign(float(1).sub(wash)); c.assign(mix(c, vec3(.027, .025, .0225).mul(n2.g.mul(1.1).add(.6)), black)); rough.assign(mix(rough, float(.96), black.mul(.6)));
      const wet = smoothstep(.52, .68, thin.mul(.6).add(run.mul(.4))).mul(wall).mul(more.y).toVar(); c.mulAssign(float(1).sub(wet.mul(.42)));
      const green = smoothstep(.45, .7, n2.r.mul(.6).add(n1.mul(.4))).mul(max(smoothstep(.35, .8, N.y).mul(.6), smoothstep(-.1, -.8, normalWorld.z).mul(wall).mul(smoothstep(9, 0, P.y)).mul(.4))).mul(more.y.mul(1.4).min(1)).mul(float(1).sub(more.x.mul(.65))); c.assign(mix(c, vec3(.07, .085, .035).mul(n2.g.add(.5)), green));
    });
    c.mulAssign(kind.w);
     
    If(id.lessThan(LAMP).or(id.equal(CARVE)).or(sheet).or(id.greaterThan(ROCK).and(id.lessThan(STAINED))).and(grid.not()), () => { const n = normalWorld; emit.addAssign(c.mul(vec3(1, .76, .46)).mul(kind.z).mul(u.night).mul(exp(positionLocal.y.max(0).div(-24)).mul(2.3).add(.75)).mul(kind.w).mul(id.equal(LEAF).select(float(.8), float(.62).sub(n.y.mul(.55)).add(n.x.mul(.8).add(n.z.mul(.6)).abs().mul(.38))))); });
    { const v = positionWorld.sub(cameraPosition).normalize(), r = reflect(v, normalWorld), sky = mix(u.low as any, u.sky as any, smoothstep(0, .6, r.y)).mul(r.y.lessThan(0).select(float(.35), float(1))), fr = pow(float(1).sub(saturate(dot(v.negate(), normalWorld))), 5); emit.addAssign(sky.mul(u.bare).mul(mix(glass.mul(mix(float(.05), float(1), fr)).mul(float(1).sub(metal)), float(.55), metal).mul(mix(vec3(1), c, metal)))); }
    return c;
  })();
   
  const is = (k: number) => step(float(k).sub(.5).div(255), kind.x).mul(step(kind.x, float(k).add(.5).div(255)));
  m.positionNode = Fn(() => { const on = is(FLAG), t = ctx.u.time as any, u = q.x, w = sin(u.mul(8.5).sub(t.mul(4.6)).add(q.y.mul(1.1)).add(positionLocal.y)).mul(.75).add(sin(u.mul(15).sub(t.mul(7.7)).add(q.y.mul(2.6))).mul(.25)); const sp = is(SPIN), a = t.mul(win.x).mul(.5), cs = cos(a), sn = sin(a), go = vec3(q.x.mul(cs).sub(q.y.mul(sn)).sub(q.x), q.x.mul(sn).add(q.y.mul(cs)).sub(q.y), 0);
    return positionLocal.add(normalLocal.mul(on.mul(win.x).mul(u).mul(w).mul(win.z.mul(-2).add(1)))).add(go.mul(sp)); })();
  m.roughnessNode = rough; m.metalnessNode = metal; m.emissiveNode = emit;
  const nl = Fn(() => { const a = (ctx.u.time as any).mul(win.x).mul(.5).mul(is(SPIN)).mul(win.y), cs = cos(a), sn = sin(a), n = normalLocal; return vec3(n.x.mul(cs).sub(n.y.mul(sn)), n.x.mul(sn).add(n.y.mul(cs)), n.z); })();
  m.normalNode = transformNormalToView(nl.add(vec3(spin.x, spin.x.add(spin.y).mul(.5), spin.y).mul(.03)).add(bump.mul(float(1.6).div(bump.length().max(1.6)))).normalize());
  void abs; void exp; void positionLocal; void step; void varying; void vec4;
  return { material: m, u, map, ready };
}
