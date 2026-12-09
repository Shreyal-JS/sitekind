import {useState} from 'react';
import {listVersions,saveVersion,openVersion,removeVersion,parseProjectCopy} from '../core/versions.js';
import type {Project} from './types';
import {download} from './engines';

export default function ProjectCopies({project,onOpen}:{project:Project;onOpen:(project:Project)=>void}){
 const [versions,setVersions]=useState(()=>listVersions(localStorage));
 const [name,setName]=useState('');
 const [notice,setNotice]=useState('');
 const save=(kind:'version'|'duplicate')=>{
   const label=name.trim()||(kind==='duplicate'?(project.data.name||'Project')+' copy':'');
   if(!label){setNotice('Enter a version name.');return;}
   const target=kind==='duplicate'?{...project,data:{...project.data,name:label}}:project;
   const result=saveVersion(localStorage,target,label,kind);
   setNotice(result.ok?'Saved locally.':result.error??'Could not save this copy.');
   if(result.ok){setVersions(listVersions(localStorage));setName('');}
 };
 const importCopy=async(file:File)=>{
   try{
     const p=(file.size<=2_000_000?parseProjectCopy(await file.text()):null) as Project|null;
     if(!p){setNotice('Choose a valid Sitekind project JSON of less than 2 MB.');return;}
     const result=saveVersion(localStorage,p,(p.data.name||'Project')+' imported','duplicate');
     if(!result.ok){setNotice(result.error??'Could not import this copy.');return;}
     setVersions(listVersions(localStorage));setNotice('Imported as a saved copy. Your open project was not changed.');
   }catch{setNotice('Could not read that file. Your open project was not changed.');}
 };
 const open=(entry:ReturnType<typeof listVersions>[number])=>{
   const next=openVersion(entry) as Project;
   if(next.stage!==3){setNotice('This copy is invalid and was not opened.');return;}
   if(!confirm('Open this copy? Your current project will be saved as a backup first.'))return;
   if(project.stage===3){
     const result=saveVersion(localStorage,project,(project.data.name||'Project')+' before opening a copy','version');
     if(!result.ok){setNotice(result.error??'Could not save the current project.');return;}
   }
   onOpen(next);setVersions(listVersions(localStorage));setNotice('Copy opened.');
 };
 return <details className="sheet"><summary>Saved versions and project copies</summary>
   <p>Stored on this browser only. Export a copy before clearing browser data.</p><label className="field"><span>Import project JSON as a copy</span><input type="file" accept=".json,application/json" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void importCopy(file)}}/></label>
   {project.stage===3&&<><label>Version or copy name <input maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label><div className="actions"><button onClick={()=>save('version')}>Save version</button><button className="quiet" onClick={()=>save('duplicate')}>Duplicate project</button></div></>}
   {notice&&<p role="status">{notice}</p>}
   {!versions.length?<p>No saved copies yet.</p>:<ul>{versions.map(entry=><li key={entry.id}><strong>{entry.name}</strong> <small>{new Date(entry.at).toLocaleString()}</small><div className="actions"><button className="quiet" aria-label={'Open '+entry.name} onClick={()=>open(entry)}>Open copy</button><button className="quiet" aria-label={'Download '+entry.name} onClick={()=>download('sitekind-project-copy.json',JSON.stringify(entry.project,null,2))}>Download JSON</button><button className="quiet" aria-label={'Remove '+entry.name} onClick={()=>{if(!confirm('Remove this saved copy?'))return;if(removeVersion(localStorage,entry.id)){setVersions(listVersions(localStorage));setNotice('Copy removed.')}else setNotice('Could not remove the saved copy.')}}>Remove</button></div></li>)}</ul>}
 </details>
}
