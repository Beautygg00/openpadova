/** The landmarks' material with the look of Padua's walls laid over it: brick that changes from course to course and patch to patch, plaster with old stains. */
import { attribute, cameraPosition, dot, float, floor, Fn, fwidth, If, max, mix, smoothstep, texture, vec2, vec3, normalLocal, positionLocal, positionWorld } from 'three/tsl'; import { make } from '../landmarks/material';
export function materiale(ctx: Parameters<typeof make>[0]) {
  const mat = make(ctx), m = mat.material as any, base = m.colorNode, map = mat.map; m.name = 'monumenti';
  m.colorNode = Fn(() => {
    const c = vec3(base).toVar(), q = attribute('uv', 'vec2') as any, k = attribute('kind', 'vec4') as any, more = attribute('more', 'vec4') as any, id = floor(k.x.mul(255).add(.5)).toVar(), w = (fwidth(q) as any).toVar() as any, upright = float(1).sub(smoothstep(.5, .8, (normalLocal as any).y.abs())).toVar();
    If(id.equal(2), () => {
      const near = float(1).sub(smoothstep(.25, .9, max(w.x.mul(.3), w.y))), rows = texture(map, vec2(q.x.div(23), q.y.div(2.6))).g.sub(.5).mul(near), bed = texture(map, vec2(q.x.div(31), q.y.div(5.3).add(.37))).r.sub(.5), patch = texture(map, q.div(vec2(17, 11)).add(.21)).r.sub(.5), small = texture(map, q.div(3.1)).r.sub(.5);
      c.mulAssign(rows.mul(1.0).add(bed.mul(.55)).add(patch.mul(.42)).add(small.mul(.4)).mul(more.w.mul(1.1).add(.25)).add(1).clamp(.45, 1.6)); c.mulAssign(mix(vec3(1.03, .985, .93), vec3(.97, 1.01, 1.05), smoothstep(-.16, .16, texture(map, q.div(vec2(14, 9)).add(.63)).r.sub(.5))));
    }).ElseIf(id.equal(0).and(more.y.greaterThan(.2)).and(upright.greaterThan(.5)), () => {
      const P = positionLocal as any, u = P.x.add(P.z), broad = texture(map, vec2(u.div(19), P.y.div(13))).r.sub(.5), blot = texture(map, vec2(u.div(4.7), P.y.div(3.9))).r.sub(.5), run = texture(map, vec2(u.div(5.3), P.y.div(47))).b.sub(.5), foot = smoothstep(2.2, 0, P.y.add(blot.mul(3)));
      c.mulAssign(broad.mul(.32).add(blot.mul(.18)).add(run.mul(.1)).add(1).clamp(.5, 1.4)); c.assign(mix(c, c.mul(vec3(.62, .58, .52)), foot.mul(.55)));
    });
    // the air of the city washes far colours out: give them back some depth
    const lontano = smoothstep(60, 420, positionWorld.sub(cameraPosition).length()) as any; c.assign(max(mix(vec3(dot(c, vec3(.27, .6, .13))), c, lontano.mul(.12).add(1)), vec3(.004)).mul(mix(vec3(1), vec3(.6, .62, .42), lontano)));
    return c;
  })();
  return mat;
}
