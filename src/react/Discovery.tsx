import {useState} from 'react';
import {suggestions,nextQuestion} from '../engines/discovery.js';
import type {ProjectData} from './types';
type Suggestion={key:string;value:string;evidence:string};
type Question={key:string;title:string;options:string[];help:string};
export default function Discovery({data,update}:{data:ProjectData;update:(k:string,v:unknown)=>void}){
 const proposed=suggestions(data) as Suggestion[],question=nextQuestion(data) as Question|null;
 const [answer,setAnswer]=useState(''),[previous,setPrevious]=useState('');
 const key=question?.key||'',value=previous===key?answer:'';
 const put=(v:string)=>{setPrevious(key);setAnswer(v)};
 const clear=()=>{setAnswer('');setPrevious('')};
 return <section className="discovery-panel" aria-label="Context discovery"><div className="eyebrow">CONTEXT DISCOVERY / OPTIONAL</div>{proposed.length?<><h2>Here is what your idea suggests.</h2><p>Confirm or dismiss these local matches. They are not verified facts.</p>{proposed.map(s=><div className="context-row" key={s.key}><div><small>{s.key}</small><strong>{s.value}</strong><span>Matched: “{s.evidence}”</span></div><div className="actions"><button onClick={()=>{update(s.key,s.value);update('confirmed_'+s.key,true)}}>Confirm {s.key}</button><button className="quiet" onClick={()=>update('dismiss_'+s.key,s.value)}>Dismiss {s.key}</button></div></div>)}</>:question?<><h2>{question.title}</h2><p>{question.help}</p><div className="quick-answers">{question.options.map(o=><button key={o} className={value===o?'':'quiet'} onClick={()=>put(o)}>{o}</button>)}</div><label className="field"><span>Your answer (optional)</span><input value={value} onChange={e=>put(e.target.value)} placeholder="Use your own words"/></label><div className="actions"><button disabled={!value.trim()} onClick={()=>{update(question.key,value.trim());update('confirmed_'+question.key,true);clear()}}>Save answer</button><button className="quiet" onClick={()=>{update('skip_'+question.key,true);clear()}}>Skip for now</button></div></>:<><h2>Your initial discovery is ready.</h2><p>Continue to any workspace tool or edit your facts below.</p><button className="quiet" onClick={()=>{for(const k of ['offer','audience','access','location','name'])update('skip_'+k,false)}}>Review skipped questions</button></>}</section>
}
