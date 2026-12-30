import * as THREE from 'three/webgpu'; import type { Ctx, Feature, Tile } from '../../core/types'; import type { Solid } from '../../core/world'; import { KERB, ROAD, T, type TileData } from '../../core/tile'; import { rnd } from '../../core/shapes'; import { tier } from '../../core/tiers';
import { Kit } from './kit'; import * as L from './models'; import * as S from './street'; import * as P from './transit'; import { materials } from './material'; import { CELL, font, sheet } from './atlas'; import { letter, type Board } from './words'; import { town, sorted, flagRoutes, type Out } from './town'; import { turn, across, type Turn } from './signals'; import { cone, coneMaterial, layCone, coneRadius, CONE_KINDS } from './cone';
import { lean as slight } from '../../core/image'; export * from './signals'; export * from './cone';
const STRIDE = 16, PI = Math.PI;
 
const MODELS: Record<string, { make: (k: Kit) => void; far: number[]; shadow?: number; glass?: boolean }> = {
  lampLed: { make: L.lampLed, far: [34, 160, 800], shadow: 2 }, lampSodium: { make: L.lampSodium, far: [34, 150, 700], shadow: 2 }, lampHeritage: { make: L.lampHeritage, far: [30, 140, 600], shadow: 2 }, lampWall: { make: L.lampWall, far: [26, 100, 400], shadow: 1 },
  signal: { make: L.signal, far: [32, 130, 420], shadow: 1 }, pedLight: { make: L.pedLight, far: [28, 80, 160] }, button: { make: L.button, far: [20, 70] }, pedPole: { make: L.pedPole, far: [24, 160], shadow: 1 }, belisha: { make: L.belisha, far: [30, 190, 420], shadow: 1 },
  signRound: { make: L.signRound, far: [24, 80, 220], shadow: 1 }, signTriDown: { make: L.signTriDown, far: [24, 190], shadow: 1 }, signTriUp: { make: L.signTriUp, far: [24, 190], shadow: 1 }, signOct: { make: L.signOct, far: [24, 190], shadow: 1 }, signSquare: { make: L.signSquare, far: [22, 130], shadow: 1 }, signLong: { make: L.signLong, far: [26, 160], shadow: 1 }, signSmall: { make: L.signSmall, far: [20, 110] }, signLez: { make: L.signLez, far: [26, 190], shadow: 1 }, signPosts: { make: L.signPosts, far: [30, 200], shadow: 1 },
  plateBack: { make: S.plateBack, far: [30, 90] }, platePosts: { make: S.platePosts, far: [30, 110], shadow: 1 }, boardBack: { make: S.boardBack, far: [40, 250] },
  shelter: { make: P.shelter, far: [34, 230], shadow: 1 }, shelterGlass: { make: P.shelterGlass, far: [50, 230], glass: true }, busFlag: { make: P.busFlag, far: [22, 170], shadow: 1 }, pillarBox: { make: P.pillarBox, far: [22, 180], shadow: 1 }, phoneK6: { make: P.phoneK6, far: [30, 250], shadow: 1 }, phoneK6Glass: { make: P.phoneK6Glass, far: [50, 200], glass: true }, phoneModern: { make: P.phoneModern, far: [26, 180], shadow: 1 }, phoneModernGlass: { make: P.phoneModernGlass, far: [50, 180], glass: true }, dock: { make: P.dock, far: [26, 190], shadow: 1 },
  bin: { make: S.bin, far: [18, 70, 160], shadow: 1 }, wheelie: { make: S.wheelie, far: [20, 70, 180], shadow: 1 }, wheelieDown: { make: S.wheelieDown, far: [22, 140], shadow: 1 }, bigBin: { make: S.bigBin, far: [24, 90, 220], shadow: 1 },
  bollardIron: { make: S.bollardIron, far: [18, 60, 160], shadow: 1 }, bollardSteel: { make: S.bollardSteel, far: [18, 60, 160], shadow: 1 }, bollardPlastic: { make: S.bollardPlastic, far: [18, 60, 160], shadow: 1 }, guardrail: { make: S.guardrail, far: [22, 70, 200], shadow: 1 },
  planterStone: { make: S.planterStone, far: [20, 60, 200], shadow: 2 }, planterRound: { make: S.planterRound, far: [20, 60, 200], shadow: 2 }, bench: { make: S.bench, far: [20, 150], shadow: 1 }, cabinet: { make: S.cabinet, far: [22, 190], shadow: 1 }, feeder: { make: S.feeder, far: [22, 150], shadow: 1 }, gully: { make: S.gully, far: [14, 60] }, cover: { make: S.cover, far: [20, 80] },
  barrier: { make: S.barrier, far: [30, 170], shadow: 1 }, scaffold: { make: S.scaffold, far: [28, 100, 350], shadow: 2 }, estate: { make: S.estate, far: [30, 160], shadow: 1 }, rack: { make: S.rack, far: [22, 110], shadow: 1 }
};
const NAMES = Object.keys(MODELS), ID = new Map(NAMES.map((n, k) => [n, k]));
 
