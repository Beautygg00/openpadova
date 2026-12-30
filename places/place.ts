export interface Place {
  id: string; name: string;
    origin: { lat: number; lon: number };   tiles: { i: number[]; j: number[] };
    sea: number;
    centre: number[];   square: { lat: number; lon: number };
    start: { lat: number; lon: number; yaw: number };
    sun: { lat: number; lon: number };
    dish: number[];
}
export function map({ origin: { lat, lon } }: Place) {
  const p = lat * Math.PI / 180, kx = 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p), kz = 111132.92 - 559.82 * Math.cos(2 * p) + 1.175 * Math.cos(4 * p);
  return { kx, kz, world: (la: number, lo: number): [number, number] => [(lo - lon) * kx, -(la - lat) * kz], lonlat: (x: number, z: number): [number, number] => [lon + x / kx, lat - z / kz] };
}
