export type Spot = { lat: number; lon: number; yaw: number; on?: [string, 'n' | 's' | 'e' | 'w', number] };
const S = 0, E = Math.PI / 2, N = Math.PI, W = -Math.PI / 2;
export const SPOTS: Record<string, Spot> = {
  'singer': { lat: 55.86375, lon: -4.253, yaw: S, on: ['Buchanan Street', 'e', 4.5] },
  'piper': { lat: 55.861472, lon: -4.253652, yaw: S, on: ['Buchanan Street', 'e', 6.5] },
  'brass': { lat: 55.86129, lon: -4.253801, yaw: W, on: ['Buchanan Street', 'e', 6.5] },
  'fiddler': { lat: 55.8603, lon: -4.25418, yaw: E, on: ['Buchanan Street', 'w', 7] },
  'pipe-and-drum': { lat: 55.8593, lon: -4.2545, yaw: W, on: ['Buchanan Street', 'e', 6.5] },
  'sax': { lat: 55.85805, lon: -4.2551, yaw: E, on: ['St. Enoch Square', 'w', 6] },
  'carols': { lat: 55.861192, lon: -4.250398, yaw: S },
  'doorman': { lat: 55.858908, lon: -4.254556, yaw: W },
  'taxi queue': { lat: 55.860638, lon: -4.257891, yaw: W, on: ['Gordon Street', 'n', -.75] },
  'duke': { lat: 55.860094, lon: -4.252027, yaw: S },
  'light show': { lat: 55.860992, lon: -4.24886, yaw: E },
  'umbrella north': { lat: 55.85852, lon: -4.2581, yaw: S, on: ['Argyle Street', 'n', 0] },
  'umbrella': { lat: 55.858488, lon: -4.258347, yaw: N, on: ['Argyle Street', 's', 0] },
  'barras': { lat: 55.8547, lon: -4.2366, yaw: S, on: ['Moncur Street', 's', 0] },
  'watchnight': { lat: 55.863, lon: -4.2354, yaw: E },
  'steps': { lat: 55.8641, lon: -4.2528, yaw: S }
};
