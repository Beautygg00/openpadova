import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx, Feature } from '../../core/types'; import { uniform } from '../../core/uniform'; import { weather, W } from './state';
const { Fn, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, cross, dot, exp, float, fract, length, max, min, mix, normalize, positionGeometry, select, smoothstep, varying, vec2, vec3, vec4 } = TSL as any;
export const RAIN = { most: 15000, fall: 7.6, open: 1 / 55, wide: .0021, boxes: [9, 24, 52], share: [.16, .5, 1], thick: .34, splash: { most: 420, far: 15, life: .16 } };
let ctx: Ctx, drops: THREE.Mesh | null = null, hits: THREE.Mesh | null = null, px: any, ride: any, last = new THREE.Vector3(1e9), all = 0; const V = new THREE.Vector3(), corners = () => new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3);
let lamps: any = null; const lit = (p: any, sheer: any) => Fn(() => { const u = ctx.u as any, l = u.skyColor.mul(.24).add(u.sunColor.mul(.03)).toVar(); if (lamps) { const m = lamps.look(p.xz).toVar(), h = p.y.sub(m.y); l.addAssign(mix(lamps.amber, lamps.white, clamp(m.z.div(max(m.x, 1e-3)), 0, 1)).mul(m.x).mul(smoothstep(9.5, 5, h)).mul(u.night).mul(sheer)); } return l; })();
function streaks() {
  const n = all, a = new Float32Array(n * 4); for (let k = 0; k < n * 4; k++) a[k] = Math.random();
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', corners()); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('drop', new THREE.InstancedBufferAttribute(a, 4)); const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false } as any), D = attribute('drop', 'vec4'), [b0, b1, b2] = RAIN.boxes, [s0, s1] = RAIN.share, B = select(D.w.lessThan(s0), b0, select(D.w.lessThan(s1), b1, b2)).toVar(), own = fract(D.w.mul(977.3)), box = vec3(B, B.mul(.8), B);
  const vel = vec3(W.gust.x.mul(.75), float(-RAIN.fall).mul(own.mul(.35).add(.8)), W.gust.y.mul(.75)), at = D.xyz.mul(box).add(vel.mul(ctx.u.time)).toVar(), p = cameraPosition.add(fract(at.sub(cameraPosition).div(box)).sub(.5).mul(box)).toVar(), go = vel.sub(ride).toVar(), long = length(go).mul(RAIN.open), d = length(p.sub(cameraPosition)).toVar(), side = normalize(cross(go, p.sub(cameraPosition))), w = max(d.mul(px).mul(.62), RAIN.wide).toVar();
  m.vertexNode = Fn(() => cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p.add(side.mul(positionGeometry.x.mul(w))).add(normalize(go).mul(positionGeometry.y.sub(.5).mul(long))), 1))))();
  const thin = varying(float(RAIN.wide).div(w).mul(smoothstep(.45, 1.4, d)).mul(smoothstep(B.mul(.5), B.mul(.36), d)).mul(RAIN.thick), 'vThin'), l = varying(lit(p, float(.16)), 'vWetLight'), q = varying(positionGeometry.xy, 'vDrop'); m.colorNode = l; m.opacityNode = thin.mul(q.x.mul(q.x).oneMinus()).mul(q.y.mul(q.y.oneMinus()).mul(4)); m.name = 'rain';
  const o = new THREE.Mesh(g, m); o.name = 'rain'; o.frustumCulled = false; o.renderOrder = 900; o.castShadow = o.receiveShadow = false; return o;
}
  const spots = new Float32Array(RAIN.splash.most * 4).fill(-9); let turn = 0;