const channel = (d: TileData, x: number, z: number): [number, number] => {
  if (d.surface(x, z) !== ROAD) return [x, z];
  for (let r = .2; r <= 4; r += .2) for (let i = 0; i < 16; i++) { const cx = Math.sin(i * Math.PI / 8), cz = Math.cos(i * Math.PI / 8); if (d.surface(x + cx * r, z + cz * r) !== ROAD) return r > .5 ? [x + cx * (r - .34), z + cz * (r - .34)] : [x, z]; }
  return [x, z];
};
 
const RED_BOXES = [[-2496, 2007]];
  const TALL = new Set(['lampLed', 'lampSodium', 'lampHeritage', 'signal', 'belisha', 'phoneK6', 'shelter', 'scaffold']);
  const HUNG = new Set(['pedLight', 'button', 'plateBack', 'boardBack', 'shelterGlass', 'lampWall', 'cover', 'gully', 'dock']);
interface Pool { mesh: THREE.Mesh; buf: THREE.InstancedInterleavedBuffer; n: number; geo: THREE.InstancedBufferGeometry }
interface Part { x: number; z: number; lists: (Float32Array | undefined)[]; solids: Float32Array; halo: Float32Array }
 
interface Job { key: string; go: Generator<void, void>; old: (() => void)[] }
const jobs: Job[] = [];
let mats: ReturnType<typeof materials>, pools: Pool[][] = [], parts = new Set<Part>(), root: THREE.Group, halo: THREE.Mesh, hbuf: THREE.InstancedInterleavedBuffer, ready = false;
const OFF: Turn = { cycle: 60, start: 0, green: 26, cross: 12, clear: 6 };

function instanced(geo: THREE.BufferGeometry, buf: THREE.InstancedInterleavedBuffer) {
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k of ['position', 'normal', 'paint', 'kind', 'uv']) g.setAttribute(k, geo.attributes[k] as any); for (let k = 0; k < 4; k++) g.setAttribute(`i${k}`, new THREE.InterleavedBufferAttribute(buf, 4, k * 4)); g.instanceCount = 0; return g;
}
const buffer = (n: number) => { const b = new THREE.InstancedInterleavedBuffer(new Float32Array(n * STRIDE), STRIDE); b.setUsage(THREE.StreamDrawUsage); return b; };
 
