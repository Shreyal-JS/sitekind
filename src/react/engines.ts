import {generateDrafts} from '../engines/content.js';
import {designPlan,wireBlocks,designMarkdown} from '../engines/design.js';
import {estimate,featureOptions} from '../engines/scope.js';
import {aiFiles} from '../engines/handover.js';
import {readiness} from '../engines/quality.js';
import {mediaLinks} from '../adapters/media.js';
import {loadProject,saveProject,defaults} from '../core/storage.js';
import type {Project,ProjectData,Design,Estimate,Block} from './types';
export const engine={
 drafts:(d:ProjectData)=>generateDrafts(d) as Record<string,string>,
 design:(d:ProjectData)=>designPlan(d) as Design,
 blocks:(d:ProjectData,p:string)=>wireBlocks(d,p) as Block[],
 designFile:(d:ProjectData)=>designMarkdown(d),
 estimate:(d:ProjectData)=>estimate(d) as unknown as Estimate,
 features:(d:ProjectData)=>featureOptions(d) as unknown as [string,number][],
 handover:(d:ProjectData,k:Record<string,string>)=>aiFiles(d,k) as Record<string,string>,
 readiness:(d:ProjectData,k:Record<string,string>)=>readiness(d,k) as [string,boolean][],
 media:(d:ProjectData)=>mediaLinks(d) as [string,string,string][]
};
export const persistence={load:()=>loadProject(localStorage) as Project,save:(p:Project)=>saveProject(localStorage,p),empty:()=>defaults() as Project};
export function downloadBlob(name:string,blob:Blob){
 const url=URL.createObjectURL(blob);
 const anchor=document.createElement('a');anchor.href=url;anchor.download=name;
 document.body.append(anchor);anchor.click();anchor.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export function download(name:string,content:string){
 downloadBlob(name,new Blob([content],{type:name.endsWith('.json')?'application/json':'text/plain;charset=utf-8'}));
}