function splashes() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', corners()); g.setIndex([0, 1, 2, 0, 2, 3]); const b = new THREE.InstancedBufferAttribute(spots, 4); b.setUsage(THREE.StreamDrawUsage); g.setAttribute('spot', b); g.instanceCount = RAIN.splash.most;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false } as any), S = attribute('spot', 'vec4'), own = fract(S.x.mul(7.13).add(S.z.mul(3.7))), k = ctx.u.time.sub(S.w).div(RAIN.splash.life).toVar(), eye = cameraViewMatrix.mul(vec4(S.xyz, 1)).toVar(), size = own.mul(.018).add(.016).mul(k.mul(.6).add(.55)).toVar(), live = k.greaterThan(0).and(k.lessThan(1)), up = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz;
  m.vertexNode = Fn(() => select(live, cameraProjectionMatrix.mul(vec4(eye.xyz.add(vec3(positionGeometry.x.mul(size), 0, 0)).add(up.mul(positionGeometry.y.mul(size).mul(1.25))), 1)), vec4(0, 0, 2, 1)))();
  const q = varying(positionGeometry.xy, 'vHit'), K = varying(k, 'vAge'), l = varying(lit(S.xyz, float(.2)), 'vHitLight'); m.colorNode = l;
  m.opacityNode = Fn(() => { const x = q.x.abs(), arm = x.sub(q.y.mul(.55).add(.3)).abs(), a = exp(arm.mul(arm).mul(-34)).mul(smoothstep(.8, .1, q.y)), c = vec2(q.x, q.y.sub(K.mul(1.5).mul(K.mul(-.75).add(1.25)))), drop = exp(dot(c, c).mul(-70)), foot = exp(q.y.mul(q.y).mul(-26)).mul(smoothstep(.95, .1, x)); return min(a.mul(.3).add(drop.mul(.7)).add(foot.mul(.6)), 1).mul(K.oneMinus()).mul(.62); })(); m.name = 'splashes';
  const o = new THREE.Mesh(g, m); o.name = 'splashes'; o.frustumCulled = false; o.renderOrder = 899; o.castShadow = o.receiveShadow = false; return o;
}
export const feature: Feature = {
  name: 'weather',
  init(c) {
    ctx = c; all = Math.round(RAIN.most * ({ high: 1, mid: .5, low: .33 } as any)[c.quality]); px = uniform(.001); ride = uniform(new THREE.Vector3()); const light = Object.values(import.meta.glob('../light/index.ts', { eager: true }) as Record<string, any>)[0]?.feature; if (light?.lamps && c.params.get('lamps') !== '0') lamps = light.lamps;
    drops = streaks(); hits = splashes(); drops.visible = hits.visible = false; c.scene.add(drops, hits); Object.assign(feature, { RAIN, weather, W });
  },
  frame(dt, c) {
    const r = weather.now.rain, on = r > .015; if (!drops || !hits) return; drops.visible = hits.visible = on; const e = c.camera.matrixWorld.elements; V.set(e[12], e[13], e[14]); if (on && dt > 0) { const v = ride.value as THREE.Vector3; if (V.distanceTo(last) < 3) v.lerp(D.copy(V).sub(last).divideScalar(dt).clampLength(0, 30), Math.min(1, dt * 8)); else v.set(0, 0, 0); } last.copy(V); if (!on) return;
    px.value = 2 * Math.tan(c.camera.fov * Math.PI / 360) / c.camera.zoom / (c.renderer.domElement.height || 900); (drops.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.round(all * Math.min(1, .12 + r * .95));
    const S = RAIN.splash, n = Math.min(60, Math.ceil(S.most * r * dt / S.life)), yaw = Math.atan2(-e[8], -e[10]), b = (hits.geometry as THREE.BufferGeometry).attributes.spot as THREE.InstancedBufferAttribute; if (e[13] - c.world.height(e[12], e[14]) > 20) return void (hits.visible = false);
    for (let k = 0; k < n; k++) { const a = yaw + (Math.random() - .5) * 1.9, d = 1.2 + (S.far - 1.2) * Math.random() ** 1.4, x = e[12] + Math.sin(a) * d, z = e[14] + Math.cos(a) * d; spots.set([x, c.world.ground(x, z, e[13]).y + .004, z, c.time - Math.random() * .016], turn * 4); turn = (turn + 1) % S.most; } b.needsUpdate = true;
  }
};
const D = new THREE.Vector3();
