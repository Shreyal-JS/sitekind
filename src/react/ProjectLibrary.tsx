import {useEffect,useRef,useState} from 'react';
import {createCopy,deleteCopy,getCopies,parseBackup} from '../core/projectLibrary.js';
import {download} from './engines';
import type {Project} from './types';

export default function ProjectLibrary({project,onOpen,header=false}:{project:Project;onOpen:(p:Project)=>void;header?:boolean}){
 const menu=useRef<HTMLDetailsElement>(null);
 const close=()=>{if(menu.current)menu.current.open=false};
 useEffect(()=>{if(!header)return;const outside=(event:PointerEvent)=>{if(menu.current?.open&&event.target instanceof Node&&!menu.current.contains(event.target))menu.current.open=false};const keyboard=(event:KeyboardEvent)=>{if(event.key==='Escape'&&menu.current?.open){menu.current.open=false;menu.current.querySelector('summary')?.focus()}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',keyboard);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',keyboard)}},[header]);
 const [rows,setRows]=useState(()=>getCopies(localStorage));
 const [label,setLabel]=useState('');
 const [message,setMessage]=useState('');
 const refresh=()=>setRows(getCopies(localStorage));
 const save=(kind:'version'|'duplicate')=>{
   const name=label.trim()||(kind==='duplicate'?(project.data.name||'Project')+' copy':'');
   const target=kind==='duplicate'?{...project,data:{...project.data,name}}:project;
   const result=createCopy(localStorage,{project:target,label:name,kind});
   if(result.ok){refresh();setLabel('');}
   setMessage(result.ok?'Saved in this browser. The open project was not changed.':result.error||'Could not save.');
 };
 const importCopy=async(file:File)=>{
   try {
     const imported=(file.size<=2_000_000?parseBackup(await file.text()):null) as Project|null;
     if(!imported){setMessage('Choose a valid Sitekind project JSON under 2 MB.');return;}
     const result=createCopy(localStorage,{project:imported,label:(imported.data.name||'Project')+' (imported)',kind:'import'});
     if(result.ok)refresh();
     setMessage(result.ok?'Imported as a separate copy. The open project was not changed.':result.error||'Could not import.');
   } catch {setMessage('Could not read this file.');}
 };
 const open=(row:ReturnType<typeof getCopies>[number])=>{
   const next=parseBackup(JSON.stringify(row.project)) as Project|null;
   if(!next){setMessage('This saved copy is invalid.');return;}
   if(project.stage===3){
     if(!confirm('Open this copy? First save your current project as a restore point.'))return;
     const backup=createCopy(localStorage,{project,label:(project.data.name||'Project')+' before opening '+row.label});
     if(!backup.ok){setMessage(backup.error||'Could not back up the open project.');return;}
   }
   onOpen(next);refresh();setMessage('Saved copy opened.');if(header)close();
 };
 return <><details ref={menu} className={header?'header-library':'sheet'}><summary>{header?'Saved projects':'Project versions and copies'}</summary><div className={header?'library-popover':'library-content'}>{header&&<button type="button" className="quiet library-close" onClick={()=>{close();menu.current?.querySelector('summary')?.focus()}}>Close saved projects</button>}
   <p>These copies are local to this browser. Download JSON before clearing browser data.</p>
   {project.stage===3&&<><label className="field"><span>Version or copy name</span><input maxLength={80} value={label} onChange={e=>setLabel(e.target.value)}/></label><div className="actions"><button onClick={()=>save('version')}>Save version</button><button className="quiet" onClick={()=>save('duplicate')}>Duplicate project</button></div></>}
   <label className="field"><span>Import project JSON as a copy</span><input type="file" accept=".json,application/json" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void importCopy(file);}}/></label>
   {!header&&message&&<p role="status">{message}</p>}
   {!rows.length?<p>No saved copies yet.</p>:<ul>{rows.map(row=><li key={row.id}><p><strong>{row.label}</strong> · {row.kind||'version'} · {new Date(row.created).toLocaleString()}</p><div className="actions"><button className="quiet" aria-label={'Open '+row.label} onClick={()=>open(row)}>Open</button><button className="quiet" aria-label={'Download '+row.label} onClick={()=>download('sitekind-project-copy.json',JSON.stringify(row.project,null,2))}>Download JSON</button><button className="quiet" aria-label={'Remove '+row.label} onClick={()=>{if(confirm('Remove this saved copy?')){if(deleteCopy(localStorage,row.id)){refresh();setMessage('Copy removed.');}else setMessage('Could not remove the copy.');}}}>Remove</button></div></li>)}</ul>}
 </div></details>{header&&message&&<span role="status" className="library-status">{message}</span>}</>;
}
