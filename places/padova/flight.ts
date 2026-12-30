export type Point = [x: number, z: number, up: number, yaw: number, pitch: number];
export const LINE: Point[] = [[-170, -150, 62, 125, -14], [-120, -190, 60, 140, -14], [-50, -215, 58, 160, -14], [30, -215, 58, 180, -14], [110, -185, 60, 205, -14], [40, -230, 60, 180, -14]];
export const ROUND = 90;
export type Look = [x: number, z: number, up: number];
const GIUSTINA: Look = [286, 240, 34], ISOLA: Look = [40, 8, 3], LOGGIA: Look = [-86, -47, 9], SANTO: Look = [390, -330, 34], ANGELI: Look = [-10, -165, 9];
export interface Hold { name: string; page: string; aim: Look; zoom: number; of: string[]; stone?: number }
const HELD: Record<string, Hold> = {
  loggia: { name: 'Loggia Amulea', page: 'loggia', aim: LOGGIA, zoom: 1.5, of: ['Loggia Amulea'] },
  giustina: { name: 'Santa Giustina', page: 'giustina', aim: GIUSTINA, zoom: 1.25, of: ['Basilica di Santa Giustina'] },
  santo: { name: 'Il Santo', page: 'santo', aim: SANTO, zoom: 2, of: ["Basilica di Sant'Antonio"] } };
export const STREET = 30;
export const TOUR: [x: number, z: number, up: number, pace: number, look: Look, hold?: Hold][] = [
  [30, -260, 62, 60, ISOLA], [-60, -170, 40, 55, ISOLA], [-40, -90, 26, 45, LOGGIA], [-20, -10, 22, 40, LOGGIA, HELD.loggia], [30, 60, 24, 45, GIUSTINA], [120, 90, 28, 45, GIUSTINA, HELD.giustina], [190, 60, 34, 55, GIUSTINA], [230, -60, 48, 65, SANTO, HELD.santo], [260, -200, 50, 55, SANTO], [180, -180, 46, 60, ANGELI], [90, -150, 34, 50, ISOLA]];
export const LAND: [x: number, z: number, yaw: number, back: number] = [-14, -127, 158, 16];
export const STARTS = ['prato', 'santo', 'giustina', 'loggia', 'orto', 'umberto'];
export const STANDS: Record<string, [x: number, z: number, yaw: number, top?: number]> = {
  prato: [LAND[0], LAND[1], LAND[2]], santo: [279, -297, 74], giustina: [190, 150, 138], loggia: [-45, -42, 262], orto: [297, -120, 118], umberto: [-20, -215, 350] };
export const MAP = { x: 60, z: -60, far: 900 };
