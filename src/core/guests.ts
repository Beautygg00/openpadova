export type Role = 'any' | 'old' | 'child' | 'resident' | 'cleaner' | 'builder' | 'outreach' | 'vendor' | 'cook' | 'office' | 'courier' | 'cyclist' | 'scooterist' | 'driver';
export interface Guest {
  x: number; y: number; z: number;   yaw: number;
    clip: string;   ph: number;   rate: number;
    pitch?: number;
    roll?: number;
    look: number;   fade: number; scale: number; talking: boolean; woman: boolean; figure: string;
}
export interface Guests {
    ready: boolean;
  take(o: { seed: number; role?: Role; clip: string; x: number; y: number; z: number; yaw: number }): Guest | null;
    play(g: Guest, clip: string, fade?: number): void;
  drop(g: Guest): void; has(clip: string): boolean;
}
export interface Halt { x: number; z: number; yaw: number; kind: 'bus';   waiting: number;   open?: number;   id?: number }
