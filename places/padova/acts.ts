export type Spot = { lat: number; lon: number; yaw: number; on?: [string, 'n' | 's' | 'e' | 'w', number] };
export const SPOTS: Record<string, Spot> = {};
