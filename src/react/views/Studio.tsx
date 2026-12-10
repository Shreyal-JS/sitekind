import {useEffect,useRef,useState} from 'react';
import {engine,download} from '../engines';
import {Field,Heading,Select} from '../components';
import type {WorkspaceProps} from '../workspace';
import {studioRequest} from '../studio-api';
const scopes=['Full website','Selected features only'];

export default function Studio({project,d,update,edit}:WorkspaceProps) {
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[budget,setBudget]=useState(''),[timeline,setTimeline]=useState('');
 const [consent,setConsent]=useState(false),[include,setInclude]=useState(false),[capability,setCapability]=useState<'loading'|'online'|'offline'>('loading');
 const [sending,setSending]=useState(false),[notice,setNotice]=useState(''),[receipt,setReceipt]=useState('');
 const submission=useRef<{serialized:string;id:string}|null>(null);
 const scope=scopes.includes(String(d.hireMode))?String(d.hireMode):scopes[0];
 const features=d.selectedFeatures||[];
 const valid=consent&&!!name.trim()&&/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email.trim())&&(scope!==scopes[1]||features.length>0||!!edit('customNeed').trim());
 useEffect(()=>{
  const controller=new AbortController();
  studioRequest<{enabled:boolean}>('/capabilities',{signal:controller.signal}).then(c=>setCapability(c.enabled?'online':'offline')).catch(()=>{if(!controller.signal.aborted)setCapability('offline')});
  return ()=>controller.abort();
 },[]);
 const payload=()=>({
   name:name.trim(),email:email.trim(),budget:budget.trim(),timeline:timeline.trim(),scope,features,
   requirements:edit('customNeed').trim(),consent,includeBrief:include,
   ...(include?{brief:{project:edit('name'),description:edit('description'),drafts:project.kit}}:{})
 });
 const send=async()=>{
  if(!valid||sending||receipt)return;
  const body=payload(),serialized=JSON.stringify(body);
  try {
   if(!submission.current||submission.current.serialized!==serialized) submission.current={serialized,id:crypto.randomUUID()};
   setNotice('');setSending(true);
   const data=await studioRequest<{saved:boolean;id:string}>('/enquiries',{method:'POST',body:JSON.stringify({...body,requestId:submission.current.id})});
   if(data.saved!==true||typeof data.id!=='string')throw Error('Could not confirm that your enquiry was saved.');
   setReceipt(data.id);
  } catch(error) {
   setNotice(error instanceof Error?error.message:'Could not save the enquiry.');
  } finally {setSending(false);}
 };
 return <><Heading eyebrow="08 / PROFESSIONAL SERVICES" title="Build with a developer.">Prepare an optional enquiry for a complete website or specific features.</Heading>
  <div className="sheet">
   <Select label="Hiring scope" value={scope} options={scopes} onChange={v=>update('hireMode',v)}/>
   <Field label="Your name" value={name} onChange={setName}/>
   <Field label="Contact email" value={email} onChange={setEmail}/>
   <Field label="Additional requirements" multiline value={edit('customNeed')} onChange={v=>update('customNeed',v)}/>
   <Field label="Estimated budget" value={budget} onChange={setBudget}/>
   <Field label="Target timeline" value={timeline} onChange={setTimeline}/>
   {scope===scopes[1]&&<p>{features.length?features.join(', '):'Select features in Scope or describe what you need above.'}</p>}
   <label className="check-line"><input type="checkbox" checked={include} onChange={e=>setInclude(e.target.checked)}/> Include project context and drafts</label>
   <p><a href="#/privacy">Review how enquiries are stored and shared.</a></p><label className="check-line"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I agree to prepare this request for sharing with the developer</label>
   <p className="notice">{capability==='online'?'Sending saves the enquiry to the private developer inbox. The optional brief contains your project name, description and page drafts.':capability==='loading'?'Checking online submission availability…':'Online lead delivery is not configured. The request downloads locally; nothing is sent.'}</p>
   {notice&&<p role="alert">{notice} Your form is still here. Retry when ready, or download a copy.</p>}
   {receipt&&<p role="status">Enquiry saved. Your reference is <strong>{receipt}</strong>.</p>}
   <div className="actions">
    {capability==='online'&&<button disabled={!valid||sending||!!receipt} onClick={send}>{sending?'Saving…':'Send enquiry'}</button>}
    <button className={capability==='online'?'quiet':undefined} disabled={!valid||sending} onClick={()=>download('sitekind-enquiry.json',JSON.stringify({...payload(),estimate:engine.estimate(d)},null,2))}>Download enquiry</button>
    {receipt&&<button className="quiet" onClick={()=>{submission.current=null;setReceipt('');setConsent(false);setNotice('')}}>Prepare another request</button>}
   </div>
  </div>{capability==='online'&&<p className="studio-owner-entry"><a href="#/admin">Owner sign-in ↗</a> · Private dashboard</p>}</>;
}
