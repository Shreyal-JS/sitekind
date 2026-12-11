import ProjectReview from '../ProjectReview';
import {planPage,auditCopy} from '../../engines/content.js';
import {createBlueprint} from '../../engines/blueprint.js';
import type {ContentPlan,View} from '../types';
import {useEffect,useRef,useState} from 'react';
import {Heading,Field} from '../components';
import {engine,download} from '../engines';
import {isResearchStale,RESEARCH_EVIDENCE_NOTICE,safeResearchSource,sanitizeResearchEvidence,sanitizeResearchRecord} from '../../core/researchEvidence.js';
import type {WorkspaceProps} from '../workspace';

type Evidence = NonNullable<ReturnType<typeof sanitizeResearchRecord>>;
type Side = 'existing' | 'competitor';
function EvidenceCard({record,label,changed,onRemove}:{record:Evidence;label:string;changed:boolean;onRemove:()=>void}){
 const {source,title,description,headings,navigation,observations,checkedAt,limits}=record;
 return <article className="sheet"><h3>{label}: {title||'Untitled page'}</h3>
 <p>Saved to this project · <time dateTime={checkedAt}>{new Date(checkedAt).toLocaleString()}</time></p>
 <p><a href={source} target="_blank" rel="noreferrer">Open original source ↗</a></p>
 {isResearchStale(checkedAt)&&<p className="notice">This snapshot is old or its date is uncertain. Recheck the source before relying on it.</p>}
 {changed&&<p className="notice">The edited URL differs from the saved snapshot. Analyze it to replace this snapshot.</p>}
 {description&&<p>{description}</p>}
 <details><summary>View captured headings and navigation</summary>
 <h4>Headings found ({headings.length})</h4>{headings.length?<ul>{headings.map((x,i)=><li key={i}>H{x.level}: {x.text}</li>)}</ul>:<p>None found.</p>}
 <h4>Navigation links found ({navigation.length})</h4>{navigation.length?<ul>{navigation.map((x,i)=><li key={i}>{x.label} <code>{x.path}</code></li>)}</ul>:<p>None found.</p>}
 {observations.length>0&&<><h4>Review notes</h4><ul>{observations.map(note=><li key={note}>{note}</li>)}</ul></>}
 </details>
 <p className="muted">{limits}</p><button type="button" className="quiet" onClick={onRemove}>Remove {label.toLowerCase()} snapshot</button></article>;
}
export default function Research({d,edit,update,project,setProject,setView,setPage,selectedPage}:WorkspaceProps){
 const content:ContentPlan=planPage(d,selectedPage);const claims:string[]=auditCopy(project.kit[selectedPage]||'',d);const decisions=createBlueprint(d,project.kit).decisions as {label:string;view:string}[];
 const evidence=sanitizeResearchEvidence(d.researchEvidence);
 const {existing:left,competitor:right}=evidence;
 const [hosts,setHosts]=useState<string[]>([]),[first,setFirst]=useState(left?.source||''),[second,setSecond]=useState(right?.source||''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[replaceNotice,setReplaceNotice]=useState('');
 const active=useRef<AbortController|null>(null);
 useEffect(()=>{
  const controller=new AbortController();
  void fetch('/api/research',{signal:controller.signal}).then(r=>r.ok?r.json():null)
   .then(r=>{if(!controller.signal.aborted&&Array.isArray(r?.hosts))setHosts(r.hosts.filter((host:unknown)=>typeof host==='string'))}).catch(()=>{});
  return()=>{controller.abort();const pending=active.current;active.current=null;pending?.abort()};
 },[]);
 const inspect=async(value:string,side:Side)=>{
  if(active.current)return;
  const target=safeResearchSource(value.trim());
  if(!target){setError('Enter an approved public HTTPS URL without credentials, query strings or fragments.');return;}
  setBusy(true);setError('');setReplaceNotice('');
  const controller=new AbortController();active.current=controller;
  const timeout=window.setTimeout(()=>controller.abort(),19000);
  try{
   const r=await fetch('/api/research?'+new URLSearchParams({url:target}),{signal:controller.signal});
   const result=await r.json();
   if(!r.ok)throw Error(typeof result.error==='string'?result.error:'Website analysis did not complete.');
   const record=sanitizeResearchRecord(result);
   if(!record||record.source!==target)throw Error('The server did not return a valid snapshot for this URL.');
   if(controller.signal.aborted)return;
   setProject(p=>({...p,data:{...p.data,researchEvidence:{...sanitizeResearchEvidence(p.data.researchEvidence),[side]:record}}}));
   setReplaceNotice('Snapshot added to the project and included in its exports.');
  }catch(e){
   if(active.current!==controller)return;
   setError((controller.signal.aborted?'Website analysis timed out.':e instanceof Error&&!(e instanceof SyntaxError)?e.message:'Website analysis did not complete.')+' Any previous snapshot was kept.');
  }finally{
   clearTimeout(timeout);
   if(active.current===controller){active.current=null;setBusy(false);}
  }
 };
 const remove=(side:Side)=>{
  const pending=active.current;active.current=null;pending?.abort();setBusy(false);setError('');
  setProject(p=>({...p,data:{...p.data,researchEvidence:{...sanitizeResearchEvidence(p.data.researchEvidence),[side]:null}}}));
  setReplaceNotice('Snapshot removed from the open project and future exports.');
 };
 const report=()=>download('sitekind-research.json',JSON.stringify({pages:d.pages,competitors:d.competitors,notes:d.competitorNotes,references:d.references,languages:d.languages,technicalNeeds:d.technicalNeeds,notice:RESEARCH_EVIDENCE_NOTICE,evidence,readiness:engine.readiness(d,project.kit)},null,2));
 return <><Heading eyebrow="09 / RESEARCH" title="Ground your decisions.">Compare evidence from public pages or keep manual references. Automated analysis does not copy pages into your drafts.</Heading>
 <ProjectReview data={d} drafts={project.kit} open={(view,page)=>{if(page)setPage(page);setView(view==='Overview'?'Content':view)}}/><details className="sheet"><summary>Content and project review</summary><h3>Content gaps · {selectedPage}</h3>{content.missing.length?content.missing.map(m=><p key={m.key}>{m.label}</p>):<p>No gaps detected by the local checklist.</p>}<h3>Claim review</h3>{claims.length?claims.map(f=><p key={f}>{f}</p>):<p>No supported-pattern warnings detected. Not fact verification.</p>}<h3>Unresolved project decisions</h3>{decisions.map(item=><p key={item.label}>{item.label} <button className="quiet" onClick={()=>setView((item.view==='Overview'?'Content':item.view) as View)}>Review</button></p>)}<button className="quiet" onClick={()=>setView('Content')}>Edit project details</button></details><section className="sheet"><h2>Compare public website pages</h2><p>Analyze one static page per URL. Only approved hosts are allowed; no login, scripts, redirects, or scraping of subpages.</p>
 {hosts.length?<><p>Allowed hosts: {hosts.join(', ')}</p><Field label="Existing website public URL" value={first} onChange={setFirst}/><button disabled={busy||!first.trim()} onClick={()=>void inspect(first,'existing')}>Analyze existing page</button><Field label="Competitor public URL" value={second} onChange={setSecond}/><button disabled={busy||!second.trim()} onClick={()=>void inspect(second,'competitor')}>Analyze competitor page</button></>:<p className="notice">Live website analysis needs a configured gateway and approved host list. Saved snapshots, manual notes and export still work.</p>}
 {busy&&<p role="status">Checking the public page…</p>}{replaceNotice&&<p role="status">{replaceNotice}</p>}{error&&<p role="alert">{error}</p>}
 </section>
 {left&&right&&<p className="notice">Existing page: {left.headings.length} headings and {left.navigation.length} navigation links. Competitor: {right.headings.length} headings and {right.navigation.length} navigation links. These counts describe the captured HTML, not overall site quality.</p>}
 {left&&<EvidenceCard record={left} label="Existing website" changed={safeResearchSource(first)!==left.source} onRemove={()=>remove('existing')}/>}
 {right&&<EvidenceCard record={right} label="Competitor" changed={safeResearchSource(second)!==right.source} onRemove={()=>remove('competitor')}/>}
 <div className="sheet"><h2>Project research notes</h2><Field label="Competitor websites" multiline value={edit('competitors')} onChange={v=>update('competitors',v)}/><Field label="Research findings and source links" multiline value={edit('competitorNotes')} onChange={v=>update('competitorNotes',v)}/><Field label="Moodboard / licensed asset references" multiline value={edit('references')} onChange={v=>update('references',v)}/><Field label="Target languages and regions" value={edit('languages')} onChange={v=>update('languages',v)}/><Field label="Technical requirements" multiline value={edit('technicalNeeds')} onChange={v=>update('technicalNeeds',v)}/><h3>Planned pages</h3><div className="chips">{d.pages.map(p=><span key={p}>{p}</span>)}</div><p>Saved snapshots travel with the project and its handover ZIP. Verify source facts and asset permissions before publication.</p><button onClick={report}>Export research brief</button></div></>;
}
