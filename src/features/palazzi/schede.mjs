/** Le schede di SS80 (vie.js) in JSON: node src/features/palazzi/schede.mjs /home/user/padova/ss80/public. I pezzi unici restano col loro nome. */
import { readFileSync, writeFileSync } from 'node:fs';
const D = process.argv[2], src = readFileSync(`${D}/vie.js`, 'utf8').replace(/^import .*$/m, '').replace(/^export /gm, ''), { SCHEDE } = new Function(`${src}; return { SCHEDE };`)(), P = JSON.parse(readFileSync(`${D}/padova.json`, 'utf8'));
const NOMI = { 132001259: 'ottanta', 132001281: 'sporto', 131997252: 'gatta', 131997004: 'tende', 131997349: 'tende', 131990697: 'barocca', 131987808: 'campaniletto', 131986927: 'nane', 131997763: 'loggia', 131987814: 'bovindo', 131987838: 'dentelli', 131991505: 'archialti', 131990255: 'archialti', 131991907: 'archialti', 131987848: 'servi', 131991410: 'tende', 131990410: 'tende', 131989158: 'tende', 131989469: 'banca' };
const segs = P.routes.slice(1).flatMap(r => r.slice(1).map((q, k) => [r[k][0], r[k][1], q[0], q[1]])), out = {};
for (const [id, s] of Object.entries(SCHEDE)) {
  const b = P.buildings.find(b => b[0] === +id), o = { ...s }; if (s.extra) { o.extra = NOMI[id]; if (!o.extra) throw Error('extra senza nome ' + id); }
  if (b) { const p = b[2], cx = p.reduce((a, q) => a + q[0], 0) / p.length, cz = p.reduce((a, q) => a + q[1], 0) / p.length; let d = 1e9, w; for (const g of segs) { const q = Math.hypot((g[0] + g[2]) / 2 - cx, (g[1] + g[3]) / 2 - cz); if (q < d) { d = q; w = g; } } const l = Math.hypot(w[2] - w[0], w[3] - w[1]); o.verso = [+((w[2] - w[0]) / l).toFixed(3), +((w[3] - w[1]) / l).toFixed(3)]; o.via = [+w[0].toFixed(1), +w[1].toFixed(1)]; }
  out[id] = o;
}
writeFileSync(new URL('./schede.json', import.meta.url), '{\n' + Object.entries(out).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n') + '\n}\n'); console.log(Object.keys(out).length, 'schede');
