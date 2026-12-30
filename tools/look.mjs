/** A picture of one building, taken from the street in front of it.
 *  npm run look -- 282                    writes shots/282.png and says where the camera stood
 *  npm run look -- tolbooth --side w      a landmark, by the name of its file in src/features/landmarks/places
 *  npm run look -- 282 --out before.png --side s --far 30 --eye 4 --hour 13      side: n ne e se s sw w nw, the front to look at; far and eye in metres */
import { spawnSync } from 'node:child_process'; import { existsSync, mkdirSync } from 'node:fs'; import { dirname } from 'node:path';
import { open, place, root, town } from './blocks/town.mjs'; import { walls } from './blocks/walk.mjs';
const word = process.argv[2] ?? '', id = Number(word), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, SIDES = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'], side = w => SIDES[(Math.round(Math.atan2(w.nz, w.nx) / (Math.PI / 4)) + 8) % 8];
const own = /^[a-z][\w-]*$/.test(word) && existsSync(`${root}src/features/landmarks/places/${word}.ts`); if (!own && !Number.isInteger(id)) { console.error('npm run look -- <number>      the number comes from: npm run houses -- --at <lat>,<lon> --r 70'); process.exit(2); }
let shot; if (own) await open(async load => {
  const L = Object.values(await load(`features/landmarks/places/${word}.ts`)).find(q => q && typeof q.build === 'function'); if (!L) { console.error(`${word}.ts makes no landmark`); process.exit(1); } const want = arg('side'), a = want ? SIDES.indexOf(want) * Math.PI / 4 : Math.PI / 2 - L.yaw * Math.PI / 180, nx = Math.cos(a), nz = Math.sin(a), far = L.r + +arg('far', Math.max(12, L.r * .9, L.h * .9)), eye = +arg('eye', Math.max(1.7, L.h * .3)), [la, lo] = place(L.x + nx * far, L.z + nz * far);
  shot = { ll: `${la.toFixed(6)},${lo.toFixed(6)},${((Math.atan2(-nx, nz) * 180 / Math.PI + 360) % 360).toFixed(0)}`, eye: eye.toFixed(1), tilt: String(Math.round(Math.atan2(L.h * .45 - eye, far) * 180 / Math.PI)) }; console.log(`${L.name}, from the ${want ?? 'front'}`);
}); else await open(async load => {
  const H = (await town(load, 0)).filter(h => (h.b.whole ?? h.id) === id), all = H.flatMap(h => walls(h).map(w => ({ ...w, h: h.b.h }))).sort((a, b) => b.L - a.L); if (!all.length) { console.error(`${id}: no such house, or it is a landmark (src/features/landmarks/places)`); process.exit(1); }
  const want = arg('side'), w = all.find(q => side(q) === want) ?? all[0], far = +arg('far', Math.min(45, Math.max(16, w.L * .8, w.h * 1.1))), eye = +arg('eye', Math.max(1.7, w.h * .35)), [la, lo] = place(w.x + w.nx * far, w.z + w.nz * far), turn = (Math.atan2(-w.nx, w.nz) * 180 / Math.PI + 360) % 360;
  shot = { ll: `${la.toFixed(6)},${lo.toFixed(6)},${turn.toFixed(0)}`, eye: String(eye.toFixed(1)), tilt: String(Math.round(Math.atan2(w.h * .5 - eye, far) * 180 / Math.PI)) }; console.log(`house ${id}, ${side(w)} front, ${w.L.toFixed(0)} m wide, ${w.h.toFixed(0)} m high; fronts: ${[...new Set(all.map(side))].join(' ')}`);
});
const out = arg('out', `shots/${word}.png`); mkdirSync(dirname(out), { recursive: true });
const r = spawnSync(process.execPath, ['tools/shot.mjs', '--out', out, '--ll', shot.ll, '--eye', shot.eye, '--tilt', shot.tilt, '--hour', arg('hour', '12'), '--skip', 'people,cars,vehicles', '--own'], { cwd: root, stdio: 'inherit' }); if (!r.status) console.log(out); process.exit(r.status ?? 1);
