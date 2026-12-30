import * as THREE from 'three/webgpu'; import { bitmap } from './image';
export async function picture<X extends THREE.Texture>(url: string, into = new THREE.Texture() as X): Promise<X> { into.image = await bitmap(url) as any; into.needsUpdate = true; return into; }
