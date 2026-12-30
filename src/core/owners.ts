const OWNER = ['tenements', 'tenements', 'homes', 'homes', 'blocks', 'blocks', 'blocks', 'blocks', 'blocks', '', 'blocks', 'homes'];
  export const here = new Set<string>();
export const owner = (kind: number) => { const o = OWNER[kind]; return o && here.has(o) ? o : 'buildings'; };
