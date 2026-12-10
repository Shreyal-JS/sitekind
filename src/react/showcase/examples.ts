import {examples} from './catalog.js';
export {examples};
export type Example = typeof examples[number];
export const showcaseHref = '#/showcase';
export const exampleHref = (id: Example['id']) => `${showcaseHref}/${id}`;
