import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from '../../core/types'; import { FOOT, HAND, HEAD, PELVIS, CHEST, SIDE, FARM, UARM, THIGH, SHIN, SOLE, type Body, type Stance } from './body'; import { onlyShadow } from './stuff';
const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4; type Vec = THREE.Vector3; type Quat = THREE.Quaternion; type Mat = THREE.Matrix4;
type LR = 'L' | 'R'; export type Point = 'pelvis' | 'chest' | 'neck' | 'head' | 'eye' | `${'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle' | 'ball'}${LR}`; export type Part = 'pelvis' | 'chest' | 'head' | `${'hand' | 'foot' | 'toe'}${LR}`;
 
export interface Told {
  on: 'bicycle' | 'foot';   dt: number;
    space: Mat;
  points: Record<Point, Vec>;   turns: Record<Part, Quat>;
    grips: Record<LR, { at: Vec; out: Vec }>; pedals: Record<LR, Vec>;
    hold: Record<'handL' | 'handR' | 'footL' | 'footR', number>;   fingers: { brake: number; bell: number; gear: number; fist: number };
    cam: Vec; own: boolean;   show: boolean; head: boolean; there: number;
}
export interface Figure { group: THREE.Object3D; frame(t: Told): void; dispose?(): void }
 
export interface Kit { THREE: typeof THREE; TSL: typeof TSL; renderer: THREE.WebGPURenderer;   base: string; you: { form: 1; pack: string; name?: string };   shadow(o: THREE.Object3D): THREE.Object3D }

const SIDES: LR[] = ['L', 'R'], X = new V(1, 0, 0), Y = new V(0, 1, 0), m1 = new M4(), m2 = new M4(), q1 = new Q(), a = new V(), b = new V(), c = new V(), d = new V();
  const SAT = { pelvis: new Q().setFromAxisAngle(X, -Math.PI / 20), chest: new Q().setFromAxisAngle(X, -Math.PI / 10), head: new Q().setFromAxisAngle(X, -.05) };
  const EYE = new V(0, .100, -.065);
const turnOf = (out: Quat, m: Mat) => out.setFromRotationMatrix(m);
 
