import { viaducts, type Extra } from './viaduct'; import type { Way } from './strip';
onmessage = (e: MessageEvent<{ ways: Way[]; extra: Extra | null }>) => { const r = viaducts(e.data.ways, e.data.extra); (postMessage as any)(r); };
