import {useEffect,useState} from 'react';
import {Heading,Field} from '../components';
import {engine,download} from '../engines';
import type {WorkspaceProps} from '../workspace';
type Evidence={source:string;checkedAt:string;title:string;description:string;canonicalPath:string;language:string;headings:{level:number;text:string}[];navigation:{label:string;path:string}[];observations:string[];limits:string};
function EvidenceCard({record,label}:{record:Evidence;label:string}){
 const {source,title,description,headings,navigation,observations,checkedAt,limits}=record;
 return <article className="sheet"><h3>{label}: {title||'Untitled page'}</h3>
 <p><a href={source} target="_blank" rel="noreferrer">Open original source ↗</a> · {new Date(checkedAt).toLocaleString()}</p>
 {description&&<p>{description}</p>}
 <h4>Headings found ({headings.length})</h4>{headings.length?<ul>{headings.map((x,i)=><li key={i}>H{x.level}: {x.text}</li>)}</ul>:<p>None found.</p>}
 <h4>Navigation links found ({navigation.length})</h4>{navigation.length?<ul>{navigation.map((x,i)=><li key={i}>{x.label} <code>{x.path}</code></li>)}</ul>:<p>None found.</p>}
 {observations.length>0&&<><h4>Review notes</h4><ul>{observations.map(note=><li key={note}>{note}</li>)}</ul></>}
 <p className="muted">{limits}</p></article>;
}
export default function Research({d,edit,update,project}:WorkspaceProps){
 const [hosts,setHosts]=useState<string[]>([]),[first,setFirst]=useState(''),[second,setSecond]=useState(''),[left,setLeft]=useState<Evidence|null>(null),[right,setRight]=useState<Evidence|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();void fetch('/api/research',{signal:controller.signal}).then(r=>r.ok?r.json():null).then(r=>{if(Array.isArray(r?.hosts))setHosts(r.hosts)}).catch(()=>{});return()=>controller.abort()},[]);
 const inspect=async(value:string,name:'first'|'second')=>{
  setBusy(true);setError('');const save=name==='first'?setLeft:setRight;save(null);
  try{const r=await fetch('/api/research?'+new URLSearchParams({url:value.trim()}),{signal:AbortSignal.timeout(19000)});const result=await r.json();if(!r.ok)throw Error(result.error||'Website analysis did not complete.');save(result as Evidence);}
  catch(e){setError(e instanceof Error?e.message:'Website analysis did not complete.');}finally{setBusy(false);}
 };
 const report=()=>download('sitekind-research.json',JSON.stringify({pages:d.pages,competitors:d.competitors,notes:d.competitorNotes,references:d.references,languages:d.languages,technicalNeeds:d.technicalNeeds,evidence:{existing:left,competitor:right},readiness:engine.readiness(d,project.kit)},null,2));
 return <><Heading eyebrow="09 / RESEARCH" title="Ground your decisions.">Compare evidence from public pages or keep manual references. Automated analysis does not copy pages into your drafts.</Heading>
 <section className="sheet"><h2>Compare public website pages</h2><p>Analyze one static page per URL. Only approved hosts are allowed; no login, scripts, redirects, or scraping of subpages.</p>
 {hosts.length?<><p>Allowed hosts: {hosts.join(', ')}</p><Field label="Existing website public URL" value={first} onChange={setFirst}/><button disabled={busy||!first.trim()} onClick={()=>void inspect(first,'first')}>Analyze existing page</button><Field label="Competitor public URL" value={second} onChange={setSecond}/><button disabled={busy||!second.trim()} onClick={()=>void inspect(second,'second')}>Analyze competitor page</button></>:<p className="notice">Live website analysis needs a configured gateway and approved host list. Manual notes and export still work.</p>}
 {busy&&<p role="status">Checking the public page…</p>}{error&&<p role="alert">{error}</p>}
 </section>
 {left&&right&&<p className="notice">Existing page: {left.headings.length} headings and {left.navigation.length} navigation links. Competitor: {right.headings.length} headings and {right.navigation.length} navigation links. These counts describe the captured HTML, not overall site quality.</p>}
 {left&&<EvidenceCard record={left} label="Existing website"/>}{right&&<EvidenceCard record={right} label="Competitor"/>}
 <div className="sheet"><h2>Project research notes</h2><Field label="Competitor websites" multiline value={edit('competitors')} onChange={v=>update('competitors',v)}/><Field label="Research findings and source links" multiline value={edit('competitorNotes')} onChange={v=>update('competitorNotes',v)}/><Field label="Moodboard / licensed asset references" multiline value={edit('references')} onChange={v=>update('references',v)}/><Field label="Target languages and regions" value={edit('languages')} onChange={v=>update('languages',v)}/><Field label="Technical requirements" multiline value={edit('technicalNeeds')} onChange={v=>update('technicalNeeds',v)}/><h3>Planned pages</h3><div className="chips">{d.pages.map(p=><span key={p}>{p}</span>)}</div><p>Verify facts and asset permissions before publication. Export the analyzed evidence before leaving this view.</p><button onClick={report}>Export research brief</button></div></>;
}
