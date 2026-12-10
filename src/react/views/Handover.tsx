import {useState} from 'react';
import {downloadBlob} from '../engines';
import {pages,niches,roles} from '../../core/catalog.js';
import {engine,download} from '../engines';
import {Field,Choice,Heading,Select} from '../components';
import type {Page,View,Block} from '../types';
import type {WorkspaceProps} from '../workspace';
const goalOptions=['Generate enquiries','Sell products','Build credibility','Educate visitors','Get bookings'];
const money=(n:number)=>'₹'+n.toLocaleString('en-IN');
async function exportZIP(d:WorkspaceProps['d'],kit:WorkspaceProps['project']['kit']){
 const {handoverZIP}=await import('../../engines/bundle.js');
 const files=new Map<string,Uint8Array>();
 const status:{id:string;title:string;status:string;filename?:string}[]=[];
 let remaining=20_000_000;
 if(d.generatedAssets?.length){
  const {readGeneratedFile}=await import('../mediaFiles');
  for(const asset of d.generatedAssets){
   const blob=await readGeneratedFile(asset.id).catch(()=>null);
   const ext=asset.mime==='image/jpeg'?'jpg':asset.mime==='image/png'?'png':asset.mime==='image/webp'?'webp':'';
   if(!blob||blob.type!==asset.mime||!ext||!/^gen-[a-f0-9-]{36}$/i.test(asset.id)){
    status.push({id:asset.id,title:asset.title,status:'not available on this device'});continue;
   }
   if(blob.size>remaining){status.push({id:asset.id,title:asset.title,status:'exceeds ZIP media budget; download separately'});continue;}
   const filename='GENERATED/'+asset.id+'.'+ext;
   files.set(filename,new Uint8Array(await blob.arrayBuffer()));
   remaining-=blob.size;
   status.push({id:asset.id,title:asset.title,status:'included',filename});
  }
 }
 downloadBlob('sitekind-handover.zip',new Blob([new Uint8Array(handoverZIP(d,kit,files,status))],{type:'application/zip'}));
 return status.filter(file=>file.status!=='included').length;
}
export default function Handover({project,d,update,edit,setView,selectedPage,setPage,changePage,setProject,setBlocks,copy,regenerate,mobile,setMobile}:WorkspaceProps){const [busy,setBusy]=useState(false),[message,setMessage]=useState('');async function save(){setBusy(true);setMessage('');try{const omitted=await exportZIP(d,project.kit);if(omitted)setMessage('Handover exported. '+omitted+' generated file(s) were not bundled; see GENERATED-FILES.json.')}catch{setMessage('Could not create the ZIP. Try the individual files or a project backup.')}finally{setBusy(false)}}return (<><Heading eyebrow="07 / BUILD WITH AI" title="Take your plan anywhere.">Use your own AI account. No inference or credits are supplied by Sitekind.</Heading><div className="sheet"><Choice data={d} k="aiTarget" label="Preferred AI" options={['ChatGPT','Claude','Gemini','Cursor','GitHub Copilot','Lovable','Bolt']} update={update}/><Field label="Preferred technology (optional)" value={edit('aiStack')} onChange={v=>update('aiStack',v)}/><Choice data={d} k="aiExperience" label="AI experience" options={['Beginner','Intermediate','Advanced']} update={update}/><p>Download the instructions, review for private information, and share with your selected tool. Request a plan before writing code.</p><div className="actions"><button disabled={busy} onClick={()=>void save()}>{busy?'Preparing ZIP…':'Download handover ZIP'}</button><button onClick={()=>copy(engine.handover(d,project.kit)['MASTER-PROMPT.md'])}>Copy master prompt</button><button className="quiet" onClick={()=>download('sitekind-ai-handover.md',Object.entries(engine.handover(d,project.kit)).map(([n,v])=>'# FILE: '+n+'\n\n'+v).join('\n\n---\n\n'))}>Combined export</button></div>{message&&<p role="status">{message}</p>}<div className="file-list">{Object.entries(engine.handover(d,project.kit)).map(([n,v])=><button className="quiet" key={n} onClick={()=>download(n,v)}>{n} <span>↓</span></button>)}</div></div></>)}
