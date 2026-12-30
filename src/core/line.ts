  const LON = 11.876, LAT = 45.3985, KX = 78298.422, KZ = 111139.532;
 
export const lonlat = (x: number, z: number): [number, number] => [LON + x / KX, LAT - z / KZ];
export const world = (lon: number, lat: number): [number, number] => [(lon - LON) * KX, (LAT - lat) * KZ];
const GRID = 10, WINDOW = 25;
 
export function ups(D: ArrayLike<number>, Y: ArrayLike<number>, n: number) {
  const d = D[n - 1], m = Math.max(2, Math.ceil(d / GRID) + 1), g = d / (m - 1) || 1, raw = new Float64Array(m), h = new Float64Array(m); for (let i = 0, k = 0; i < m; i++) { const s = i * g; while (k < n - 2 && D[k + 1] < s) k++; raw[i] = Y[k] + (Y[k + 1] - Y[k]) * Math.min(1, (s - D[k]) / (D[k + 1] - D[k] || 1)); }
  const w = Math.round(WINDOW / g); for (let i = 0; i < m; i++) { let s = 0, t = 0; const r = Math.min(w, i, m - 1 - i); for (let j = -r; j <= r; j++) { const f = r + 1 - Math.abs(j); s += raw[i + j] * f; t += f; } h[i] = s / t; }
   
  let climb = 0, drop = 0, base = h[0], far = h[0], up = true; for (let i = 1; i < m; i++) { const v = h[i]; if (up ? v > far : v < far) far = v; else if (Math.abs(v - far) > 2) { if (up) climb += Math.max(0, far - base); else drop += Math.max(0, base - far); base = far; far = v; up = !up; } } if (up) climb += Math.max(0, far - base); else drop += Math.max(0, base - far);
  return { m, g, w, raw, h, climb, drop,   at: (s: number) => { const t = Math.min(m - 1, s / g), i = Math.min(m - 2, Math.floor(t)); return h[i] + (h[i + 1] - h[i]) * (t - i); } };
}
const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
 
export function gpx(t: { n: number; x: ArrayLike<number>; z: ArrayLike<number>; y: ArrayLike<number> }, name: string, link: string, by = 'Padova in bici'): string {
  const l: string[] = []; for (let k = 0; k < t.n; k++) { const [lon, lat] = lonlat(t.x[k], t.z[k]); l.push(`<trkpt lat="${lat.toFixed(6)}" lon="${lon.toFixed(6)}"><ele>${t.y[k].toFixed(1)}</ele></trkpt>`); }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="${by}" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">\n<metadata><name>${safe(name)}</name><copyright author="OpenStreetMap contributors"><license>https://www.openstreetmap.org/copyright</license></copyright><link href="${safe(link)}"/></metadata>\n<trk><name>${safe(name)}</name><type>cycling</type><trkseg>\n${l.join('\n')}\n</trkseg></trk>\n</gpx>\n`;
}
 
export const filed = (name: string) => `${name.normalize('NFD').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()}.gpx`;
 
export async function hand(file: File): Promise<boolean> {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); return true;
}
