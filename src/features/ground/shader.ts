import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { BAND, BASIN, BED, DISC, DOUBLE, EDGE, FOOT, HATCH, HEAD, HIGH, LINE, MAT, PATCH, PLATE, PLOT, SURF, SYM, TACT, WIDE, ZIG } from './marks';
import { uniformArray } from '../../core/uniform'; import { wettable } from '../weather/wet'; import { W as W_ } from '../weather/state';
type N = any;
const { Fn, If, Loop, abs, attribute, cameraViewMatrix, clamp, cos, dFdx, dFdy, exp, float, floor, fract, hash, int, ivec2, length, max, min, mix, normalize, positionGeometry, positionWorld, property, select, sin, smoothstep, step, texture, uint, varying, vec2, vec3, vec4 } = TSL as any;
export const STUFF: [number, number, number, number, [number, number, number]][] = [
  [0, 1.5, .93, 1., [.098, .097, .096]],
  [2, 1.3, .92, .8, [.088, .086, .084]],
  [3, 2.4, .88, .8, [.2, .192, .176]],
  [5, 1.6, .86, 1., [.150, .073, .056]],
  [11, .43, .9, .7, [.150, .128, .118]],
  [6, 1.35, .95, 1., [.040, .064, .021]],
  [7, 1.9, .97, 1.1, [.066, .078, .032]],
  [8, 1.7, .95, 1.1, [.066, .047, .031]],
  [8, 1.3, .96, 1., [.046, .037, .023]],
  [10, 1.6, .96, .8, [.34, .28, .2]],
  [10, 1.35, .93, 1., [.170, .150, .122]],
  [13, 1.96, .85, 1., [.150, .138, .118]],
  [2, 1.1, .86, .5, [.045, .1, .06]],
  [2, 1.7, .93, 1., [.080, .079, .077]],
  [6, .8, .9, .6, [.05, .12, .034]],
  [2, .9, .92, .7, [.15, .052, .038]],
  [2, 1.1, .86, .5, [.042, .078, .14]],
  [3, 2.6, .88, .8, [.205, .197, .180]],
  [9, 1.5, .93, .9, [.170, .078, .055]],
  [3, 1.9, .86, .8, [.150, .146, .138]],
  [3, 1.3, .9, .8, [.190, .172, .146]],
  [11, .8, .8, .5, [.255, .247, .238]],
  [11, .37, .88, .9, [.17, .162, .148]],
  [1, 1.05, .93, 1.1, [.072, .072, .073]],
  [9, 1.9, .62, .8, [.058, .043, .029]],
  [12, 1.6, .93, 1.1, [.070, .064, .034]],
  [14, .9, .85, 1.1, [.330, .290, .272]],
  [12, 2.3, .95, 1.3, [.112, .100, .078]],
  [3, 2.2, .9, .8, [.110, .122, .066]],
  [11, 1.1, .82, .8, [.205, .200, .194]],
  [5, 1.6, .86, 1., [.245, .190, .122]],
  [3, 1.1, .9, .8, [.180, .140, .102]],
  [11, .52, .84, .7, [.2, .17, .16]],
  [11, .52, .84, .7, [.16, .15, .14]],
  [11, .7, .84, .5, [.12, .125, .135]],
  [11, .6, .8, .5, [.15, .07, .055]],
  [11, .6, .82, .5, [.34, .335, .32]],
  [3, 1.9, .86, .7, [.27, .262, .245]],
  [3, 1.9, .86, .7, [.2, .178, .162]],
  [2, .6, .92, .6, [.22, .105, .08]],
  [1, 1.25, .9, .9, [.235, .176, .108]],
  [1, 1.35, .92, 1., [.135, .058, .042]],
  [0, 1.35, .93, 1.1, [.106, .090, .086]],
  [11, .7, .82, .5, [.4, .385, .35]],
  [11, .9, .84, .5, [.165, .167, .172]],
];
type Laid = { course: number; long: number; joint: number; round: number; odd: number; lean: number; of: [number, number, number][] };
const PINK: [number, number, number] = [.225, .176, .158], RUST: [number, number, number] = [.178, .128, .107], MID: [number, number, number] = [.152, .15, .152], PALE: [number, number, number] = [.258, .25, .238], DUSK: [number, number, number] = [.178, .154, .146], COAL: [number, number, number] = [.062, .063, .067], GREY: [number, number, number] = [.2, .197, .19], BUFF: [number, number, number] = [.25, .205, .15];
export const LAID: Record<number, Laid> = {
  4: { course: .1, long: .1, joint: .008, round: .7, odd: .4, lean: .09, of: [[.165, .138, .128], [.135, .118, .115], [.19, .152, .136], [.12, .11, .112], [.155, .13, .118], [.2, .172, .155], [.142, .115, .106], [.168, .15, .142]] },
  22: { course: .085, long: .1, joint: .014, round: 1.6, odd: .8, lean: .16, of: [[.2, .19, .17], [.15, .145, .135], [.24, .23, .205], [.12, .118, .115], [.18, .16, .135], [.27, .26, .24], [.16, .135, .115], [.2, .195, .19]] },
  17: { course: 3.05, long: 3.05, joint: .009, round: 0, odd: -1, lean: .02, of: [[.205, .197, .18]] },
  19: { course: .42, long: .84, joint: .008, round: .25, odd: .35, lean: .07, of: [[.15, .147, .14], [.138, .135, .13], [.165, .16, .15], [.128, .127, .124], [.158, .148, .134], [.146, .143, .139], [.176, .17, .158], [.12, .119, .117]] },
  20: { course: .76, long: 1.07, joint: .006, round: .3, odd: .5, lean: .05, of: [[.152, .151, .142], [.205, .172, .128], [.17, .155, .135], [.14, .142, .14], [.19, .165, .13], [.165, .16, .148], [.21, .182, .142], [.155, .146, .13]] },
  21: { course: .4, long: .8, joint: .0035, round: .15, odd: .25, lean: .018, of: [GREY, MID, PINK, [.115, .115, .12], GREY, PALE, DUSK, MID] },
  32: { course: .152, long: .3, joint: .0042, round: .3, odd: .4, lean: .04, of: [[.27, .215, .185], [.2, .197, .195], [.3, .29, .272], [.225, .165, .138], [.262, .228, .18], [.235, .222, .21], [.25, .188, .165], [.172, .17, .172]] },
  33: { course: .102, long: .152, joint: .004, round: .34, odd: .3, lean: .04, of: [MID, COAL, GREY, BUFF, COAL, MID, PINK, PALE] },
  34: { course: .6, long: .92, joint: .0045, round: .15, odd: .2, lean: .02, of: [[.12, .125, .135], [.105, .11, .12], [.135, .139, .146], [.115, .118, .124], [.15, .152, .156], [.098, .102, .111], [.125, .128, .135], [.11, .114, .12]] },
  35: { course: .3, long: .6, joint: .003, round: .15, odd: 0, lean: .015, of: [[.155, .072, .057], [.135, .06, .05], [.175, .084, .066], [.145, .07, .058]] },
  36: { course: .3, long: .92, joint: .0035, round: .2, odd: .12, lean: .015, of: [[.34, .335, .32], [.31, .306, .296], [.37, .362, .344], [.33, .318, .298]] },
  37: { course: .6, long: .9, joint: .004, round: .1, odd: 0, lean: .025, of: [[.27, .262, .245], [.29, .282, .265], [.25, .244, .23], [.275, .26, .235]] },
  38: { course: .45, long: .6, joint: .0045, round: .15, odd: 0, lean: .04, of: [[.21, .204, .192], [.215, .165, .14], [.185, .18, .17], [.2, .155, .132], [.225, .216, .2], [.19, .15, .13], [.2, .195, .185], [.235, .185, .16]] },
  43: { course: .6, long: .675, joint: .003, round: .1, odd: .5, lean: .012, of: [[.4, .385, .35], [.37, .355, .325], [.43, .415, .38], [.385, .375, .35], [.415, .39, .34], [.36, .35, .325], [.4, .39, .365], [.44, .42, .375]] },
  44: { course: .72, long: 1.22, joint: .0045, round: .15, odd: .55, lean: .02, of: [[.165, .168, .175], [.145, .149, .157], [.185, .186, .19], [.158, .16, .163], [.2, .198, .196], [.135, .139, .147], [.172, .17, .168], [.178, .182, .19]] },
  39: { course: .1, long: .2, joint: .0026, round: .16, odd: 0, lean: .02, of: [[.2, .13, .108], [.18, .115, .095], [.215, .145, .122], [.19, .132, .112], [.17, .112, .095], [.22, .14, .112], [.185, .122, .102], [.205, .148, .127]] },
};
for (const k in LAID) { const c = LAID[k].of; STUFF[k][4] = [0, 1, 2].map(i => c.reduce((a, b) => a + b[i], 0) / c.length) as [number, number, number]; }
export const TINT: [number, number, number][] = [[.62, .615, .59], [.60, .37, .045], [.055, .17, .075], [.185, .040, .032], [.33, .225, .115], [.62, .16, .02], [.05, .2, .5], [.016, .016, .018]];
const YELLOW = { from: .25, wide: .075 };
const KERBS = [.2, .125, .19, .15];
export function groundMaterial(T: { colour: THREE.DataArrayTexture; bumps: THREE.DataArrayTexture;   sheets: THREE.DataArrayTexture; noise: THREE.DataTexture; data: THREE.DataArrayTexture }) {
  const A = uniformArray(STUFF.map(s => new THREE.Vector4(s[0], 1 / s[1], s[2], s[3]))) as N, B = uniformArray(STUFF.map(s => new THREE.Vector4(...s[4].map(v => v / .3), 0))) as N, TINTS = uniformArray(TINT.map(t => new THREE.Vector4(...t, 0))) as N;
  const every_ = STUFF.map((_, k) => LAID[k]), Q1 = uniformArray(every_.map(l => new THREE.Vector4(l?.course ?? 0, l?.long ?? 1, l?.joint ?? 0, l?.round ?? 0))) as N, Q2 = uniformArray(every_.map(l => new THREE.Vector4(Math.max(l?.odd ?? 0, 0), l?.odd === 0 ? .5 : 0, l?.lean ?? 0, l && l.odd > 0 ? 1 : 0))) as N;
  const PAL = uniformArray(every_.flatMap(l => Array.from({ length: 8 }, (_, i) => new THREE.Vector4(...(l ? l.of[i % l.of.length] : [0, 0, 0] as const), 0)))) as N;
  const gN: N = property('vec3', 'groundNormal'), gR: N = property('float', 'groundRough'), gM: N = property('float', 'groundMetal'),   gLow: N = property('float', 'groundLow'),   gDry: N = property('float', 'groundDry');
  const inside = (x: N, lo: N, hi: N, f: N): N => clamp(min(x.add(f.mul(.5)), hi).sub(max(x.sub(f.mul(.5)), lo)).div(f), 0, 1);
  const every = (x: N, on: N, per: N, f: N): N => { const I = (y: N): N => floor(y.div(per)).mul(on).add(min(fract(y.div(per)).mul(per), on)); return clamp(I(x.add(f.mul(.5))).sub(I(x.sub(f.mul(.5)))).div(f), 0, 1); };
  const turn = (p: N, a: number): N => { const c = Math.cos(a), s = Math.sin(a); return vec2(p.x.mul(c).sub(p.y.mul(s)), p.x.mul(s).add(p.y.mul(c))); };
  const dim = (c: N, by: N): N => c.mulAssign(float(1).sub(by));
  const lucky = (a: N, b: N, k: number): N => hash(uint(int(a)).mul(uint(83)).add(uint(int(b)).mul(uint(12979))).add(uint(k * 7919)));
  const piece = (x: N, odd: N, row: N, k: number): N => { const j = (i: N): N => lucky(i, row, k).sub(.5).mul(odd), i: N = floor(x).toVar(), f: N = x.sub(i), n: N = i.add(select(f.lessThan(j(i)), -1, select(f.greaterThan(j(i.add(1)).add(1)), 1, 0))).toVar(); return vec3(n, n.add(j(n)), n.add(1).add(j(n.add(1)))); };
  const colorNode = Fn(() => {
    const P: N = varying((positionGeometry as N).xz, 'vGround'), W: N = (positionWorld as N).xz, Y: N = (positionWorld as N).y, nl: N = varying(attribute('normal', 'vec4'), 'vGroundN'), up: N = normalize(nl.xyz), info: N = varying(attribute('cls', 'vec4'), 'vGroundC').mul(255).add(.5).floor().toVar();
    const px: N = vec2(dFdx(P.x), dFdx(P.y)).toVar(), py: N = vec2(dFdy(P.x), dFdy(P.y)).toVar(), foot: N = max(length(px), length(py)).toVar(), yx: N = dFdx(Y).toVar(), yy: N = dFdy(Y).toVar(), cls: N = info.x.toVar(), layer: N = int(info.w).toVar(), calm: N = smoothstep(.5, .06, foot).toVar(), close: N = smoothstep(.05, .008, foot).toVar();
    const is = (k: number): N => abs(cls.sub(k)).lessThan(.5), n1: N = texture(T.noise, W.div(97)).toVar(), n2: N = texture(T.noise, turn(W, .7).div(23)).toVar(), n3: N = texture(T.noise, turn(W, 1.9).div(5.3)).toVar();
      const grid: N = vec2(.988, .156).toVar();
    const at: N = clamp(floor(P.div(4)), vec2(0), vec2(63)), ci: N = int(at.y).mul(64).add(int(at.x)).toVar(), word: N = texture(T.data).load(ivec2(ci.shiftRight(int(2)).bitAnd(int(63)), ci.shiftRight(int(8)))).depth(layer).toVar(), sub: N = ci.bitAnd(int(3)), head: N = select(sub.equal(int(0)), word.x, select(sub.equal(int(1)), word.y, select(sub.equal(int(2)), word.z, word.w))).toVar();
    const first: N = int(head.bitAnd(uint(0x3fff))).add(int(HEAD)).toVar(), many: N = int(head.shiftRight(uint(16)).bitAnd(uint(127))).toVar(), kind: N = head.shiftRight(uint(24)).toVar(), bits = (o: number, m: number): N => float(kind.shiftRight(uint(o)).bitAnd(uint(m))), farPave: N = float(head.shiftRight(uint(14)).bitAnd(uint(1)).add(head.shiftRight(uint(23)).bitAnd(uint(1)).mul(uint(2)))).toVar();
    If(head.bitAnd(uint(0x8000)).notEqual(uint(0)), () => {
      const q: N = texture(T.data).load(ivec2(first.bitAnd(int(WIDE - 1)), first.div(int(WIDE)))).depth(layer).toVar(), f: N = P.div(4).sub(at).clamp(0, 1).toVar(), a: N = f.oneMinus().pow2().mul(.5).toVar(), c: N = f.pow2().mul(.5).toVar(), m: N = float(1).sub(a).sub(c).toVar(), wx = [a.x, m.x, c.x], wy = [a.y, m.y, c.y];
      const mine: N = select(is(2), uint(1), select(is(3).or(is(6)), uint(2), select(is(4), uint(3), select(is(8), uint(4), select(is(7), uint(5), uint(6)))))).toVar(), lo: N = vec4(0).toVar(), hi: N = vec4(0).toVar(), all: N = float(0).toVar(), of: N = q.z.shiftRight(uint(16)).bitOr(q.w.shiftLeft(uint(15))).toVar();
      for (let i = 0; i < 9; i++) { const k: N = [q.x, q.y, q.z.shiftRight(uint(8))][i >> 2].shiftRight(uint(i % 4 * 8)), g: N = of.shiftRight(uint(i * 3)).bitAnd(uint(7)), w: N = wx[i % 3].mul(wy[i / 3 | 0]).mul(i === 4 ? 1 : select(g.equal(uint(7)).or(g.equal(mine)), 1, 0)).toVar(), b = (o: number): N => float(k.shiftRight(uint(o)).bitAnd(uint(1))); all.addAssign(w); lo.addAssign(vec4(b(0), b(1), b(2), b(3)).mul(w)); hi.addAssign(vec4(b(4), b(5), b(6), b(7)).mul(w)); }
      const u: N = step(all.mul(.5), lo).dot(vec4(1, 2, 4, 8)), v: N = step(all.mul(.5), hi).dot(vec4(16, 32, 64, 128)); kind.assign(uint(u.add(v).add(.5)));
    });
    const stuff: N = float(0).toVar(), axis: N = grid.toVar(), soil: N = vec4(0).toVar(), tone = (k: number): N => B.element(int(k)).xyz, pick = (v: N, ...k: number[]): N => k.slice(0, -1).reduceRight((rest: N, s, i) => select(v.lessThan(i + .5), s, rest), float(k.at(-1)));
    const lush: N = n1.y.mul(.5).add(n2.x.mul(.42)).add(n3.w.mul(.16)).toVar();
    If(is(1), () => { stuff.assign(19); })
      .ElseIf(is(2), () => {
        const hard: N = bits(7, 1).greaterThan(.5), front: N = bits(6, 3).greaterThan(.5).and(bits(6, 3).lessThan(1.5)), w: N = foot.mul(.012).add(.02).min(.12);
        If(hard, () => { stuff.assign(select(up.y.lessThan(.9).or(bits(5, 1).greaterThan(.5)), 6, select(bits(6, 1).greaterThan(.5), 17, 13))); })
          .Else(() => { const g: N = lush.sub(select(front, .5, .56)).toVar(); stuff.assign(select(g.greaterThan(0), select(n2.y.greaterThan(.62), 6, 25), select(front, 17, 27))); soil.assign(vec4(mix(select(front, tone(17), tone(27)), mix(tone(25), tone(6), smoothstep(w.negate(), w, n2.y.sub(.62))), smoothstep(w.negate(), w, g)), 1)); });
      })
      .ElseIf(is(3).or(is(6).and(bits(6, 1).greaterThan(.5))), () => {
        const g: N = bits(6, 3).toVar(); stuff.assign(pick(g, 5, 6, 8, 6));
        If(g.lessThan(.5), () => { const w: N = foot.mul(.02).add(.03).min(.16), worn: N = n2.z.mul(.5).add(n3.w.mul(.34)).add(n1.x.mul(.22)).sub(.69).toVar(); stuff.assign(select(worn.greaterThan(0), 25, 5)); soil.assign(vec4(mix(tone(5), tone(25), smoothstep(w.negate(), w, worn)), 1)); })
          .ElseIf(abs(g.sub(2)).greaterThan(.5), () => { const w: N = foot.mul(.02).add(.02).min(.16), b: N = n2.x.mul(.5).add(n3.y.mul(.3)).add(n1.z.mul(.2)).sub(float(.665).sub(info.z.div(255).mul(.34))).toVar(); stuff.assign(select(b.greaterThan(0), 8, 6)); soil.assign(vec4(mix(tone(6), tone(8).mul(n3.w.mul(.7).add(n3.x.mul(.8)).add(.3)), smoothstep(w.negate(), w, b)), 1)); });
      })
      .ElseIf(is(4), () => { stuff.assign(select(bits(0, 1).greaterThan(.5), pick(bits(1, 3), 10, 18, 7, 26), pick(bits(1, 3), 13, 11, 3, 19))); })
      .ElseIf(is(5), () => { stuff.assign(9); }).ElseIf(is(6), () => { stuff.assign(select(bits(6, 3).greaterThan(1.5), 8, 7)); })
      .ElseIf(is(7), () => { stuff.assign(pick(bits(3, 7), 13, 12, 16, 14, 5, 18, 15, 17)); })
      .ElseIf(is(8), () => { stuff.assign(select(bits(0, 1).greaterThan(.5), pick(bits(1, 3), 4, 11, 10, 13), pick(bits(1, 3), 20, 19, 3, 21))); })
      .ElseIf(is(9), () => { stuff.assign(pick(bits(6, 3), 13, 4, 17, 3)); }).ElseIf(cls.greaterThan(10.5), () => { stuff.assign(select(cls.lessThan(11.5), pick(info.y.mod(4), 29, 17, 22, 31), 20)); });
    const paint: N = vec4(0).toVar(), coat: N = vec4(0).toVar(), iron: N = vec4(0).toVar(), ironR: N = vec2(1, 0).toVar(), blister: N = vec4(0).toVar(), blisterN: N = vec2(0).toVar(), street: N = vec4(0).toVar(), way: N = vec2(1, 0).toVar(), track: N = float(0).toVar(), drip: N = float(0).toVar(), park: N = float(0).toVar(), age: N = float(1).toVar(), ramp: N = float(0).toVar(), rim: N = float(0).toVar(), split: N = float(0).toVar();
      const kerb: N = vec4(99, 0, 0, 1).toVar(), kerbW: N = float(0).toVar(), kerbN: N = vec2(0).toVar(),   score: N = vec4(99, 0, 0, 1).toVar(),   says: N = vec2(0).toVar(), rival: N = vec3(99, 1, 0).toVar(),   mitre: N = float(0).toVar(),   reach: N = float(0).toVar();
      const patch: N = vec4(0, 1, 0, 0).toVar(),   mats: N = vec4(0).toVar(), oily: N = float(0).toVar(), salt: N = float(0).toVar();
      const wall: N = vec3(9, 0, 0).toVar();   const run: N = vec4(0, 0, 1, 0).toVar(), laidOn: N = float(0).toVar(), onTrack: N = float(0).toVar(),   blur: N = vec4(0).toVar();
    const flat: N = cls.lessThan(10.5), road: N = is(0).or(is(9)).or(is(7)), hue = (k: N): N => TINTS.element(int(k)).xyz;
    If(flat, () => { Loop({ start: int(0), end: many, type: 'int', condition: '<' }, ({ i }: N) => {
      const k: N = first.add(i), q: N = texture(T.data).load(ivec2(k.bitAnd(int(WIDE - 1)), k.div(int(WIDE)))).depth(layer).toVar(), lo = (v: N): N => float(v.bitAnd(uint(0xffff))), hi = (v: N): N => float(v.shiftRight(uint(16)));
      const a: N = vec2(lo(q.x), hi(q.x)).div(200).sub(32).toVar(), d: N = vec2(lo(q.y), hi(q.y)).div(200).sub(32).sub(a).toVar(), L: N = max(length(d), .001).toVar(), t: N = d.div(L).toVar(), r: N = vec2(t.y.negate(), t.x).toVar(), e: N = P.sub(a).toVar(), u: N = e.dot(t).toVar(), v: N = e.dot(r).toVar();
      const fu: N = max(abs(px.dot(t)).add(abs(py.dot(t))).mul(.85), .0008).toVar(), fv: N = max(abs(px.dot(r)).add(abs(py.dot(r))).mul(.85), .0008).toVar(), type: N = int(q.z.bitAnd(uint(255))).toVar(), what: N = float(q.z.shiftRight(uint(8)).bitAnd(uint(255))).toVar(), hw: N = hi(q.z).div(1000).toVar(), byte = (w: N, o: number): N => float(w.shiftRight(uint(o)).bitAnd(uint(255))), of = (n: number): N => type.equal(int(n));
      const lay = (h: N, c: N) => { const col: N = hue(h).toVar(); If(h.greaterThan(1.5).and(h.lessThan(4.5)), () => { coat.assign(vec4(mix(coat.xyz, col, c), max(coat.w, c))); }).Else(() => { paint.assign(vec4(mix(paint.xyz, col, c), max(paint.w, c))); }); };
      If(of(EDGE), () => {
        const out: N = max(max(u.negate(), u.sub(L)), 0), g: N = length(vec2(out, v)); If(g.lessThan(kerb.x), () => { kerb.assign(vec4(g, u.add(lo(q.w).div(100)), what, max(fu, fv))); kerbW.assign(hi(q.w)); kerbN.assign(r); });
        If(what.lessThan(127.5).and(length(vec2(v, out)).lessThan(5.2)).and(is(1)), () => { const m: N = abs(v).add(out.mul(.12)).toVar(); If(m.lessThan(score.x), () => { rival.assign(vec3(score.x, axis)); score.assign(vec4(m, u.add(lo(q.w).div(100)), abs(v), max(fu, fv))); says.assign(vec2(what, hi(q.w))); axis.assign(t); reach.assign(length(vec2(v, out))); }).ElseIf(m.lessThan(rival.x), () => { rival.assign(vec3(m, t)); }); });
      }).ElseIf(of(FOOT), () => { const g: N = length(vec2(max(max(u.negate(), u.sub(L)), 0), v)); If(g.lessThan(wall.x), () => { wall.assign(vec3(g, u.add(lo(q.w).div(100)), what.div(128))); });
      }).ElseIf(of(LINE).or(of(DOUBLE)), () => {
        const on: N = byte(q.w, 16).div(20).toVar(), per: N = byte(q.w, 24).div(20).toVar(), two: N = of(DOUBLE), one: N = floor(what.div(8)).mul(.025), c: N = inside(u, 0, L, fu).mul(select(two, inside(abs(v), hw.sub(one), hw, fv), inside(v, hw.negate(), hw, fv))).toVar(); If(per.greaterThan(.01), () => { c.mulAssign(every(u.add(lo(q.w).div(100)), on, per, fu)); });
        If(c.greaterThan(.002).and(is(1).not().or(onTrack.greaterThan(.5))), () => { lay(what.mod(8), c); });
      }).ElseIf(of(BED), () => {
        const wl: N = byte(q.z, 16).div(10), wr: N = byte(q.z, 24).div(10), tl: N = byte(q.w, 0).div(10), tr: N = byte(q.w, 8).div(10), f: N = byte(q.w, 16), n: N = max(f.mod(8), 1), s: N = u.add(byte(q.w, 24).div(2));
        If(u.greaterThan(-.02).and(u.lessThan(L.add(.02))).and(v.greaterThan(wl.negate().sub(.6))).and(v.lessThan(wr.add(.6))), () => {
          const side_: N = select(what.greaterThan(3.5).and(what.lessThan(4.5)), 1, smoothstep(-.6, 1.6, min(v.add(wl), wr.sub(v)))); street.assign(vec4(s, v, wl, wr)); way.assign(t); age.assign(mix(age, floor(f.div(64)), side_)); If(what.greaterThan(.5).and(is(0)).and(v.add(n3.x.sub(.5).mul(.3)).greaterThan(wl.negate().sub(.3))).and(v.add(n3.x.sub(.5).mul(.3)).lessThan(wr.add(.3))), () => { stuff.assign(what); axis.assign(r); laidOn.assign(1); run.assign(vec4(s, v.add(40), t)); });
          const w: N = tl.add(tr).div(n), c: N = abs(fract(v.add(tl).div(w)).sub(.5)).mul(w), in_: N = smoothstep(-.3, .3, v.add(tl)).mul(smoothstep(-.3, .3, tr.sub(v))); track.assign(max(track, exp(c.sub(.78).div(.34).pow2().negate()).mul(in_))); drip.assign(max(drip, exp(c.div(.32).pow2().negate()).mul(in_)));
          const pl: N = step(7.5, f.mod(16)), pr: N = step(15.5, f.mod(32)); park.assign(max(pr.mul(smoothstep(2.3, 1.9, wr.sub(v))), pl.mul(smoothstep(2.3, 1.9, wl.add(v))))); });
      }).ElseIf(of(SYM), () => {
        If(abs(v).lessThan(hw).and(u.greaterThan(0)).and(u.lessThan(L)), () => {
          const o: N = vec2(what.mod(8), floor(what.div(8))), m: N = vec2(v.div(hw).add(1).mul(.5), float(1).sub(u.div(L))), g: N = float(1).div(max(1, max(fv.div(hw.mul(2)), fu.div(L)).mul(16))), gx: N = vec2(px.dot(r).div(hw.mul(16)), px.dot(t).div(L.mul(-8))).mul(g), gy: N = vec2(py.dot(r).div(hw.mul(16)), py.dot(t).div(L.mul(-8))).mul(g);
          const look = (dx: number, dy: number): N => (texture(T.sheets, o.add(clamp(m.add(vec2(dx, dy)), .004, .996)).div(8)).depth(int(2)) as N).grad(gx, gy).x, s: N = look(0, 0).toVar();
          If(what.greaterThan(39.5).and(what.lessThan(55.5)), () => { const z: N = hw.mul(2).div(256).mul(2), k: N = smoothstep(3, .6, fv.div(z)).mul(1.1); iron.assign(vec4(smoothstep(.07, .16, s), s.sub(.2).div(.8), s.sub(look(1 / 128, 0)).mul(k), s.sub(look(0, 1 / 128)).mul(k))); ironR.assign(r); })
            .Else(() => { const k: N = clamp(max(fv.div(hw.mul(2)), fu.div(L)).mul(64), .05, .5), c: N = smoothstep(float(.5).sub(k), k.add(.5), s).mul(select(is(1).and(q.w.lessThan(uint(5))).and(onTrack.lessThan(.5)), 0, 1)); lay(byte(q.w, 0), c); }); });
      }).ElseIf(of(ZIG), () => {
        const p: N = u.add(lo(q.w).div(100)).toVar(), n: N = floor(p.div(2.15)), f: N = fract(p.div(2.15)).mul(2.15), side: N = select(n.mod(2).lessThan(.5), 1, -1), mid: N = mix(hw.negate(), hw, clamp(f.div(2), 0, 1)).mul(side), c: N = inside(u, 0, L, fu).mul(inside(f, 0, 2, fu)).mul(inside(v.sub(mid), -.05, .05, fv.add(fu.mul(.2)))); If(c.greaterThan(.002).and(is(1).not()), () => { lay(what, c); });
      }).ElseIf(of(HATCH), () => {
        If(u.greaterThan(-.1).and(u.lessThan(L.add(.1))).and(abs(v).lessThan(hw.add(.1))).and(is(1).not()), () => { const per: N = byte(q.w, 0).div(20), f: N = fu.add(fv).mul(.7), box: N = inside(u, 0, L, fu).mul(inside(v, hw.negate(), hw, fv)), rand: N = float(1).sub(inside(u, .2, L.sub(.2), fu).mul(inside(v, hw.negate().add(.2), hw.sub(.2), fv))), x: N = max(every(u.add(v).mul(.7071).add(400), .15, per, f), every(u.sub(v).mul(.7071).add(400), .15, per, f)); lay(what, box.mul(max(rand, x))); });
      }).ElseIf(of(PATCH), () => {
        const walk: N = what.greaterThan(127.5); If(select(walk, is(1).or(is(8)), is(0).or(is(9))), () => {
          const j: N = n3.x.sub(.5).mul(.16).add(n3.w.sub(.5).mul(.07)).mul(select(walk, .25, 1)), g: N = max(abs(v).sub(hw), max(u.negate(), u.sub(L))).add(j).toVar(), f: N = max(fu, fv), band: N = byte(q.w, 8).div(200), c: N = clamp(g.negate().div(f).add(.5), 0, 1).toVar();
          If(g.lessThan(.2), () => { If(c.greaterThan(.5), () => { stuff.assign(what.mod(128)); patch.x.assign(1); patch.y.assign(byte(q.w, 0).div(128)); patch.w.assign(byte(q.w, 16).div(255).mul(smoothstep(0, -.25, g))); axis.assign(t); soil.w.assign(0); }); patch.z.assign(max(patch.z, inside(g, band.negate(), band, f).mul(step(.001, band)).mul(smoothstep(.36, .56, n2.w.mul(.4).add(n3.y.mul(.6)))))); rim.assign(max(rim, inside(g, -.006, .006, f).mul(.8))); });
        });
      }).ElseIf(of(MAT), () => {
        const x: N = u.div(L).sub(.5).mul(2), y: N = v.div(hw), m: N = clamp(float(1).sub(length(vec2(x, y))).mul(1.6), 0, 1).mul(lo(q.w).div(255)).toVar(); If(m.greaterThan(.003), () => { const is_ = (n: number): N => select(abs(what.sub(n)).lessThan(.5), m, 0); mats.assign(max(mats, vec4(is_(0), is_(1), is_(2), is_(3)))); oily.assign(max(oily, is_(4))); salt.assign(max(salt, is_(5))); });
      }).ElseIf(of(SURF), () => { If(u.greaterThan(0).and(u.lessThan(L)).and(abs(v).lessThan(hw)).and(select(what.greaterThan(63.5), is(1), is(0))), () => { stuff.assign(what.mod(64)); axis.assign(r); });
      }).ElseIf(of(PLOT), () => { If(is(2), () => { const c: N = inside(u, 0, L, fu).mul(inside(v, hw.negate(), hw, fv)).toVar(); If(c.greaterThan(.004), () => { const l: N = byte(q.w, 8).div(20), r: N = byte(q.w, 16).div(20), e: N = byte(q.w, 24).div(20), bed: N = max(max(inside(v, hw.negate().sub(1), l.sub(hw), fv).mul(min(l.mul(20), 1)), inside(v, hw.sub(r), hw.add(1), fv).mul(min(r.mul(20), 1))), inside(u, L.sub(e), L.add(1), fu).mul(min(e.mul(20), 1))).toVar();
        soil.assign(vec4(mix(select(soil.w.greaterThan(.5), soil.xyz, B.element(int(stuff.add(.5))).xyz), mix(B.element(int(what.add(.5))).xyz.mul(byte(q.w, 0).div(128)), tone(8), bed), c), 1)); If(c.greaterThan(.5), () => { stuff.assign(select(bed.greaterThan(.5), 8, what)); axis.assign(t); }); }); });
      }).ElseIf(of(BAND), () => { const on: N = byte(q.w, 16), ok: N = select(is(1), on.mod(4).greaterThan(1.5), select(is(0), on.mod(8).greaterThan(3.5), on.mod(2).greaterThan(.5).and(is(2).or(is(3)).not()))); If(ok.and(u.greaterThan(-.02)).and(u.lessThan(L.add(.02))), () => { const tar: N = what.lessThan(.5).or(what.equal(13)).or(what.equal(23)).or(what.greaterThan(39.5).and(what.lessThan(42.5))), hv: N = hw.add(select(tar, n3.x.sub(.5).mul(.22).add(n3.w.sub(.5).mul(.1)), 0)).toVar(), c: N = inside(v, hv.negate(), hv, fv).toVar(); blur.assign(mix(blur, vec4(B.element(int(what.add(.5))).xyz.mul(.3), 1), c));
        If(abs(v).lessThan(hv), () => { stuff.assign(what); soil.w.assign(0); laidOn.assign(1); onTrack.assign(select(abs(what.sub(40.5)).lessThan(1), 1, 0)); run.assign(select(on.greaterThan(7.5), vec4(v.add(40), u.add(lo(q.w).div(100)), r), vec4(u.add(lo(q.w).div(100)), v.add(40), t))); }); });
      }).ElseIf(of(DISC), () => { const c: N = inside(length(e), -1, hw, max(fu, fv)); If(what.greaterThan(1.5), () => { lay(float(0), c); }).ElseIf(c.greaterThan(.5), () => { stuff.assign(select(what.lessThan(.5), 18, 5)); soil.w.assign(0); });
      }).ElseIf(of(BASIN), () => { If(is(1).or(is(8)), () => { const g: N = max(abs(v).sub(hw), max(u.negate(), u.sub(L))).toVar(); If(g.lessThan(0), () => { stuff.assign(select(what.lessThan(1.5), 7, select(what.lessThan(2.5), 10, 25))); ramp.assign(1); }); rim.assign(max(rim, inside(g, -.02, .012, max(fu, fv)))); });
      }).ElseIf(of(PLATE).or(of(TACT)), () => { If(is(1).or(is(8)), () => {
        const lone: N = of(TACT), flare: N = select(lone, 0, q.w.toFloat().div(100)); If(u.greaterThan(-.3).and(u.lessThan(L)).and(abs(v).lessThan(hw.add(flare.mul(float(1).sub(clamp(u.div(L), 0, 1)))))), () => { ramp.assign(1); });
        const red: N = select(lone, abs(what.sub(1)).lessThan(.5), what.greaterThan(2.5)), some: N = select(lone, true, what.greaterThan(.5).and(abs(what.sub(2)).greaterThan(.5))), rib: N = lone.and(what.greaterThan(1.5)), c: N = select(lone, inside(u, 0, L, fu), inside(u, .2, select(red, 1.4, 1.0), fu)).mul(inside(abs(v), -1, hw, fv)).toVar();
        If(some.and(c.greaterThan(.01)), () => { const w: N = vec2(u.sub(select(lone, 0, .2)), v.add(hw)), g: N = select(rib, vec2(fract(w.x.div(.05)).sub(.5), 0), fract(w.div(.0667)).sub(.5)), z: N = length(g), near: N = smoothstep(.03, .008, max(fu, fv)), j: N = max(every(w.x, .006, .4, fu), every(w.y, .006, .4, fv)).toVar(), id: N = floor(w.div(.4)), worn: N = hash(id.x.add(50).mul(83).add(id.y.add(50).mul(1297)).add(a.x.mul(7)).toUint());
          blister.assign(vec4(select(red, vec3(.185, .062, .048), select(rib, vec3(.2, .19, .17), vec3(.33, .262, .15))).mul(worn.mul(.45).add(.68)).mul(float(1).sub(j.mul(.75))).mul(mix(1, smoothstep(.42, .26, z).mul(.62).add(.58), near)), c)); blisterN.assign(t.mul(g.x).add(r.mul(g.y)).mul(smoothstep(.44, .3, z).mul(smoothstep(.12, .24, z)).mul(near)).mul(3.2)); iron.assign(vec4(0)); }); }); });
    }); });
    const kerbKind: N = kerb.z.mod(4).toVar(), paveKind: N = floor(select(score.x.lessThan(9), says.x, kerb.z).div(4)).mod(8).toVar(), yellow: N = floor(kerb.z.div(32)).mod(4).toVar(), ticks: N = kerbW.mod(4).toVar(), gutter: N = floor(kerbW.div(4)).mod(4).toVar(), kerbWide: N = pick(kerbKind, ...KERBS).toVar(), onKerb: N = select(is(1).and(kerb.x.lessThan(4)), inside(kerb.x, -1, kerbWide, max(kerb.w, .001)), 0).toVar(), stone: N = onKerb.greaterThan(.5).toVar();
      const look_: N = floor(select(score.x.lessThan(9), says.y, kerbW).div(16)).mod(8), banded: N = floor(kerbW.div(128)).mod(2).greaterThan(.5),   corner: N = smoothstep(.015, .035, abs(rival.y.mul(axis.y).sub(rival.z.mul(axis.x)))).mul(step(rival.x, 9)).toVar();
    If(is(1).and(score.x.lessThan(9)), () => { const f: N = max(score.w, .001); mitre.assign(max(inside(rival.x.sub(score.x).mul(.7), -1, .007, f).mul(corner), inside(reach, 5.185, 5.3, f))); });
    const inBand: N = float(0).toVar();
    If(is(1).and(score.x.lessThan(9)).and(patch.x.lessThan(.5)).and(laidOn.lessThan(.5)).and(float(0).greaterThan(1)), () => { const g: N = kerb.x; stuff.assign(pick(paveKind, 1, pick(look_, 19, 34, 37, 38, 21, 32), 19, 20, 21, 3, 17, 1)); If(banded.and(g.greaterThan(kerbWide)).and(g.lessThan(kerbWide.add(.6))).and(ramp.lessThan(.5)), () => {   stuff.assign(39); inBand.assign(1); laidOn.assign(1); run.assign(vec4(g.sub(kerbWide).add(40), kerb.y, kerbN)); }); If(paveKind.greaterThan(6.5).and(g.lessThan(n3.y.mul(.16).add(1.55))).and(ramp.lessThan(.5)), () => { stuff.assign(select(n2.z.mul(.5).add(n3.x.mul(.5)).greaterThan(.56), 25, 5)); }); });
    If(is(1).and(bits(5, 1).greaterThan(.5)).and(score.x.greaterThan(3.3)).and(ramp.lessThan(.5)).and(patch.x.lessThan(.5)), () => {
      const w: N = foot.mul(.02).add(.02).min(.16), b: N = n2.x.mul(.5).add(n3.y.mul(.3)).add(n1.z.mul(.2)).sub(.5).toVar(); cls.assign(3); stuff.assign(select(b.greaterThan(0), 8, 6)); soil.assign(vec4(mix(tone(6), tone(8).mul(n3.w.mul(.7).add(n3.x.mul(.8)).add(.3)), smoothstep(w.negate(), w, b)), 1)); });
    If(is(0).and(gutter.greaterThan(1.5)).and(kerb.x.lessThan(.32)), () => { stuff.assign(4); axis.assign(vec2(kerbN.y, kerbN.x.negate())); laidOn.assign(1); run.assign(vec4(kerb.x, kerb.y, kerbN)); });
    If(stone, () => { stuff.assign(pick(kerbKind, 29, 17, 22, 31)); });
    const ragged: N = n3.x.mul(.45).add(n3.w.mul(.4)).add(n2.y.mul(.25)).toVar(), litterEdge: N = mats.yzw.sub(ragged.sub(.2)).toVar();
    If(litterEdge.x.greaterThan(0).and(mats.y.greaterThan(.003)).and(foot.lessThan(.2)), () => { stuff.assign(7); soil.w.assign(0); }).ElseIf(litterEdge.y.greaterThan(0).and(mats.z.greaterThan(.003)).and(foot.lessThan(.2)), () => { stuff.assign(24); soil.w.assign(0); });
    const isStuff = (...k: number[]): N => k.map(v => abs(stuff.sub(v)).lessThan(.5)).reduce((a: N, b: N) => a.or(b)), q1: N = Q1.element(int(stuff.add(.5))).toVar(), q2: N = Q2.element(int(stuff.add(.5))).toVar(), slabbed: N = q1.x.greaterThan(.01).and(stone.not()).and(cls.lessThan(10.5)).toVar();
    const slabC: N = vec3(1).toVar(), slabJ: N = float(0).toVar(), slabN: N = vec2(0).toVar(), slabCrack: N = float(0).toVar(), slabLow: N = float(0).toVar(), slabId: N = float(.5).toVar(), slabUV: N = vec2(0).toVar(), slabAx: N = vec2(1, 0).toVar(), slabHigh: N = float(1).toVar();
    If(slabbed, () => {
      const own: N = laidOn.greaterThan(.5).and(patch.x.lessThan(.5)).toVar(), by: N = is(1).and(score.x.lessThan(9)).and(patch.x.lessThan(.5)).and(own.not()).toVar(), eu: N = select(own, run.zw, select(by.or(is(2)).or(patch.x.greaterThan(.5)), axis, grid)).toVar(), ev: N = select(by, vec2(eu.y, eu.x.negate()), vec2(eu.y.negate(), eu.x)).toVar(), at_: N = select(own, run.xy, select(by, vec2(score.y, score.z.sub(kerbWide).add(40)), vec2(W.dot(eu), W.dot(ev)))).toVar();
      const small: N = is(1).and(abs(paveKind.sub(2)).lessThan(.5)).and(isStuff(19)), S: N = select(small, vec2(.4, .4), q1.xy).toVar(), odd: N = q2.x, step_: N = select(small, 0, q2.y), joint: N = q1.z, dx: N = vec2(px.dot(eu), px.dot(ev)).toVar(), dy: N = vec2(py.dot(eu), py.dot(ev)).toVar();
      const find = (p: N): { c: N; r: N } => { const c: N = piece(p.x.div(S.x), odd.mul(.35), float(1), 1).toVar(), r: N = piece(p.y.div(S.y).add(select(odd.greaterThan(.01), lucky(c.x, float(3), 1), c.x.mod(2).mul(step_))), odd, c.x, 2).toVar(); return { c, r }; };
      const paletted = (c: N, r: N): N => PAL.element(int(stuff.add(.5)).mul(8).add(int(lucky(c.x, r.x, 3).mul(7.999)))).xyz.mul(lucky(c.x, r.x, 4).sub(.5).mul(.3).add(1)).mul(lucky(floor(c.x.div(9)), floor(r.x.div(5)), 5).sub(.5).mul(.14).add(1));
      const m = find(at_), fray: N = (texture(T.noise, W.div(.61)) as N).grad(px.div(.61), py.div(.61)).toVar(), a: N = vec2(at_.x.div(S.x).sub(m.c.y).mul(S.x), at_.y.div(S.y).add(select(odd.greaterThan(.01), lucky(m.c.x, float(3), 1), m.c.x.mod(2).mul(step_))).sub(m.r.y).mul(S.y)).toVar(), b: N = vec2(m.c.z.sub(m.c.y).mul(S.x), m.r.z.sub(m.r.y).mul(S.y)).sub(a).toVar(), e: N = min(a, b).toVar();
      const rad: N = q1.w.mul(.022).add(.001).toVar(), edge: N = rad.sub(max(rad.sub(e.x), rad.sub(e.y)).min(0)).sub(length(max(rad.sub(e), 0))).add(fray.x.sub(.5).mul(q1.w.mul(.011).add(.0012))).add(fray.w.sub(.5).mul(.003)).toVar(), h2: N = lucky(m.c.x, m.r.x, 6).toVar(), mid: N = a.sub(b).mul(.5).toVar();
      slabId.assign(lucky(m.c.x, m.r.x, 7)); slabUV.assign(at_); slabAx.assign(eu);
      const far: N = select(length(dx).greaterThan(length(dy)), dx, dy).toVar(), thin: N = select(length(dx).greaterThan(length(dy)), dy, dx).toVar(), fuv: N = max(abs(far).div(4), abs(thin)).add(.0006).toVar(), sum: N = vec4(0).toVar();
      Loop({ start: int(0), end: int(4), type: 'int', condition: '<' }, ({ i }: N) => { const p: N = at_.add(far.mul(float(i).add(.5).div(4).sub(.5))).toVar(), f = find(p), x: N = p.x.div(S.x), y: N = p.y.div(S.y).add(select(odd.greaterThan(.01), lucky(f.c.x, float(3), 1), f.c.x.mod(2).mul(step_))), g: N = vec2(min(x.sub(f.c.y), f.c.z.sub(x)).mul(S.x), min(y.sub(f.r.y), f.r.z.sub(y)).mul(S.y)), j: N = clamp(vec2(joint).add(fuv.mul(.5)).sub(g).div(fuv), 0, 1).mul(min(joint.mul(2).div(fuv), 1)); sum.addAssign(vec4(paletted(f.c, f.r), max(j.x, j.y))); });
      sum.divAssign(4); const near_: N = smoothstep(.006, .0015, max(fuv.x, fuv.y)).toVar(), gone: N = max(smoothstep(.45, 1.3, fuv.x.div(S.x)), smoothstep(.45, 1.3, fuv.y.div(S.y))).toVar(), mean: N = B.element(int(stuff.add(.5))).xyz.mul(.3);
      slabC.assign(mix(mix(sum.xyz, paletted(m.c, m.r), near_), mean, gone).div(max(mean, vec3(.001)))); const real: N = clamp(joint.add(foot.mul(.5)).sub(edge).div(max(foot, .0006)), 0, 1); slabJ.assign(mix(mix(sum.w, real, near_), joint.mul(2).div(S.x).add(joint.mul(2).div(S.y)), gone));
      const lean: N = vec2(lucky(m.c.x, m.r.x, 8), lucky(m.c.x, m.r.x, 9)).sub(.5).mul(q2.z).toVar(), sh: N = q1.w.mul(.014).add(.0025), rim_ = (d: N): N => exp(d.sub(joint).max(0).div(sh).negate()), belly: N = mid.div(S).mul(q1.w.mul(.22));
      const tilt: N = lean.add(vec2(rim_(b.x).sub(rim_(a.x)), rim_(b.y).sub(rim_(a.y))).mul(q1.w.mul(.5).add(.1))).add(belly).add(vec2(fray.y.sub(.5), fray.w.sub(.5)).mul(q1.w.mul(.07))).mul(smoothstep(.02, .003, foot)); slabN.assign(eu.mul(tilt.x).add(ev.mul(tilt.y)));
      slabLow.assign(clamp(mid.dot(lean).mul(-22).add(smoothstep(.1, 0, edge).mul(.3)), 0, 1)); slabHigh.assign(clamp(edge.sub(joint).div(q1.w.mul(.02).add(.004)), 0, 1).mul(.55).add(h2.mul(.25)).add(.1));
      const fate: N = lucky(m.c.x, m.r.x, 17).toVar(); If(q1.x.lessThan(.35).and(isStuff(39, 35, 36).not()), () => { If(fate.lessThan(.03), () => { slabLow.assign(1); slabHigh.mulAssign(.35); slabC.mulAssign(.72); }).ElseIf(fate.lessThan(.05), () => { slabC.mulAssign(1.45); }).ElseIf(fate.lessThan(.058).and(isStuff(4, 22, 32)), () => { slabC.assign(vec3(.32)); slabN.mulAssign(.2); }); })
        .Else(() => {   const n: N = select(a.x.lessThan(b.x), 0, 1).add(select(a.y.lessThan(b.y), 0, 2)), chip: N = e.x.add(e.y).add(fray.x.sub(.5).mul(.05)).sub(.05); slabJ.assign(max(slabJ, smoothstep(.006, -.006, chip).mul(step(.9, lucky(m.c.x.mul(4).add(n), m.r.x, 18))).mul(near_).mul(.8))); });
      slabJ.assign(max(slabJ, mitre.mul(own.select(0, 1))));
      const crack = (seed: number): N => { const w: N = lucky(m.c.x, m.r.x, seed).mul(3.1416), n: N = vec2(cos(w), sin(w)), o: N = lucky(m.c.x, m.r.x, seed + 1).sub(.5).mul(.36).mul(S.x); return abs(mid.dot(n).sub(o).add(n3.w.sub(.5).mul(.1)).add(fray.x.sub(.5).mul(.03))); };
      const broken: N = lucky(m.c.x, m.r.x, 10), one: N = select(q1.x.lessThan(.35), 2, select(isStuff(21, 34, 36, 37), .985, select(isStuff(20), .9, .88))); If(broken.greaterThan(one).and(foot.lessThan(.05)), () => { const f: N = max(foot, .001), d: N = crack(11); slabCrack.assign(clamp(float(.0024).add(f.mul(.5)).sub(d).div(f), 0, 1)); If(broken.greaterThan(one.add(1).mul(.5)), () => { slabCrack.assign(max(slabCrack, clamp(float(.002).add(f.mul(.5)).sub(crack(13)).div(f), 0, 1))); slabLow.addAssign(.4); }); });
    });
    const sid: N = int(stuff.add(.5)), sA: N = A.element(sid).toVar(), sB: N = B.element(sid).toVar(), laid: N = isStuff(3, 11, 30).toVar(), upright: N = cls.greaterThan(10.5);
    const tang: N = vec2(up.z.negate(), up.x), wx: N = select(upright, vec2(px.dot(tang), yx), px), wy: N = select(upright, vec2(py.dot(tang), yy), py), w0: N = select(upright, vec2(W.dot(tang), Y), W);
    const ax: N = select(laid, axis, vec2(.9211, .3894)).toVar(), into = (p: N): N => vec2(p.dot(ax), p.dot(vec2(ax.y.negate(), ax.x))), uA: N = into(w0).mul(sA.y).add(select(slabbed, vec2(slabId.mul(37), slabId.mul(91).fract()), vec2(0))).toVar(), gxA: N = into(wx).mul(sA.y).toVar(), gyA: N = into(wy).mul(sA.y).toVar(), spin = (p: N): N => vec2(p.x.mul(-.5735).sub(p.y.mul(.8192)), p.x.mul(.8192).sub(p.y.mul(.5735)));
    const uB: N = select(laid, uA, spin(uA).mul(.83).add(vec2(.37, .61))), gxB: N = select(laid, gxA, spin(gxA).mul(.83)), gyB: N = select(laid, gyA, spin(gyA).mul(.83)), lay: N = int(sA.x);
    const look = (t: THREE.DataArrayTexture, p: N, x: N, y: N): N => (texture(t, p).depth(lay) as N).grad(x, y), bA: N = look(T.bumps, uA, gxA, gyA).toVar(), bB: N = look(T.bumps, uB, gxB, gyB).toVar(), k0: N = select(laid, 0, smoothstep(.3, .7, n2.z.mul(.75).add(n3.x.mul(.25)).add(bB.z.sub(bA.z).mul(.35)))).toVar();
    const tex: N = mix(look(T.colour, uA, gxA, gyA).xyz, look(T.colour, uB, gxB, gyB).xyz, k0).toVar(), high: N = select(slabbed, mix(bA.z, bB.z, k0).mul(.35).add(slabHigh.mul(.65)), mix(bA.z, bB.z, k0)).toVar(), col: N = tex.mul(select(soil.w.greaterThan(.5), soil.xyz, sB.xyz)).toVar(), rough: N = sA.z.add(high.sub(.5).mul(-.1)).toVar(), metal: N = float(0).toVar(), low: N = float(.2).toVar();
    If(blur.w.greaterThan(.01), () => { col.assign(mix(col, blur.xyz.div(blur.w).mul(tex.div(.3)), blur.w.mul(smoothstep(.05, .2, foot)))); });
    const nA: N = bA.xy.sub(.5).mul(2), nB0: N = bB.xy.sub(.5).mul(2), nB: N = select(laid, nB0, vec2(nB0.x.mul(-.5735).add(nB0.y.mul(.8192)), nB0.x.mul(-.8192).sub(nB0.y.mul(.5735)))), nt: N = mix(nA, nB, k0).mul(sA.w), bump: N = ax.mul(nt.x).add(vec2(ax.y.negate(), ax.x).mul(nt.y)).toVar();
      const sheet = (k: number, p: N, f: N): N => (texture(T.sheets, p).depth(int(k)) as N).grad(vec2(f, 0), vec2(0, f));
    const skid: N = float(0).toVar(), aged: N = age.div(3).mul(.7).add(smoothstep(.36, .62, texture(T.noise, W.div(430).add(.21)).grad(px.div(430), py.div(430)).x).mul(.3)).toVar(), hole: N = float(0).toVar();
    If(is(0), () => {
      const whole: N = patch.x.oneMinus().mul(select(slabbed, 0, 1)), on: N = select(street.z.greaterThan(.1), street.xy, W).toVar(), tarry: N = isStuff(0, 23, 13, 1, 40, 41, 42).toVar(), bare: N = select(tarry, 1, .25).toVar(), side: N = vec2(way.y.negate(), way.x);
      const w4: N = sheet(0, on.div(16), foot.div(16).mul(.6)).toVar(), tar: N = smoothstep(.5, .95, w4.x).mul(smoothstep(.6, .68, n1.x.mul(.5).add(n2.y.mul(.5)).add(aged.mul(.08)))).mul(smoothstep(.4, .52, n3.y.mul(.6).add(n2.w.mul(.4)))).mul(.8).mul(whole).mul(bare).toVar(), open: N = w4.y.mul(smoothstep(.40, .62, n1.z.mul(.5).add(n2.w.mul(.5)).add(aged.mul(.2)).sub(.06))).mul(whole).mul(bare).toVar();
      hole.assign(w4.z.mul(smoothstep(.67, .74, n1.y.mul(.6).add(n2.x.mul(.4)).add(aged.mul(.16)))).mul(smoothstep(1.5, .5, kerb.x)).mul(whole).mul(step(1.5, age)).mul(select(tarry, 1, 0)));
      col.mulAssign(n1.x.sub(.5).mul(.34).add(n2.x.sub(.5).mul(aged.mul(.2).add(.2))).add(n3.y.sub(.5).mul(.12)).add(1)); col.mulAssign(mix(.86, 1.1, aged)); If(tarry, () => { rough.subAssign(track.mul(.07)); });
      const rub: N = texture(T.noise, vec2(on.x.div(47), on.y.div(2.3).add(on.x.div(310)))).grad(vec2(px.dot(way).div(47), px.dot(side).div(2.3)), vec2(py.dot(way).div(47), py.dot(side).div(2.3))).toVar(); skid.assign(smoothstep(.55, .78, rub.x.mul(.74).add(n2.w.mul(.26))).mul(track.mul(.7).add(.3)).mul(smoothstep(.35, .06, foot)));
      dim(col, skid.mul(.26).mul(bare)); col.mulAssign(track.mul(.13).mul(bare).add(1)); dim(col, drip.mul(aged.mul(.18).add(.16)).mul(n2.y.add(.5))); rough.subAssign(skid.mul(.08)); rough.subAssign(drip.mul(.05));
      If(hole.greaterThan(.01), () => { const k: N = clamp(hole.mul(1.6), 0, 1).toVar(); If(slabbed.not(), () => { col.assign(mix(col, vec3(.060, .055, .048).mul(tex.div(.3).mul(.8).add(.2)).mul(n3.w.mul(.7).add(.7)), k.mul(.9))); }); dim(col, smoothstep(.02, .2, hole).mul(smoothstep(.7, .3, hole)).mul(.5)); const to = (d: number, e: number): N => sheet(0, on.add(vec2(d, e)).div(16), foot.div(16).mul(.6)).z.sub(w4.z).mul(hole.div(max(w4.z, .01))), dx: N = to(.016, 0), dy: N = to(0, .016); bump.addAssign(way.mul(dx).add(side.mul(dy)).mul(1.9));   rough.assign(mix(rough, .97, k)); low.addAssign(k); });
      col.assign(mix(col, vec3(.017, .017, .018).mul(tex.x.div(.3).mul(.4).add(.6)), tar.mul(.9))); rough.assign(mix(rough, .5, tar.mul(.85))); bump.mulAssign(float(1).sub(tar.mul(.75))); split.assign(max(tar.mul(.8), open.mul(calm).mul(.8)));
      dim(col, open.mul(.62).mul(calm)); low.addAssign(open.mul(.1));
      const oil: N = clamp(w4.w.mul(park.mul(.9).add(aged.mul(.3)).add(.12)).add(park.mul(smoothstep(.5, .9, n3.x)).mul(.22)), 0, 1).mul(whole).toVar(); dim(col, oil.mul(.62)); rough.subAssign(oil.mul(.25));
      low.addAssign(track.mul(.1).mul(aged)); low.subAssign(smoothstep(1., 2.6, kerb.x).mul(.22)); low.subAssign(select(isStuff(4, 22, 32, 33), high.sub(.55).mul(1.1), 0));
      const g: N = kerb.x; If(g.lessThan(3), () => {
        const seal: N = inside(g, -1, .11, max(kerb.w, .004)).mul(select(abs(gutter.sub(1)).lessThan(.5), 1, 0)); col.assign(mix(col, vec3(.02, .02, .021), seal.mul(.85))); rough.assign(mix(rough, .5, seal.mul(.8)));
        const dirt: N = exp(g.div(.16).negate()).mul(n3.x.mul(.9).add(.45)).min(1).toVar(), grit: N = smoothstep(.42, .9, dirt.mul(.75).add(high.oneMinus().mul(.35)).add(n3.w.mul(.2))).mul(smoothstep(.45, .1, g)); dim(col, dirt.mul(.5)); dim(col, smoothstep(.9, .2, g).mul(.14)); col.assign(mix(col, vec3(.052, .043, .031).mul(n3.w.mul(.8).add(.5)), grit.mul(.75))); rough.assign(mix(rough, .95, grit));
        const moss: N = smoothstep(.6, .75, n2.z.mul(.6).add(n3.y.mul(.3)).add(n3.w.mul(.15))).mul(smoothstep(.16, .03, g)).mul(smoothstep(.3, .7, high.oneMinus().add(.15))); col.assign(mix(col, vec3(.045, .062, .016), moss.mul(.8))); low.addAssign(smoothstep(.95, .1, g).mul(.95)); });
      If(yellow.greaterThan(.5).and(g.lessThan(1)), () => { const f: N = max(kerb.w, .001), Q = YELLOW, c: N = max(inside(g, Q.from, Q.from + Q.wide, f), inside(g, Q.from + Q.wide * 2, Q.from + Q.wide * 3, f).mul(step(1.5, yellow))); paint.assign(vec4(mix(paint.xyz, hue(float(1)), c), max(paint.w, c))); });
    });
    const kerbStreak: N = float(0).toVar(); If(is(1).or(is(8)).or(is(4).and(isStuff(19, 13, 3))), () => {
      const w4: N = sheet(1, W.div(9), foot.div(9).mul(.7)).toVar(), busy: N = select(is(1), select(isStuff(20, 21, 32, 33, 34), 1, select(isStuff(19, 37, 38), .75, .4)), .7).toVar();
      col.mulAssign(n1.x.sub(.5).mul(.24).add(n2.x.sub(.5).mul(.34)).add(n3.y.sub(.5).mul(.2)).add(.98)); const damp: N = smoothstep(.58, .85, n2.w.mul(.6).add(n3.x.mul(.4))); dim(col, damp.mul(.26)); low.addAssign(damp.mul(.25));
      If(isStuff(1, 13).and(stone.not()), () => { const old: N = smoothstep(.42, .58, n1.y.mul(.55).add(n2.z.mul(.45))).toVar(); col.mulAssign(old.mul(.22).add(.86)); dim(col, w4.y.mul(old.mul(.7).add(.15)).mul(.65)); split.assign(max(split, w4.y.mul(.5)));   dim(col, inside(kerb.x, .55, .568, max(kerb.w, .001)).mul(step(kerb.x, 3)).mul(step(.5, n1.z)).mul(.4)); });
      If(foot.lessThan(.06), () => { const many: N = busy.mul(smoothstep(.3, .75, n2.x.mul(.5).add(n1.z.mul(.5))).mul(.42).add(.1)), sum: N = float(0).toVar(), hue_: N = float(0).toVar(); for (const [per, off, k] of [[.17, 0, 31], [.29, 7.3, 37]] as const) { const p: N = W.add(off).div(per).toVar(), id: N = floor(p).add(3e4).toVar(), h: N = lucky(id.x, id.y, k).toVar(), at_: N = vec2(lucky(id.x, id.y, k + 1), lucky(id.x, id.y, k + 2)).mul(.6).add(.2), e: N = fract(p).sub(at_).mul(per), r: N = h.div(many).mul(.008).add(.007), c: N = smoothstep(0, max(foot, .0015).negate(), length(e.mul(vec2(1, h.mul(6).add(.75)))).add(n3.w.sub(.5).mul(.008)).sub(r)).mul(step(h, many)).toVar(); hue_.assign(mix(hue_, step(.72, lucky(id.x, id.y, k + 3)), c)); sum.assign(max(sum, c)); }
        sum.mulAssign(smoothstep(.06, .02, foot)); const old: N = mix(vec3(.05, .047, .044), vec3(.24, .232, .22), hue_); col.assign(mix(col, old, sum.mul(select(stone, .3, .8)))); rough.assign(mix(rough, .8, sum)); });
      const film: N = smoothstep(.35, .75, n2.z.mul(.35).add(n3.x.mul(.45)).add(n3.w.mul(.2))).mul(busy).toVar(); dim(col, film.mul(.24)); col.assign(mix(col, vec3(.075, .07, .062), film.mul(.16)));
      dim(col, w4.w.mul(.42).mul(busy)); rough.subAssign(w4.w.mul(.1)); const moss: N = w4.z.mul(smoothstep(.52, .72, n1.w.mul(.4).add(n2.y.mul(.6)))).mul(select(isStuff(32, 33, 34, 35, 36, 21), .12, select(is(1), .3, .7))).mul(ramp.oneMinus()).toVar(); col.assign(mix(col, vec3(.050, .066, .020).mul(tex.y.div(.3)), moss.mul(.55))); });
    If(slabbed, () => {
      col.mulAssign(slabC); bump.addAssign(slabN); const fill: N = mix(vec3(.05, .045, .037), vec3(.045, .064, .017), smoothstep(0, .2, n2.y.mul(.6).add(n3.w.mul(.4)).sub(select(isStuff(32, 33, 34, 35, 36, 21), .66, .52)))); const j: N = slabJ.mul(.92); col.assign(mix(col, fill, j)); rough.assign(mix(rough, .97, j)); bump.mulAssign(float(1).sub(j.mul(.8))); dim(col, slabCrack.mul(.8)); low.addAssign(slabLow.mul(.5)); });
    If(stone, () => {
      const per: N = pick(kerbKind, 1.22, .915, 1.05, .9), id: N = floor(kerb.y.div(per)), h: N = hash(id.add(800).mul(53).add(kerbKind.mul(977)).toUint()), f: N = max(kerb.w, .001), j: N = every(kerb.y, .009, per, f).toVar(), front: N = exp(kerb.x.div(.018).negate()).toVar(); col.mulAssign(h.sub(.5).mul(.36).add(1)); col.mulAssign(n3.y.mul(.3).add(.82)); dim(col, j.mul(.66)); dim(col, inside(kerb.x, kerbWide.sub(.012), kerbWide.add(.004), f).mul(.55));
      bump.addAssign(kerbN.mul(front.mul(.8).mul(smoothstep(.06, .01, foot)))); col.mulAssign(front.mul(.16).add(1)); const rub: N = smoothstep(.62, .8, n3.x.mul(.6).add(n2.z.mul(.4))).mul(smoothstep(.09, .0, kerb.x)); dim(col, rub.mul(.45)); low.assign(0);
      If(ticks.greaterThan(.5), () => { const c: N = max(every(kerb.y, .075, 3, f), every(kerb.y.add(.2), .075, 3, f).mul(step(1.5, ticks))).mul(onKerb); paint.assign(vec4(mix(paint.xyz, hue(float(1)), c), max(paint.w, c))); }); });
    If(is(1).or(is(8)), () => { dim(col, rim.mul(.6)); });
    If(is(2).or(is(3)).or(is(6)).or(is(4)).or(is(5)).or(is(7)).or(is(9)).or(is(1).and(isStuff(5, 25))), () => {
      col.mulAssign(n1.x.sub(.5).mul(.36).add(n2.x.sub(.5).mul(.32)).add(n3.y.sub(.5).mul(.2)).add(1)); const grass: N = isStuff(5, 6, 25, 14);
      If(isStuff(5, 6), () => {   col.assign(mix(col, col.mul(vec3(1.35, 1.1, 1)), smoothstep(.5, .8, n1.y.mul(.55).add(n2.y.mul(.45))).mul(.45))); col.assign(mix(col, col.mul(vec3(.62, .78, .6)), smoothstep(.55, .3, n1.y.mul(.6).add(n2.z.mul(.4))).mul(.7))); });
      If(isStuff(5, 6, 25).and(foot.lessThan(.1)), () => { const l: N = sheet(1, W.div(6.5).add(.3), foot.div(6.5)).x.mul(smoothstep(.55, .75, n1.w.mul(.6).add(n2.w.mul(.4)))); col.assign(mix(col, vec3(.16, .085, .03), l.mul(.7))); });
      low.assign(select(grass, select(isStuff(25), .45, -1.2), select(isStuff(24, 18, 27), .5, .2))); const lot: N = isStuff(13, 17, 28).and(patch.x.lessThan(.5));
      If(lot, () => { const w4: N = sheet(0, W.add(7).div(16), foot.div(16).mul(.6)).toVar(), tarry: N = isStuff(13); dim(col, w4.y.mul(smoothstep(.36, .56, n1.z.mul(.5).add(n2.w.mul(.5)))).mul(.6).mul(calm)); If(tarry, () => { const tar: N = w4.x.mul(smoothstep(.5, .58, n1.x.mul(.5).add(n2.y.mul(.5)))); col.assign(mix(col, vec3(.018), tar.mul(.8))); rough.assign(mix(rough, .5, tar.mul(.8))); hole.assign(w4.z.mul(smoothstep(.5, .58, n1.y.mul(.6).add(n2.x.mul(.4))))); col.assign(mix(col, vec3(.068, .058, .045).mul(tex.div(.3)), hole.mul(.9))); low.addAssign(hole); });
        dim(col, w4.w.mul(.5)); rough.subAssign(w4.w.mul(.2)); low.addAssign(smoothstep(.55, .8, n2.w.mul(.55).add(n3.x.mul(.45))).mul(.4)); const m: N = sheet(1, W.div(9), foot.div(9).mul(.7)).z.mul(smoothstep(.46, .66, n1.w.mul(.4).add(n2.y.mul(.6)))); col.assign(mix(col, vec3(.045, .06, .018).mul(tex.y.div(.3)), m.mul(.7))); });
      If(isStuff(24), () => { rough.subAssign(high.oneMinus().mul(.25)); }); dim(col, rim.mul(.5)); });
    If(isStuff(4, 22, 3, 30, 32, 33, 39), () => { low.addAssign(high.oneMinus().mul(.35)); });
    If(cls.greaterThan(10.5), () => {
      low.assign(-1); If(cls.lessThan(11.5), () => {
        const u: N = W.dot(tang), per: N = pick(info.y.mod(4), 1.22, .915, 1.05, .9), f: N = max(foot, .002); col.mulAssign(n3.y.mul(.45).add(.62)); dim(col, every(u, .009, per, f).mul(.5)); const rub: N = smoothstep(.5, .72, n3.x.mul(.55).add(n2.z.mul(.45))); dim(col, rub.mul(.5)); col.assign(mix(col, vec3(.05, .047, .036), smoothstep(.3, .9, n3.w.mul(.6).add(.2)).mul(.35)));
          const splash: N = smoothstep(.75, .1, info.z.div(255).add(n3.x.sub(.5).mul(.5))); col.assign(mix(col, vec3(.038, .033, .026), splash.mul(.7))); rough.assign(mix(rough, .95, splash));
      }).Else(() => { const c: N = floor(Y.div(.42)), u: N = W.dot(tang).add(c.mod(2).mul(.55)), h: N = lucky(c, floor(u.div(1.1)), 21); col.mulAssign(h.mul(.5).add(.6).mul(n2.x.mul(.5).add(.75))); dim(col, max(every(Y, .02, .42, max(abs(yx).add(abs(yy)), .002)), every(u, .02, 1.1, max(foot, .002))).mul(.55)); const wet: N = smoothstep(2.6, 1.3, Y.add(n3.x.mul(.8))); col.assign(mix(col, vec3(.022, .030, .014), wet.mul(.9))); rough.assign(mix(rough, .45, wet)); }); });
    If(wall.x.lessThan(.6).and(cls.lessThan(10.5)), () => {
      const d: N = wall.x, m: N = wall.z, w: N = n3.x.mul(.55).add(n3.w.mul(.3)).add(n2.w.mul(.25)).toVar(), fine: N = (texture(T.noise, W.div(1.7)) as N).grad(px.div(1.7), py.div(1.7)).toVar(), rag: N = w.mul(.7).add(fine.x.mul(.3)).add(fine.w.mul(.2)).toVar();
      const film: N = exp(d.div(m.mul(.16)).negate()).mul(rag.add(.35)).min(1).toVar(), pack: N = smoothstep(.0, .035, rag.mul(.11).mul(m).sub(.012).sub(d)).toVar();
      dim(col, film.mul(.42)); col.assign(mix(col, vec3(.060, .052, .040).mul(tex.div(.3)), film.mul(.3))); rough.assign(mix(rough, .95, film.mul(.6)));
      const grit: N = mix(vec3(.050, .044, .036), vec3(.150, .138, .118), smoothstep(.55, .8, fine.y).mul(.6).add(smoothstep(.62, .75, n2.x).mul(.5))).mul(fine.w.mul(1.1).add(.45)), green: N = smoothstep(.5, .66, n2.z.mul(.55).add(n1.y.mul(.25)).add(fine.x.mul(.3))).mul(smoothstep(.3, .6, m)).toVar();
      col.assign(mix(col, mix(grit, vec3(.042, .058, .016).mul(fine.w.mul(1.2).add(.5)), green), pack.mul(.93))); rough.assign(mix(rough, .97, pack)); bump.assign(mix(bump, vec2(fine.x.sub(fine.y), fine.w.sub(fine.x)).mul(calm).mul(1.1), pack)); low.addAssign(film.mul(.3)); paint.w.mulAssign(pack.oneMinus());
        col.mulAssign(exp(d.div(.045).negate()).mul(.5).add(exp(d.div(.2).negate()).mul(.26)).oneMinus()); });
    If(is(0).or(is(1)).and(cls.lessThan(10.5)), () => { const tilt: N = vec2(0).toVar();
      If(is(0).and(street.z.greaterThan(.1)), () => { const v: N = street.y.sub(street.w.sub(street.z).mul(.5)); tilt.addAssign(vec2(way.y.negate(), way.x).mul(clamp(v.mul(.05), -1, 1).mul(.03))); }); If(is(0).and(kerb.x.lessThan(.6)), () => { tilt.subAssign(kerbN.mul(smoothstep(.42, .16, kerb.x).mul(.075))); }); If(is(1).and(score.x.lessThan(9)).and(stone.not()), () => { tilt.addAssign(vec2(axis.y.negate(), axis.x).mul(.02)); });
      const wave = (per: number, d: number): N => { const at_: N = turn(W, .4).div(per), a: N = (texture(T.noise, at_) as N).grad(px.div(per), py.div(per)).toVar(), b: N = (texture(T.noise, at_.add(vec2(d, 0))) as N).grad(px.div(per), py.div(per)), c: N = (texture(T.noise, at_.add(vec2(0, d))) as N).grad(px.div(per), py.div(per)); return vec2(a.z.sub(b.z), a.z.sub(c.z)); };
      tilt.addAssign(turn(wave(9, .03), -.4).mul(select(is(0), .22, .16)).mul(select(stone, 0, 1))); bump.addAssign(tilt); });
    If(patch.x.greaterThan(.5), () => { col.mulAssign(patch.y); low.addAssign(patch.w.mul(.7)); }); If(patch.z.greaterThan(.003), () => { const c: N = patch.z.mul(smoothstep(.86, .6, n3.x.mul(.6).add(high.mul(.4))).mul(.4).add(.6)); col.assign(mix(col, vec3(.014, .014, .015), c.mul(.9))); rough.assign(mix(rough, .42, c)); bump.mulAssign(float(1).sub(c.mul(.8))); }); If(is(0), () => { dim(col, rim.mul(.5)); });
    If(mats.x.add(mats.w).add(oily).add(salt).greaterThan(.003), () => { const d: N = smoothstep(0, .35, mats.x.sub(ragged.mul(.35))); dim(col, d.mul(.38)); rough.subAssign(d.mul(.34)); low.addAssign(mats.x.mul(.6)); const m: N = smoothstep(-.05, .15, litterEdge.z).mul(step(.003, mats.w)); col.assign(mix(col, vec3(.045, .062, .017).mul(tex.y.div(.3)), m.mul(.8))); dim(col, oily.mul(.6).mul(ragged.add(.3)).min(.85)); rough.subAssign(oily.mul(.35)); col.assign(mix(col, vec3(.4, .4, .4), clamp(salt.mul(ragged).mul(.5), 0, .35))); });
    const wearing: N = n2.y.mul(.4).add(select(is(0), aged.mul(.2).sub(.05), 0)).add(n3.x.mul(.24)).add(n3.w.sub(.5).mul(.12)).add(high.sub(.5).mul(.95).mul(calm.mul(.6).add(.4))).add(track.mul(.24)).toVar(), through: N = float(1).sub(split).mul(float(1).sub(hole)).mul(patch.x.mul(.72).oneMinus());
    If(coat.w.greaterThan(.003), () => { const c: N = coat.w.mul(float(1).sub(smoothstep(.5, .92, wearing).mul(.85))).mul(through), grime: N = float(1).sub(track.mul(.26).add(drip.mul(.16)).add(n1.y.mul(.25)).add(skid.mul(.35))); col.assign(mix(col, coat.xyz.mul(tex.y.div(.3).mul(.6).add(.4)).mul(n2.x.mul(.45).add(.75)).mul(grime), c.mul(.94))); rough.assign(mix(rough, .85, c)); });
    If(paint.w.greaterThan(.003), () => { const c: N = paint.w.mul(float(1).sub(smoothstep(.5, .86, wearing).mul(.88))).mul(through).toVar(), dirtier: N = float(1).sub(n3.y.mul(.24)).sub(n2.w.mul(.14)).sub(track.mul(.16)).sub(skid.mul(.3)); col.assign(mix(col, paint.xyz.mul(dirtier).mul(tex.y.div(.3).mul(.16).add(.84)), c.mul(.95))); rough.assign(mix(rough, .6, c)); bump.mulAssign(float(1).sub(c.mul(.5))); });
    If(blister.w.greaterThan(.003), () => { const c: N = blister.w, grime: N = n2.x.mul(.4).add(n3.x.mul(.35)).add(.42); col.assign(mix(col, blister.xyz.mul(grime).mul(tex.y.div(.3).mul(.25).add(.75)), c.mul(.97))); rough.assign(mix(rough, .93, c)); const film: N = smoothstep(.3, .75, n2.z.mul(.4).add(n3.x.mul(.6))).mul(c); col.assign(mix(col, vec3(.085, .072, .062), film.mul(.5))); bump.assign(mix(bump, blisterN, c)); low.mulAssign(c.mul(.5).oneMinus()); });
    If(iron.x.greaterThan(.003), () => { const h: N = iron.y, rust: N = smoothstep(.45, .75, n3.x.mul(.5).add(n2.w.mul(.5))), c: N = mix(vec3(.013, .012, .011), mix(vec3(.10, .096, .092), vec3(.115, .068, .042), rust.mul(.6)), h).mul(n3.x.mul(.5).add(.75)); col.assign(mix(col, c, iron.x)); rough.assign(mix(rough, mix(.85, .48, h), iron.x)); metal.assign(iron.x.mul(.4).mul(h).mul(rust.mul(.5).oneMinus())); bump.assign(mix(bump, ironR.mul(iron.z).sub(vec2(ironR.y, ironR.x.negate()).mul(iron.w)).mul(2.2), iron.x)); low.assign(mix(low, h.oneMinus().mul(.6), iron.x)); });
    gR.assign(clamp(rough, .2, 1)); gM.assign(metal); gLow.assign(low); gDry.assign(n2.y.mul(.6).add(n3.x.mul(.4)).sub(.5).mul(.7).add(slabbed.select(slabId.sub(.5).mul(.16).add(slabHigh.sub(.6).mul(-.3)), 0)));
    gN.assign(normalize(select(upright, up.add(vec3(tang.x.mul(bump.x), 0, tang.y.mul(bump.x))), up.add(vec3(bump.x, 0, bump.y)))));
    return max(col, vec3(.004));
  });
  const m = new THREE.MeshStandardNodeMaterial(); m.colorNode = colorNode(); m.roughnessNode = gR; m.metalnessNode = gM; m.normalNode = (cameraViewMatrix as N).mul(vec4(gN, 0)).xyz.normalize(); m.name = 'ground';
  const dries: N = clamp(W_.wet.mul(3).sub(2.2).add((gLow as N).clamp(0, 1).mul(.8)).add(gDry), .03, 1);
  return wettable(m, { pool: gLow, rough: .36, open: dries.div(max(W_.wet, .05)).min(1) });
}
