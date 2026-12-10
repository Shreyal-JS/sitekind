import {KEY,loadProject} from './storage.js';
const key='sitekind:project-library:v1', limit=20, maxFile=2_000_000;
const object = x => x && typeof x==='object' && !Array.isArray(x);

export function parseBackup(text) {
 if(typeof text!=='string'||text.length>maxFile)return null;
 try {
   const raw=JSON.parse(text);
   if(!object(raw)||raw.stage!==3||!object(raw.data)||typeof raw.data.description!=='string'||!raw.data.description.trim()||!Array.isArray(raw.data.pages)||!object(raw.kit))return null;
   const valid=loadProject({getItem:k=>k===KEY?JSON.stringify(raw):null});
   return valid.stage===3?valid:null;
 } catch {return null;}
}
export function getCopies(storage) {
 try {
   const rows=JSON.parse(storage.getItem(key)||'[]');
   return Array.isArray(rows)?rows.filter(row=>object(row)&&typeof row.id==='string'&&typeof row.label==='string'&&typeof row.created==='string'&&typeof row.kind==='string'&&object(row.project)).slice(0,limit):[];
 } catch {return [];}
}
export function createCopy(storage,{project,label,kind='version',id=crypto.randomUUID(),created=new Date().toISOString()}) {
 if(typeof label!=='string'||!label.trim())return {ok:false,error:'Enter a name for this copy.'};
 try {
   const rows=getCopies(storage);
   if(rows.length>=limit)return {ok:false,error:'The library has 20 copies. Export or remove one to make space.'};
   const valid=parseBackup(JSON.stringify(project));
   if(!valid)return {ok:false,error:'This is not a valid saved project under 2 MB.'};
   const copy={id,label:label.trim().slice(0,90),created,kind,project:valid};
   storage.setItem(key,JSON.stringify([copy,...rows]));
   return {ok:true,copy};
 } catch {return {ok:false,error:'Browser storage is full or unavailable. The open project was not changed.'};}
}
export function deleteCopy(storage,id){
 try{storage.setItem(key,JSON.stringify(getCopies(storage).filter(x=>x.id!==id)));return true;}
 catch{return false;}
}
