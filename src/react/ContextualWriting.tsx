import {useEffect,useId,useRef,useState} from 'react';
import {contextualBody,prepareWritingContext,validateWritingDraft} from '../engines/contextualCopy.js';
import type {ProjectData} from './types';

export type WritingDraft={
 businessSummary:string;
 page:{headline:string;intro:string;sections:{heading:string;text:string}[];primaryAction:string;seo:{title:string;description:string;keywords:string[]}};
 followUp:string;
 evidence:{field:string;quote:string}[];
};
const fieldNames:Record<string,string>={description:'Business idea',name:'Name',offer:'Offer',audience:'Audience',location:'Location',goal:'Goal',tone:'Voice',approach:'Approach',proof:'Proof',access:'Process',pagePurpose:'Page purpose'};
const validProject=(value:unknown):value is string=>typeof value==='string'&&/^[a-zA-Z0-9-]{8,64}$/.test(value);
type Status='idle'|'checking'|'ready'|'not-configured'|'offline';

export default function ContextualWriting({data,page,onApply,onProjectId}:{data:ProjectData;page:string;onApply:(v:WritingDraft)=>void;onProjectId:(id:string)=>void}) {
 const [status,setStatus]=useState<Status>('idle'),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false);
 const [draft,setDraft]=useState<WritingDraft|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const request=useRef<AbortController|null>(null),localProject=useRef<string|null>(null);
 const consentHint=useId();
 const context=prepareWritingContext(data,page);
 const available=!!(context.fields.description||context.fields.offer);
 useEffect(()=>()=>request.current?.abort(),[]);
 async function checkCapability(){
  if(status==='checking')return;
  setStatus('checking');
  try{
   const response=await fetch('/api/providers',{signal:AbortSignal.timeout(3500)});
   if(!response.ok)throw Error();
   const entries=await response.json();
   if(!Array.isArray(entries))throw Error();
   setStatus(entries.some(x=>x?.id==='groq'&&x.kind==='text'&&x.enabled===true)?'ready':'not-configured');
  }catch{setStatus('offline');}
 }
 async function generate(){
  if(!consent||!available||status!=='ready'||request.current)return;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort('timeout'),50000);
  request.current=controller;
  setBusy(true);setDraft(null);setError('');setNotice('');
  try{
   if(!localProject.current){
    localProject.current=validProject(data.contextualProjectId)?data.contextualProjectId:crypto.randomUUID();
    if(!validProject(data.contextualProjectId))onProjectId(localProject.current);
   }
   const response=await fetch('/api/generate',{
    method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
    body:JSON.stringify({kind:'text',provider:'groq',task:'contextual',projectId:localProject.current,context})
   });
   const payload=await response.json().catch(()=>null);
   if(!response.ok){
    const message=response.status===429?'AI writing is at its request limit. Try your local draft or come back later.':typeof payload?.error==='string'&&/^AI writing (?:could not verify|did not return|returned an invalid)/.test(payload.error)?payload.error:'Groq could not return a draft. Your current copy was not changed.';
    throw Error(message);
   }
   const verified=validateWritingDraft(payload?.draft,context.fields) as WritingDraft|null;
   if(!verified)throw Error('Groq returned an incomplete draft. Your current copy was not changed.');
   setDraft(verified);
  }catch(e){
   if(controller.signal.aborted&&controller.signal.reason!=='timeout')return;
   setError(controller.signal.reason==='timeout'?'Groq took too long. Your local draft is still available.':e instanceof Error&&e.message!=='Failed to fetch'?e.message:'Groq could not be reached. Your local draft is still available.');
  }finally{
   clearTimeout(timeout);
   if(request.current===controller){request.current=null;setBusy(false);}
  }
 }
 return <details className="sheet ai-writing-panel" onToggle={e=>{if(e.currentTarget.open&&status==='idle')void checkCapability();}}>
  <summary><span className="ai-writing-title">AI writing <small>Generate and review a draft for {page}</small></span></summary>
  <div className="ai-task"><div><small>PAGE DRAFT</small><h3>{page}</h3><p>Ask Groq for a draft of <strong>{page}</strong>, including a headline, sections, an action and search metadata. You decide whether to apply it.</p></div><div className="ai-task-steps"><span>01 · Review context</span><span>02 · Generate draft</span><span>03 · Apply or keep</span></div></div>
  {status==='checking'&&<p role="status">Checking AI writing availability…</p>}
  {status==='offline'&&<p role="status">The local gateway isn’t running or can’t be reached. Your local copy and preview still work.</p>}
  {status==='not-configured'&&<p role="status">Groq is not configured or writing has been disabled by the gateway. Your local copy and preview still work.</p>}
  {status!=='ready'&&<button className="quiet" type="button" disabled={status==='checking'} onClick={()=>void checkCapability()}>Refresh provider status</button>}
  {status==='ready'&&<>
   <details><summary>See the project details sent to Groq</summary><dl>{Object.entries(context.fields).map(([key,value])=><div key={key}><dt>{fieldNames[key]}</dt><dd>{String(value)}</dd></div>)}</dl><p>Other page drafts, saved assets and the dedicated contact field aren’t sent. Any private details typed into the fields shown above are included.</p></details>
   {!available&&<p>Enter a business idea or offer to use this feature.</p>}
   <div className="ai-consent"><label className="check-line"><input type="checkbox" checked={consent} disabled={busy} aria-describedby={consentHint} onChange={e=>setConsent(e.target.checked)}/> Send the displayed project details to Groq for this page.</label>
   <p className="muted" id={consentHint}>Uses your configured Groq allowance. Nothing is sent until you generate a draft.</p></div>
   <button className="ai-generate" type="button" disabled={busy||!consent||!available} onClick={()=>void generate()}>{busy?'Generating draft…':'Generate with Groq'}</button>
  </>}
  {error&&<p role="alert" className="notice">{error}</p>}
  {notice&&<p role="status">{notice}</p>}
  {draft&&<section className="regeneration-preview" aria-label="Proposed AI draft">
   <h3>Proposed AI draft</h3>
   <p>{draft.businessSummary}</p>
   <pre>{contextualBody(draft)}</pre>
   <h4>Search preview</h4><p><strong>{draft.page.seo.title}</strong><br/>{draft.page.seo.description}</p>
   {draft.followUp&&<p><strong>Confirm before publishing:</strong> {draft.followUp}</p>}
   <details><summary>Facts cited by the draft</summary><ul>{draft.evidence.map((e,i)=><li key={i}>{fieldNames[e.field]}: “{e.quote}”</li>)}</ul><p>These quotes are not independent fact verification. Review the draft before publishing.</p></details>
   <p>Applying replaces only this page’s draft and its suggested search metadata.</p>
   <div className="actions"><button type="button" onClick={()=>{onApply(draft);setDraft(null);setNotice('Applied AI copy and metadata to '+page+'.');}}>Apply AI draft to this page</button>
   <button className="quiet" type="button" onClick={()=>{setDraft(null);setNotice('Kept your current copy.');}}>Keep current copy</button></div>
  </section>}
 </details>;
}
