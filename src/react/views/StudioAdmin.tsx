import UsageSummary from '../UsageSummary';
import FeedbackInbox from '../FeedbackInbox';
import {useEffect,useRef,useState} from 'react';
import {Heading} from '../components';
import {studioRequest} from '../studio-api';
import './studio-admin.css';

const statuses=['new','in_review','closed'] as const;
type Status=typeof statuses[number];
type Lead={
 id:string; created:number; status:Status; notification:string; name:string; email:string;
 scope:string; budget:string; timeline:string; requirements:string; features:string[];
 brief:null|{project:string; description:string; drafts:Record<string,string>};
};
const names={new:'New',in_review:'In review',closed:'Closed'};
const notification=(s:string)=>({sent:'Accepted by email provider',pending:'Queued',sending:'Processing',failed:'Failed',disabled:'Disabled'}[s]||'Unavailable');

export default function StudioAdmin(){
 const view=useRef<HTMLElement>(null);
 useEffect(()=>{view.current?.focus({preventScroll:true});window.scrollTo(0,0)},[]);
 const [auth,setAuth]=useState<'checking'|'signed-in'|'signed-out'|'disabled'>('checking');
 const [password,setPassword]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const [status,setStatus]=useState<'all'|Status>('all'),[offset,setOffset]=useState(0),[next,setNext]=useState<number|null>(null);
 const [leads,setLeads]=useState<Lead[]>([]),[refresh,setRefresh]=useState(0);
 const [loading,setLoading]=useState(false);
 const sessionError=(error:unknown)=>{
   const err=error as Error & {status?:number};
   if(err.status===401)setAuth('signed-out');
   setNotice(err instanceof Error?err.message:'Could not complete the request.');
 };
 useEffect(()=>{
  const c=new AbortController();
  studioRequest<{enabled:boolean}>('/capabilities',{signal:c.signal}).then(async config=>{
   if(!config.enabled){setAuth('disabled');return;}
   try {
    await studioRequest('/session',{signal:c.signal});
    if(!c.signal.aborted)setAuth('signed-in');
   } catch(err) {
    if(c.signal.aborted)return;
    if((err as {status?:number}).status!==401)setNotice('Could not check your session.');
    setAuth('signed-out');
   }
  }).catch(()=>{if(!c.signal.aborted){setNotice('Private Studio is unavailable.');setAuth('disabled')}});
  return ()=>c.abort();
 },[]);
 useEffect(()=>{
  if(auth!=='signed-in')return;
  const c=new AbortController();
  setLoading(true);setLeads([]);setNext(null);
  studioRequest<{leads:Lead[];next:number|null}>('/leads?status='+status+'&offset='+offset,{signal:c.signal})
    .then(data=>{if(!c.signal.aborted){setLeads(data.leads);setNext(data.next)}})
    .catch(err=>{if(!c.signal.aborted)sessionError(err)})
    .finally(()=>{if(!c.signal.aborted)setLoading(false)});
  return ()=>c.abort();
 },[auth,status,offset,refresh]);
 const login=async ()=>{
  if(!password||busy)return;
  setBusy(true);setNotice('');
  try{await studioRequest('/login',{method:'POST',body:JSON.stringify({password})});setPassword('');setRefresh(n=>n+1);setAuth('signed-in')}
  catch(err){sessionError(err)}finally{setBusy(false)}
 };
 const logout=async ()=>{
  if(busy)return;
  setBusy(true);setNotice('');
  try{await studioRequest('/logout',{method:'POST'});setLeads([]);setAuth('signed-out')}
  catch(err){sessionError(err)}finally{setBusy(false)}
 };
 const update=async (id:string,nextStatus:Status)=>{
  if(busy)return;
  setBusy(true);setNotice('');
  try{await studioRequest('/leads/'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify({status:nextStatus})});setRefresh(n=>n+1)}
  catch(err){sessionError(err)}finally{setBusy(false)}
 };
 return <main className="studio-admin" ref={view} tabIndex={-1}>
  <a href="#/overview">← Back to Sitekind</a>
  <Heading eyebrow="PRIVATE / SITEKIND STUDIO" title="Enquiry inbox.">Owner access only. Treat enquiries and briefs as private.</Heading>
  {notice&&<p className="notice" role="alert">{notice}</p>}
  {auth==='checking'&&<p role="status">Checking access…</p>}
  {auth==='disabled'&&<p>Online enquiries and private Studio are not configured.</p>}
  {auth==='signed-out'&&<form className="sheet" onSubmit={e=>{e.preventDefault();void login()}}>
   <label className="field"><span>Admin password</span><input autoComplete="current-password" type="password" value={password} onChange={e=>setPassword(e.target.value)} maxLength={200} required/></label>
   <button disabled={busy||!password}>Sign in</button>
  </form>}
  {auth==='signed-in'&&<>
   <FeedbackInbox/><UsageSummary/>
   <section className="sheet">
    <div className="actions">
     <label className="field"><span>Filter by status</span><select aria-label="Filter by status" value={status} onChange={e=>{setOffset(0);setStatus(e.target.value as 'all'|Status)}}>
      <option value="all">All</option>{statuses.map(s=><option key={s} value={s}>{names[s]}</option>)}
     </select></label>
     <button className="quiet" disabled={loading||busy} onClick={()=>{setNotice('');setRefresh(n=>n+1)}}>Refresh</button>
     <button className="quiet" disabled={busy} onClick={logout}>Sign out</button>
    </div>
   </section>
   {loading?<p role="status">Loading enquiries…</p>:!leads.length?<p>No enquiries match this filter.</p>:leads.map(lead=><article className="sheet studio-lead" key={lead.id}>
    <h2>{lead.scope}</h2><p>{lead.name} · {lead.email}</p>
    <small>{new Date(lead.created).toLocaleString()} · {lead.id}</small>
    {lead.requirements&&<p className="studio-lines">{lead.requirements}</p>}
    {!!lead.features.length&&<p>Features: {lead.features.join(', ')}</p>}
    {lead.budget&&<p>Budget: {lead.budget}</p>}
    {lead.timeline&&<p>Timeline: {lead.timeline}</p>}
    {lead.brief&&<details><summary>Optional project brief</summary><p>{lead.brief.project}</p><p className="studio-lines">{lead.brief.description}</p>
     {Object.entries(lead.brief.drafts).map(([page,copy])=><div key={page}><h3>{page}</h3><p className="studio-lines">{copy}</p></div>)}
    </details>}
    <p>Notification: {notification(lead.notification)}</p>
    <label className="field"><span>Enquiry status</span><select aria-label={'Status for '+lead.name} value={lead.status} disabled={busy} onChange={e=>void update(lead.id,e.target.value as Status)}>
     {statuses.map(s=><option key={s} value={s}>{names[s]}</option>)}
    </select></label>
    <button className="quiet" disabled={busy} onClick={async()=>{if(!confirm('Permanently delete this enquiry and its stored brief?'))return;setBusy(true);try{await studioRequest('/leads/'+encodeURIComponent(lead.id),{method:'DELETE'});setRefresh(n=>n+1)}catch(err){sessionError(err)}finally{setBusy(false)}}}>Delete enquiry</button>
   </article>)}
   {(offset>0||next!==null)&&<div className="actions">
    <button className="quiet" disabled={offset===0||loading} onClick={()=>setOffset(o=>Math.max(0,o-25))}>Previous</button>
    <button className="quiet" disabled={next===null||loading} onClick={()=>next!==null&&setOffset(next)}>Next</button>
   </div>}
  </>}
 </main>;
}
