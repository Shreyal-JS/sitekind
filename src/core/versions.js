import {KEY,loadProject} from './storage.js';
export const VERSIONS_KEY='sitekind:versions:1';
const MAX_VERSIONS=20;
export function listVersions(storage) {
  try {
    const list=JSON.parse(storage.getItem(VERSIONS_KEY)||'[]');
    return Array.isArray(list)?list.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&typeof x.at==='string'&&x.project?.stage===3).slice(0,MAX_VERSIONS):[];
  } catch {return [];}
}
export function saveVersion(storage,project,name,kind='version',id=globalThis.crypto.randomUUID(),at=new Date().toISOString()) {
  const label=name.trim().slice(0,80);
  if(!label||project.stage!==3) return {ok:false,error:'Start a project and enter a name first.'};
  const previous=listVersions(storage);
  if (previous.length>=MAX_VERSIONS) return {ok:false,error:'You have 20 saved copies. Download or remove one before adding another.'};
  try {
    const entry={id,name:label,kind,at,project:JSON.parse(JSON.stringify(project))};
    storage.setItem(VERSIONS_KEY,JSON.stringify([entry,...previous]));
    return {ok:true,entry};
  } catch {return {ok:false,error:'Browser storage is full or unavailable. Your open project was not changed.'};}
}
export function openVersion(entry) {
  return loadProject({getItem:key=>key===KEY?JSON.stringify(entry.project):null});
}
export function removeVersion(storage,id) {
  try {storage.setItem(VERSIONS_KEY,JSON.stringify(listVersions(storage).filter(x=>x.id!==id)));return true;}
  catch {return false;}
}
export function parseProjectCopy(raw) {
  if (typeof raw!=='string'||raw.length>2_000_000) return null;
  try {
    const candidate=JSON.parse(raw);
    if(candidate?.stage!==3||typeof candidate?.data?.description!=='string'||!candidate.data.description.trim())return null;
    const parsed=openVersion({project:candidate});
    return parsed.stage===3?parsed:null;
  } catch {return null;}
}