function palm(out: Quat, wrist: Vec, middle: Vec, first: Vec) { b.subVectors(middle, wrist).normalize(); a.subVectors(first, middle); a.addScaledVector(b, -a.dot(b)).normalize(); c.crossVectors(a, b); return out.setFromRotationMatrix(m2.makeBasis(a, b, c)); }
const points = () => { const o: any = {}; for (const k of ['pelvis', 'chest', 'neck', 'head', 'eye']) o[k] = new V(); for (const k of ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle', 'ball']) for (const s of SIDES) o[k + s] = new V(); return o as Told['points']; };
const turns = () => { const o: any = {}; for (const k of ['pelvis', 'chest', 'head', 'handL', 'handR', 'footL', 'footR', 'toeL', 'toeR']) o[k] = new Q(); return o as Told['turns']; };

export class Slot extends THREE.Object3D {
    on: '' | 'bicycle' | 'foot' = ''; private due = false; private last = false;
  told: Told = { on: 'bicycle', dt: 0, space: new M4(), points: points(), turns: turns(), grips: { L: { at: new V(), out: new V() }, R: { at: new V(), out: new V() } }, pedals: { L: new V(), R: new V() }, hold: { handL: 1, handR: 1, footL: 1, footR: 1 }, fingers: { brake: 0, bell: 0, gear: 0, fist: 0 }, cam: new V(), own: false, show: true, head: true, there: 1 };
  constructor(private ctx: Ctx, private figure: Figure, private body: Body, private gone: () => void) { super(); this.name = 'lent figure'; this.matrixAutoUpdate = false; this.visible = false; this.add(figure.group); ctx.scene.add(this); }
   
  frame(dt: number, on: Slot['on'], own: boolean, walker: THREE.Object3D | undefined) { const t = this.told; this.on = on; this.due = true; t.dt = dt; t.own = own; if (walker && !this.last) { this.last = true; this.ctx.scene.add(this); } }
   
  private rides(S: Stance, grips: any) {
    const t = this.told, o = this.body, B = o.bones.bones, P = t.points, R = t.turns, at = (p: Vec, k: number, j: Vec) => p.copy(j).applyMatrix4(B[k].matrixWorld), J = o.joints; t.space.copy(o.group.matrixWorld); const back = m1.copy(o.group.matrix).invert();
    at(P.pelvis, PELVIS, J.pelvis); at(P.chest, CHEST, J.chest); at(P.neck, CHEST, J.neck); at(P.head, HEAD, J.head); at(P.eye, HEAD, J.eye); for (const [k, n] of [['pelvis', PELVIS], ['chest', CHEST], ['head', HEAD]] as const) turnOf(R[k], B[n].matrixWorld).multiply(SAT[k]);
    SIDES.forEach((s, i) => {
      const n = SIDE * i, A = o.arms[i], l = o.legs[i], g = t.grips[s]; at(P[`shoulder${s}`], UARM + n, A.sh); at(P[`elbow${s}`], FARM + n, A.el); at(P[`wrist${s}`], HAND + n, A.wr); at(P[`hip${s}`], THIGH + n, l.hip); at(P[`knee${s}`], SHIN + n, l.kn); at(P[`ankle${s}`], FOOT + n, l.an); d.copy(l.axle); d.y += SOLE; at(P[`ball${s}`], FOOT + n, d);
      at(P[`wrist${s}`], HAND + n, A.wr); const first = at(new_[0], HAND + n, A.joints[3]), middle = at(new_[1], HAND + n, A.joints[6]); palm(R[`hand${s}`], P[`wrist${s}`], middle, first); turnOf(R[`foot${s}`], B[FOOT + n].matrixWorld).multiply(q1.setFromAxisAngle(Y, l.yaw)); R[`toe${s}`].copy(R[`foot${s}`]);
      g.at.fromArray(grips[s].at).applyMatrix4(S.bar).applyMatrix4(back); g.out.fromArray(grips[s].out).transformDirection(S.bar).transformDirection(back); t.pedals[s].copy(S.pedals[i]).applyMatrix4(back); t.hold[`hand${s}`] = 1 - o.free[i]; t.hold[`foot${s}`] = o.steps[i];
    });
    const f = t.fingers; f.brake = S.brake; f.bell = S.bell; f.gear = S.shift; f.fist = 0; t.show = true; t.there = t.own ? 1 : o.seen;
  }
   
  private walks(p: any) {
    const t = this.told, B = p.bones.bones as THREE.Bone[], J = p.J as Vec[], id = p.id as Record<string, number>, P = t.points, R = t.turns, at = (o: Vec, k: string, j = J[id[k]]) => o.copy(j).applyMatrix4(B[id[k]].matrixWorld); t.space.copy(p.group.matrixWorld);
    at(P.pelvis, 'pelvis'); at(P.chest, 'spine1'); at(P.neck, 'neck'); at(P.head, 'head'); at(P.eye, 'head', d.copy(J[id.head]).add(EYE)); turnOf(R.pelvis, B[id.pelvis].matrixWorld); turnOf(R.chest, B[id.spine2].matrixWorld); turnOf(R.head, B[id.head].matrixWorld);
    for (const s of SIDES) {
      at(P[`shoulder${s}`], `uarm${s}`); at(P[`elbow${s}`], `farm${s}`); at(P[`wrist${s}`], `hand${s}`); at(P[`hip${s}`], `thigh${s}`); at(P[`knee${s}`], `shin${s}`); at(P[`ankle${s}`], `foot${s}`); const ankle = J[id[`foot${s}`]], toe = J[id[`toe${s}`]]; at(P[`ball${s}`], `foot${s}`, d.set(toe.x, 0, toe.z)); palm(R[`hand${s}`], P[`wrist${s}`], at(new_[1], `middle1${s}`), at(new_[0], `point1${s}`));
      q1.setFromAxisAngle(Y, Math.atan2(ankle.x - toe.x, ankle.z - toe.z)); turnOf(R[`foot${s}`], B[id[`foot${s}`]].matrixWorld).multiply(q1); turnOf(R[`toe${s}`], B[id[`toe${s}`]].matrixWorld).multiply(q1); t.hold[`hand${s}`] = t.hold[`foot${s}`] = 0;
    } const f = t.fingers; f.brake = f.bell = f.gear = 0; f.fist = p.curl; t.show = !t.own; t.there = p.there.value;
  }
    stance!: Stance; grips: any; private walker: any = null;
  updateMatrixWorld(force?: boolean) {
    if (this.due) {
      this.due = false; const t = this.told; try {
        let on = this.on; if (on === 'foot') { this.walker ??= (window as any).scoot?.features.find((f: any) => f.name === 'people')?.player ?? null; if (!this.walker?.ready || !this.walker.group.visible) on = ''; }
        this.visible = !!on; if (on) { t.on = on; on === 'foot' ? this.walks(this.walker) : this.rides(this.stance, this.grips); t.head = !t.own; this.matrix.copy(t.space); this.matrixWorldNeedsUpdate = true; t.cam.copy(this.ctx.camera.position).applyMatrix4(m1.copy(t.space).invert()); this.figure.frame(t); }
      } catch (e) { this.away(e); return; }
    } super.updateMatrixWorld(force);
  }
   
  private away(e: unknown) { console.info('rider: the lent figure broke, our own rides on:', e); this.visible = false; this.clear(); this.gone(); try { this.figure.dispose?.(); } catch {   } }
}
const new_ = [new V(), new V()];

 
export async function borrow(ctx: Ctx): Promise<Figure | null> {
  if (ctx.params.get('you') !== '1') return null; try {
    const base = new URL('you/', location.href.split(/[?#]/)[0])  ; if (base.origin !== location.origin) return null; const r = await fetch(new URL('you.json', base), { redirect: 'error' }); if (!r.ok) return null; let you: any; try { you = await r.json(); } catch { return null;   }
    if (you?.form !== 1 || typeof you.pack !== 'string' || !new URL(you.pack, base).href.startsWith(base.href)) return null;
    const m = await import(/* @vite-ignore */ new URL('figure.js', base).href), kit: Kit = { THREE, TSL, renderer: ctx.renderer as any, base: base.href, you, shadow: o => onlyShadow(o, ctx.scene) }, f: Figure = await m.default(kit); return f?.group && typeof f.frame === 'function' ? f : null;
  } catch (e) { console.info('rider: no lent figure:', e); return null; }
}
