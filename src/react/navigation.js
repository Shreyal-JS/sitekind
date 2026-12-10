export const views=['Overview','Content','Design','Structure','Media','Scope','Handover','Studio','Research'];
export function routeFromHash(hash){if(hash==='#/design/preview')return 'Design';const slug=String(hash).replace(/^#\/?/,'').toLowerCase();return views.find(v=>v.toLowerCase()===slug)||'Overview'}
export function hashFor(view){return '#/'+(views.includes(view)?view:'Overview').toLowerCase()}
