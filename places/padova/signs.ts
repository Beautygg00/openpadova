export type LL = readonly [lat: number, lon: number];
export const CENTRE: LL = [45.4076, 11.8766];
export const PLACES: { to: string; road?: string; at: LL; near?: boolean }[] = [
  { to: 'Centro', at: CENTRE }, { to: 'Stazione', at: [45.4177, 11.8805] }, { to: 'Bologna', road: 'A13', at: [45.36, 11.84] }, { to: 'Venezia', road: 'A4', at: [45.43, 11.99] }, { to: 'Vicenza', road: 'A4', at: [45.45, 11.75] }, { to: 'Chioggia', road: 'SS516', at: [45.36, 11.95] },
  { to: 'Basilica del Santo', at: [45.4014, 11.8809], near: true }, { to: 'Prato della Valle', at: [45.3985, 11.8765], near: true }, { to: 'Orto Botanico', at: [45.3990, 11.8807], near: true }, { to: 'Santa Giustina', at: [45.3964, 11.8800], near: true }];
export const ZONE: LL[] = [];
export const LINES = ['SIR1', '3', '5', '8', '12', '16', '18', '22'];
