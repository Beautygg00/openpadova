export type Point = [x: number, z: number, up: number, yaw: number, pitch: number];
export const LINE: Point[] = [[-1722, -652, 96, 98, -12], [-1692, -647, 93, 97, -12], [-1664, -641, 90, 96, -12], [-1656, -627, 91, 95, -12], [-1688, -629, 94, 96, -12], [-1718, -636, 96, 97, -12]];
  export const ROUND = 90;
  export type Look = [x: number, z: number, up: number];
const HOTEL: Look = [-1586, -556, 44], DUKE: Look = [-1226, -512, 9], STEEPLE: Look = [-695, -148, 24], CHAMBERS: Look = [-1006, -606, 38], SCOTT: Look = [-1106, -629, 20];
export interface Hold { name: string; page: string; aim: Look; zoom: number;   of: string[];   stone?: number }
const HELD: Record<string, Hold> = {
  hotel: { name: 'Central Station Hotel', page: 'central-station', aim: [-1592, -550, 38], zoom: 1.01, of: ['Central Station'] },
  steeple: { name: 'Tolbooth Steeple', page: 'tolbooth', aim: [-701, -156, 20], zoom: 1.16, of: ['Tolbooth Steeple'] },
  duke: { name: 'Duke of Wellington', page: 'duke', aim: [-1222.38, -510.55, 3.1], zoom: 3.12, of: ['Duke of Wellington'], stone: .16 },
  chambers: { name: 'City Chambers', page: 'city-chambers', aim: [-1005, -622, 29], zoom: 1.10, of: ['Glasgow City Chambers'] },
  scott: { name: 'Scott Monument', page: 'scott', aim: [-1101, -629.5, 13.8], zoom: 1.84, of: ['Scott Monument'] }
};
  export const STREET = 30;
export const TOUR: [x: number, z: number, up: number, pace: number, look: Look, hold?: Hold][] = [
  [-1668, -578, 54, 50, HOTEL],
  [-1656, -590, 30, 46, HOTEL, HELD.hotel],
  [-1588, -644, 44, 50, HOTEL],
  [-1460, -665, 40, 72, [-1352, -575, 8]],
  [-1343, -601, 31, 78, [-1373, -470, 9]],
  [-1360, -531, 19, 62, [-1397, -354, 9]],
  [-1384, -414, 18, 62, [-1385, -300, 10]],
  [-1392, -356, 20, 52, [-1400, -270, 6]],
  [-1398, -312, 21, 44, [-1394, -230, 7]],
  [-1383, -287, 22, 32, [-1291, -274, 12]],
  [-1291, -273, 21, 60, [-1111, -232, 13]],
  [-1177, -247, 20, 80, [-864, -178, 18]],
  [-1001, -210, 20, 90, STEEPLE],
  [-809, -165, 20, 84, STEEPLE],
  [-737, -124, 12, 60, STEEPLE, HELD.steeple],
  [-684, -146, 29, 46, STEEPLE],
  [-651, -224, 27, 54, [-590, -330, 12]],
  [-590, -330, 26, 70, [-620, -405, 12]],
  [-622, -408, 34, 56, [-845, -452, 12]],
  [-764, -438, 24, 80, [-956, -472, 12]],
  [-898, -462, 19, 64, DUKE],
  [-1067, -489, 14, 60, DUKE],
  [-1158, -505, 12, 38, DUKE],
  [-1196, -511, 8, 30, DUKE, HELD.duke],
  [-1208, -531, 19, 24, [-1196, -590, 14]],
  [-1200, -574, 24, 36, [-1180, -640, 12]],
  [-1182, -622, 22, 44, CHAMBERS],
  [-1100, -590, 31, 46, CHAMBERS, HELD.chambers],
  [-1050, -632, 22, 40, CHAMBERS],
  [-1105, -690, 29, 44, SCOTT, HELD.scott],
  [-1230, -705, 44, 56, SCOTT],
  [-1345, -700, 52, 70, SCOTT],
  [-1415, -630, 54, 78, CHAMBERS]
];
export const LAND: [x: number, z: number, yaw: number, back: number] = [-1154.48, -598.36, 88, 16];
export const STARTS = ['george-square', 'duke', 'buchanan-street', 'central-station', 'barras', 'squiggly'];
export const STANDS: Record<string, [x: number, z: number, yaw: number, top?: number]> = {
  'george-square': [LAND[0], LAND[1], LAND[2]],
  duke: [-1208.7, -511, 271],
  'buchanan-street': [-1373, -465, 11],
  'central-station': [-1580, -565, 250],
  barras: [-290, 8, 125],
  squiggly: [-1911, -109, 225],
  'city-chambers': [-1076, -642, 112, 41],
  tolbooth: [-746.2, -126.8, 68, 35],
  barrowland: [-297.4, -1.5, 125]
};
export const MAP = { x: -1230, z: -420, far: 1500 };