function grow(p: Pool) { const buf = buffer(p.buf.array.length / STRIDE * 2); (buf.array as Float32Array).set(p.buf.array as any); const old = p.geo, g = instanced(old, buf); p.buf = buf; p.geo = g; p.mesh.geometry = g; for (const k of ['position', 'normal', 'paint', 'kind', 'uv']) old.deleteAttribute(k); old.index = null; old.dispose();   }

 
function junction(ctx: Ctx, x: number, z: number, fx: number, fz: number): [number, number] | null {
  const G = ctx.graph; let node = -1, best = 45; for (const k of G.around(x, z)) { const e = G.edges[k]; for (const n of [e.a, e.b]) if (G.ctl[n] === 2) { const d = Math.hypot(G.nx[n] - x, G.nz[n] - z); if (d < best) { best = d; node = n; } } }
  if (node < 0) return null; let edge = -1, score = -2; for (const k of G.out[node]) { const e = G.edges[k], p = G.along(e, e.a === node ? Math.min(12, e.len) : Math.max(0, e.len - 12)), vx = p.x - G.nx[node], vz = p.z - G.nz[node], s = (vx * fx + vz * fz) / (Math.hypot(vx, vz) || 1); if (s > score) { score = s; edge = k; } } return [node, edge];
}

 
const shapeOf = (kind: typeof CONE_KINDS[number], tall: number, piece: 1 | 2, dent: number) => ({ kind, seed: tall === 1 || piece === 1 || slight.on ? CONE_KINDS.indexOf(kind) % 3 : Math.abs(dent) % 3, tall: slight.on ? .75 : tall, piece: tall === 1 || slight.on ? 2 as const : piece }), SHAPES = [[.75, 2, 0], [.75, 1, 0], [1, 2, 0], [.75, 2, 1], [.75, 2, 2]] as const;
function* assemble(t: { i: number; j: number; lod: number; data: TileData }, ctx: Ctx) {
  const d = t.data, a = d.a, X0 = d.x0, Z0 = d.z0, near = t.lod === 0, lists: number[][] = NAMES.map(() => []), boards: Board[] = [], solids: number[] = [], lamps: number[] = [], perches: number[] = [], cones: THREE.LOD[] = [], names: string[] = ctx.index.props ?? [];
   
  const putCone = (x: number, y: number, z: number, yaw: number, seed: number, o: { kind?: typeof CONE_KINDS[number]; lie?: boolean; tip?: number; tall?: number; piece?: 1 | 2 } = {}) => { if (!near) return; const n = (seed * 997) | 0, kind = o.kind ?? CONE_KINDS[Math.abs(n * 7 + (n >> 3)) % CONE_KINDS.length], shape = shapeOf(kind, o.tall ?? (n % 7 === 0 ? 1 : .75), o.piece ?? (n % 4 === 1 ? 1 : 2), n), c = cone(ctx, shape); if (o.lie) layCone(c, seed * 6.28, shape.tall); c.position.set(x, y, z); c.rotation.set(o.tip ?? 0, yaw, (o.tip ?? 0) * .6, 'YXZ'); cones.push(c); };
  const put = (m: string, x: number, y: number, z: number, yaw: number, o: { c?: number; v?: number; seed?: number; sx?: number; sy?: number; turn?: Turn; lean?: number } = {}) => {
    if (m === 'cone') return putCone(x, y, z, yaw, o.seed ?? 0); if (!near && !TALL.has(m)) return; const c = o.c ?? 0xffffff, u = o.turn, s = o.seed ?? 0, lean = o.lean ?? 0;
    lists[ID.get(m)!].push(x, y, z, yaw, (c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255, o.v ?? 0, o.sx ?? 1, o.sy ?? 1, 1, HUNG.has(m) ? -1 - s : s, u ? u.cycle : lean * (s - .5), u ? u.start : lean * (rnd(x * 7 | 0, z * 7 | 0) - .5), u ? u.green : 0, u ? u.clear : 0);
  };
  const perch = (...p: number[]) => { if (near) perches.push(...p); };
   
  const ledge = (x: number, y: number, z: number, yaw: number, x0: number, z0: number, x1: number, z1: number) => { const c = Math.cos(yaw), s = Math.sin(yaw); perch(x + x0 * c + z0 * s, y, z - x0 * s + z0 * c, x + x1 * c + z1 * s, y, z - x1 * s + z1 * c); };
  const shine = (x: number, y: number, z: number, yaw: number, out: number, size: number, col: number[]) => lamps.push(x + Math.sin(yaw) * out, y, z + Math.cos(yaw) * out, size, col[0], col[1], col[2], 0);
  const WHITEISH = [.78, .86, 1], ORANGE = [1, .55, .16], WARM = [1, .7, .36];
  if (a.p_kind) for (let k = 0; k < a.p_kind.length; k++) {
    if (k % 6 === 5) yield;
    const kind = names[a.p_kind[k]], x = X0 + a.p_pos[k * 2] / 50, z = Z0 + a.p_pos[k * 2 + 1] / 50, yaw = a.p_yaw[k] / 65536 * PI * 2, v = a.p_var[k], id = t.i * 7919 + t.j * 104729 + k, s = rnd(id), fx = Math.sin(yaw), fz = Math.cos(yaw), surf = d.surface(x, z), y = d.height(x, z) + (surf === ROAD ? 0 : KERB);
    switch (kind) {
      case 'lamp': {
        if (v === 3) { put('lampWall', x, y, z, yaw, { seed: s }); shine(x, y + 3.4, z, yaw, .42, .55, WARM); ledge(x, y + 3.78, z, yaw, 0, .05, 0, .3); break; }
        if (v === 2) { put('lampHeritage', x, y, z, yaw, { seed: s, lean: .006 }); shine(x, y + 4.55, z, yaw, 0, .7, WARM); ledge(x, y + 3.84, z, yaw, -.4, 0, .4, 0); break; }
        if (v === 1) { put('lampSodium', x, y, z, yaw, { seed: s, lean: .014 }); shine(x, y + 6.06, z, yaw, .9, 1, ORANGE); ledge(x, y + 6.3, z, yaw, 0, .65, 0, 1.05); break; }
        put('lampLed', x, y, z, yaw, { seed: s, lean: .008 }); shine(x, y + 9.95, z, yaw, 1.25, 1.05, WHITEISH); ledge(x, y + 10.14, z, yaw, 0, .95, 0, 1.45); break;
      }
      case 'signal': {
        if (!near) { put('signal', x, y, z, yaw, { seed: s, turn: OFF }); break; }
        const j = junction(ctx, x, z, fx, fz), go = (j && turn(j[0], j[1], ctx.graph)) || OFF, over = (j && across(j[0], j[1], ctx.graph)) || { ...OFF, start: go.start + go.green + 5, green: 14 };
        put('signal', x, y, z, yaw, { seed: s, turn: go }); ledge(x, y + 3.6, z, yaw, -.26, .08, .26, .08);
        let rx = fz, rz = -fx; if (d.surface(x + rx * 1.6, z + rz * 1.6) !== ROAD && d.surface(x - rx * 1.6, z - rz * 1.6) === ROAD) { rx = -rx; rz = -rz; } const side = Math.atan2(rx, rz); put('pedLight', x, y, z, side, { seed: s, turn: over }); put('button', x, y, z, side + PI, { seed: s, turn: over }); break;
      }
      case 'crossing_button': { const u = { cycle: 44, start: s * 44, green: 11, cross: 9, clear: 5 }; put('pedPole', x, y, z, yaw, { seed: s, v: 0 }); put('pedLight', x, y, z, yaw, { seed: s, turn: u }); put('button', x, y, z, yaw + PI, { seed: s, turn: u }); break; }
      case 'belisha': put('belisha', x, y, z, yaw, { seed: s, lean: .012 }); break;
      case 'sign': {
        const o = { seed: s, lean: .03, v: s < .45 ? 0 : 1 + (rnd(id, 1) * 5 | 0) }, f = yaw + (rnd(id, 2) - .5) * .1, round = [CELL.noEntry, 0, CELL.twenty, CELL.thirty, 0, 0, 0, CELL.miniRound];
        if (v === 0 || v === 2 || v === 3) put('signRound', x, y, z, f, { ...o, v: round[v] + 1 }); else if (v === 1) put('signLong', x, y, z, f, o); else if (v === 4) put('signSquare', x, y, z, f, { ...o, v: rnd(id, 3) < .65 ? 1 : 2 }); else if (v === 5) put('signTriDown', x, y, z, f, o); else if (v === 6) put('signOct', x, y, z, f, o); else if (v === 7) put('signTriUp', x, y, z, f, o); else put('signSmall', x, y, z, f, o); break;
      }
      case 'bus_stop': { const f = yaw - PI / 2 + (s - .5) * .08; put('busFlag', x, y, z, f, { seed: s, v: rnd(id, 1) < .5 ? 1 + (rnd(id, 2) * 5 | 0) : 0 }); if (near) { const cx = x + Math.cos(f) * .26, cz = z - Math.sin(f) * .26; for (const g of [f, f + PI]) boards.push({ x: cx + Math.sin(g) * .013, y: y + 2.49, z: cz + Math.cos(g) * .013, yaw: g, ...flagRoutes(id) }); } break; }
      case 'shelter': if (rnd(id, 6) < .06) { const o = (rnd(id, 7) - .5) * 2.6; putCone(x + Math.cos(yaw) * o, y + 2.6, z - Math.sin(yaw) * o, s * 6.28, rnd(id, 8), rnd(id, 9) < .5 ? { lie: true } : {}); } put('shelter', x, y, z, yaw, { seed: s, v: 1 + (rnd(id, 2) * 8 | 0) }); put('shelterGlass', x, y, z, yaw, { seed: s }); ledge(x, y + 2.57, z, yaw, -1.9, .72, 1.9, .72); ledge(x, y + 2.5, z, yaw, -1.9, -.84, 1.9, -.84); break;
      case 'postbox': put('pillarBox', x, y, z, yaw + (s - .5) * .1, { seed: s, lean: .008, v: rnd(id, 1) < .25 ? 1 + (rnd(id, 2) * 5 | 0) : 0 }); break;
      case 'phonebox': if (RED_BOXES.some(([rx, rz]) => Math.hypot(x - rx, z - rz) < 6)) { put('phoneK6', x, y, z, yaw, { seed: s }); put('phoneK6Glass', x, y, z, yaw, { seed: s }); ledge(x, y + 2.57, z, yaw, -.2, 0, .2, 0); } else { put('phoneModern', x, y, z, yaw, { seed: s }); put('phoneModernGlass', x, y, z, yaw, { seed: s }); ledge(x, y + 2.44, z, yaw, -.45, .45, .45, .45); } break;
      case 'bin': put('bin', x, y, z, yaw + (s - .5) * .12, { seed: s, v: rnd(id, 1) < .6 ? 1 + (rnd(id, 2) * 5 | 0) : 0, lean: .012 }); ledge(x, y + 1.19, z, yaw, -.2, 0, .2, 0); break;
      case 'wheelie': { const c = [0x4a4f52, 0x1f4f86, 0x5b4331, 0x2d5b3a][v === 0 && rnd(id, 3) < .3 ? 3 : v % 4], w = yaw + (s - .5) * .5, down = rnd(id, 4) < .06; put(down ? 'wheelieDown' : 'wheelie', x, y, z, w, { c, seed: s, v: rnd(id, 1) < .35 ? 1 + (rnd(id, 2) * 5 | 0) : 0 }); if (!down) ledge(x, y + 1.05, z, w, -.24, .2, .24, .2); break; }
      case 'bigbin': { const w = yaw + (s - .5) * .16; put('bigBin', x, y, z, w, { c: rnd(id, 3) < .6 ? 0x6d7375 : 0x3d6a47, seed: s, v: rnd(id, 1) < .7 ? 1 + (rnd(id, 2) * 5 | 0) : 0 }); ledge(x, y + 1.42, z, w, -.6, 0, .6, 0); break; }
      case 'bollard': { const h = rnd(Math.floor(x / 70) * 131 + Math.floor(z / 70), 5); put(v === 1 ? 'bollardIron' : h < .7 ? 'bollardSteel' : 'bollardPlastic', x, y, z, yaw, { seed: s, lean: rnd(id, 1) < .08 ? .16 : .02 }); if (rnd(id, 6) < .006) putCone(x, y + .93 - .52, z, s * 6.28, rnd(id, 7), { tip: .05 }); break; }
      case 'guardrail': put('guardrail', x, y, z, yaw, { seed: s }); ledge(x, y + 1.07, z, yaw, -.9, 0, .9, 0); break;
      case 'bench': put('bench', x, y, z, yaw, { seed: s }); ledge(x, y + .99, z, yaw, -.85, -.32, .85, -.32); break;
      case 'cabinet': put('cabinet', x, y, z, yaw, { seed: s, v: rnd(id, 1) < .7 ? 1 + (rnd(id, 2) * 5 | 0) : 0 }); ledge(x, y + 1.37, z, yaw, -.55, 0, .55, 0); if (near && rnd(id, 4) < .3) { const fx2 = x + Math.cos(yaw) * 1.05, fz2 = z - Math.sin(yaw) * 1.05; if (d.surface(fx2, fz2) !== ROAD && !ctx.world.inside(fx2, fz2)) { put('feeder', fx2, y, fz2, yaw, { seed: s }); solids.push(fx2, fz2, .3); } } break;
      case 'bike_rack': put('rack', x, y, z, yaw, { seed: s }); break;
      case 'hire_dock': put('dock', x, y, z, yaw, { seed: s }); break;
      case 'estate_board': put('estate', x, y, z, yaw + (s - .5) * .2, { seed: s, lean: .03, v: 1 + v % 4 + (rnd(id, 1) < .5 ? 0 : 4) }); break;       
      case 'gully': { const [gx, gz] = channel(d, x, z); put('gully', gx, d.height(gx, gz), gz, yaw, { seed: s }); break; }
      case 'cone': putCone(x, y, z, yaw, s, { kind: v ? CONE_KINDS[(v - 1) % 5] : undefined, lie: v === 6, tall: v === 8 ? 1 : .75, piece: v === 7 ? 1 : 2 }); break;       
      default: if (ID.has(kind)) put(kind, x, y, z, yaw, { seed: s });       
    }
  }
  if (near && ctx.graph) {
    const out: Out = { put, board: b => boards.push(b), solid: (x, z, r) => solids.push(x, z, r), perch };
    yield* town(ctx, t.i, t.j, out);
  }
  return { lists, boards, solids, lamps, perches, cones };
}

 
const last = { x: 1e9, y: 0, z: 0, fx: 0, fz: 0 }; let stale = true, haloN = 0; export const stats = { shown: 0, ms: 0, culls: 0 };
function choose(ctx: Ctx) {
  const c = ctx.camera, e = c.matrixWorld.elements, x = e[12], y = e[13], z = e[14], l = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / l, fz = -e[10] / l, night = (ctx.u as any).night?.value > .02;
  const moved = Math.hypot(x - last.x, (y - last.y) * .5, z - last.z), level = Math.abs(e[9]) < .82; if (!stale && moved < 3 + Math.max(0, y - 200) * .02 && fx * last.fx + fz * last.fz > .9945) return;
  const t0 = performance.now(); stale = false; last.x = x; last.y = y; last.z = z; last.fx = fx; last.fz = fz; for (const p of pools) for (const q of p) q.n = 0; haloN = 0; const half = Math.atan(Math.tan(c.fov * PI / 360) * c.aspect) + .22, cs = Math.cos(Math.min(half, PI * .9)), k = tier(ctx).things; let shown = 0;
  for (const p of parts) {
    const off = Math.hypot(Math.max(p.x - x, 0, x - p.x - T), Math.max(p.z - z, 0, z - p.z - T)); if (off > 900) continue; if (off > 60 && level) { const mx = p.x + 128 - x, mz = p.z + 128 - z, m = Math.hypot(mx, mz); if ((mx * fx + mz * fz) / m < cs - 190 / m) continue; }
    for (let m = 0; m < p.lists.length; m++) {
      const a = p.lists[m]; if (!a) continue; const far = MODELS[NAMES[m]].far, end = far[far.length - 1] * k; if (off > end) continue; const o = pools[m];
      for (let i = 0; i < a.length; i += STRIDE) {
        const dx = a[i] - x, dy = a[i + 1] - y, dz = a[i + 2] - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > end || (level && d > 42 && dx * fx + dz * fz < cs * Math.hypot(dx, dz))) continue; let q = 0; while (d > far[q] * k) q++; const w = o[q]; if ((w.n + 1) * STRIDE > w.buf.array.length) grow(w); const b = w.buf.array as Float32Array; let j = w.n++ * STRIDE; for (let s = 0; s < STRIDE; s++) b[j++] = a[i + s]; shown++;
      }
    }
    if (night) { const a = p.halo, b = hbuf.array as Float32Array; for (let i = 0; i < a.length && haloN * 8 < b.length; i += 8) { const dx = a[i] - x, dz = a[i + 2] - z; if (level && dx * fx + dz * fz < cs * Math.hypot(dx, dz) - 4) continue; let j = haloN++ * 8; for (let s = 0; s < 8; s++) b[j++] = a[i + s]; } }
  }
  for (const p of pools) for (const q of p) { q.mesh.visible = q.n > 0; q.geo.instanceCount = q.n; if (q.n) { q.buf.clearUpdateRanges(); q.buf.addUpdateRange(0, q.n * STRIDE); q.buf.needsUpdate = true; } }
  halo.visible = night && haloN > 0; (halo.geometry as THREE.InstancedBufferGeometry).instanceCount = haloN; if (haloN) { hbuf.clearUpdateRanges(); hbuf.addUpdateRange(0, haloN * 8); hbuf.needsUpdate = true; } stats.shown = shown; stats.ms = performance.now() - t0; stats.culls++;
}

 
const solid: Solid[] = Array.from({ length: 24 }, () => ({ x: 1e9, z: 1e9, r: 0, kind: 'pole' })), where = { x: 1e9, z: 1e9 };
function bump(ctx: Ctx) { const { x, z } = ctx.ride; if (Math.hypot(x - where.x, z - where.z) < 2.5) return; where.x = x; where.z = z; let n = 0; for (const p of parts) { if (x < p.x - 40 || z < p.z - 40 || x > p.x + T + 40 || z > p.z + T + 40) continue; const a = p.solids; for (let k = 0; k < a.length && n < solid.length; k += 3) if (Math.abs(a[k] - x) < 8 && Math.abs(a[k + 1] - z) < 8) { const s = solid[n++]; s.x = a[k]; s.z = a[k + 1]; s.r = a[k + 2]; ctx.world.moving.add(s); } } for (let k = n; k < solid.length; k++) if (ctx.world.moving.delete(solid[k])) solid[k].x = 1e9; }

 
function work(ms: number) { const t0 = performance.now(); while (jobs.length) { const j = jobs[0]; let done = true; try { while (!(done = !!j.go.next().done)) if (performance.now() - t0 > ms) return; } catch (e) { console.error('furniture, tile', j.key, e); } if (done) { jobs.shift(); for (const f of j.old) f(); } if (performance.now() - t0 > ms) return; } }

