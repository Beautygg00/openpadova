import * as TSL from 'three/tsl';
const { renderGroup } = TSL as any;
export const uniform = (v: any, type?: string) => (TSL as any).uniform(v, type).setGroup(renderGroup);
export const uniformArray = (v: any, type?: string) => (TSL as any).uniformArray(v, type).setGroup(renderGroup);
