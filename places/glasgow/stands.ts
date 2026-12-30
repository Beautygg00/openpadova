export const BIKES: { name: string; x: number; z: number; long: number }[] = [{ name: 'Hope Street', x: -1646, z: -618, long: 21 }, { name: 'Clyde Street', x: -1206.8, z: 77.9, long: 5.3 }];
export const POSTS: { ll: [number, number]; street: string; body: 'AMBULANCE' | 'CAR' | 'VAN';   why: string }[] = [
  { ll: [55.86190, -4.24700], street: 'George Street', body: 'AMBULANCE', why: 'George Street has a marked ambulance bay; its exact metres are a guess' },
  { ll: [55.86360, -4.23500], street: 'Castle Street', body: 'AMBULANCE', why: 'Royal Infirmary, Castle Street side; the place on the street is a guess' },
  { ll: [55.86905, -4.25560], street: 'Maitland Street', body: 'VAN', why: 'Maitland Street, beside the police compound' },
  { ll: [55.86878, -4.25540], street: 'Maitland Street', body: 'CAR', why: 'Maitland Street, beside the police compound (as above)' },
  { ll: [55.86085, -4.25095], street: 'George Square', body: 'VAN', why: 'George Square: a van of the city centre patrol; a guess, not seen on a photograph' }];
export const CHARM: 'cone' | '' = 'cone';
