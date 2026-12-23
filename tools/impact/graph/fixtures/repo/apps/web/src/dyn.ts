const name = "x";
export const load = () => import(`./pages/${name}`);
export const load2 = (m: string) => import(m);
export const req = (m: string) => require(m);
export const tpl = () => import(`./lazy`);