export const feature: Feature = {
  name: 'furniture',
  async init(ctx) {
    root = new THREE.Group(); root.name = 'furniture'; ctx.scene.add(root); await font();
    const pictures = new THREE.CanvasTexture(sheet()); pictures.flipY = false; pictures.colorSpace = THREE.SRGBColorSpace; pictures.anisotropy = 8;
    mats = materials(ctx, pictures);
    pools = NAMES.map(n => { const m = MODELS[n]; return m.far.map((_, q) => { const k = new Kit(m.far.length === 2 && q === 1 ? 1 : q); m.make(k); const buf = buffer(32), geo = instanced(k.done(), buf), mesh = new THREE.Mesh(geo, m.glass ? mats.sheer : mats.solid); mesh.name = `furniture ${n} ${q}`; mesh.frustumCulled = false; mesh.castShadow = q < (m.shadow ?? 0); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.visible = false; if (m.glass) mesh.renderOrder = 3; root.add(mesh); return { mesh, buf, n: 0, geo }; }); });
    { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); hbuf = new THREE.InstancedInterleavedBuffer(new Float32Array(8 * 4000), 8); hbuf.setUsage(THREE.StreamDrawUsage); g.setAttribute('h0', new THREE.InterleavedBufferAttribute(hbuf, 4, 0)); g.setAttribute('h1', new THREE.InterleavedBufferAttribute(hbuf, 4, 4)); g.instanceCount = 0; halo = new THREE.Mesh(g, mats.halo); halo.name = 'furniture halos'; halo.frustumCulled = false; halo.visible = false; halo.renderOrder = 6; root.add(halo); }
     
    jobs.push({ key: 'cones', old: [], go: (function* () { for (const kind of CONE_KINDS) { coneMaterial(ctx, kind); yield; } for (const [tall, piece, dent] of slight.on ? SHAPES.slice(0, 1) : SHAPES) for (const kind of CONE_KINDS) { cone(ctx, shapeOf(kind, tall, piece, dent)); yield; } })() });
    sorted(ctx); ready = true; ctx.on('light', () => { stale = true; }); ctx.on('quality', () => { stale = true; }); Object.assign(feature, { stats, parts, names: NAMES, pools });
  },
  tile(t, ctx) {
    if (!ready) return; const key = `${t.i}_${t.j}`, object = new THREE.Group(), was = jobs.findIndex(j => j.key === key); object.name = 'furniture tile'; let gone = false, take = () => {};
    const make = function* (at: { i: number; j: number; lod: number; data: TileData }): Generator<void, void> {
      const { lists, boards, solids, lamps, perches, cones } = yield* assemble(at, ctx), words = at.lod === 0 ? yield* letter(boards) : null; if (gone) { words?.userData.free(); return; }
      const p: Part = { x: at.data.x0, z: at.data.z0, lists: lists.map(l => l.length ? new Float32Array(l) : undefined), solids: new Float32Array(solids), halo: new Float32Array(lamps) }, birds = perches.length ? new Float32Array(perches) : null; if (birds) ((ctx as any).perches ??= new Set()).add(birds);       
      parts.add(p); stale = true; where.x = 1e9; if (words) object.add(words); if (cones.length) object.add(...cones); if (object.children.length) { object.traverse(q => { q.static = true; }); object.updateMatrixWorld(true); (ctx as any).warm?.scan(object); }       
      take = () => { parts.delete(p); stale = true; where.x = 1e9; words?.userData.free(); if (birds) (ctx as any).perches.delete(birds); };
    }, job: Job = { key, go: make({ i: t.i, j: t.j, lod: t.lod, data: t.data }), old: was >= 0 ? jobs.splice(was, 1)[0].old : [] }; jobs.push(job); if ((ctx as any).curtain) work(1e9);       
    return { object: t.lod === 0 ? object : undefined, dispose() { gone = true; const q = jobs.find(j => j.key === key); if (q && q !== job) { q.old.push(take); return; } if (q) { jobs.splice(jobs.indexOf(q), 1); for (const f of q.old) f(); } take(); } };
  },
  frame(_, ctx) { if (!ready) return; if (jobs.length) { const c = ctx as any; work(c.curtain ? 1e9 : c.titled || c.hurry ? 6 : 1.5); } choose(ctx); },
  step(_, ctx) { if (ready) bump(ctx); }
};
