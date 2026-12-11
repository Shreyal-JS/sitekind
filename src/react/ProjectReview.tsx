import {useMemo,useState} from 'react';
import type {ProjectData,View} from './types';
import {reviewBrief} from '../engines/briefReview.js';
import {download} from './engines';

export default function ProjectReview({data,drafts,open}:{data:ProjectData;drafts:Record<string,string>;open:(view:View,page?:string)=>void}){
 const report=useMemo(()=>reviewBrief(data,drafts),[data,drafts]);
 const [area,setArea]=useState('All');
 const areas=['All','Overview','Content','Design','Structure','Scope','Media'];
 const visible=report.issues.filter(i=>area==='All'||i.area===area);
 return <details className="sheet">
   <summary>Check brand, content and readiness ({report.issues.length} to review)</summary>
   <p>{report.scope}</p><p>{report.architecture}</p>
   <label className="field"><span>Check category</span><select aria-label="Check category" value={area} onChange={e=>setArea(e.target.value)}>{areas.map(a=><option key={a}>{a}</option>)}</select></label>
   {!!visible.length?<ul>{visible.map((i,n)=><li key={n}><p><strong>{i.severity} · {i.area}{i.page?' / '+i.page:''}</strong> {i.text}</p><button className="quiet" onClick={()=>open(i.area as View,i.page)}>Review in {i.area==='Overview'?'Content':i.area}</button></li>)}</ul>:<p>No findings in this category.</p>}
   <details><summary>Color contrast measurements</summary><ul>{report.pairs.map(r=><li key={r.label}>{r.label}: {r.ratio.toFixed(2)}:1 {r.meetsTarget?'meets target':'below target'}</li>)}</ul></details>
   <button className="quiet" onClick={()=>download('sitekind-brief-review.json',JSON.stringify(report,null,2))}>Download brief review</button>
 </details>;
}
