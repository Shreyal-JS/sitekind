import {useState} from 'react';
import {auditProject} from '../engines/quality.js';
import type {WorkspaceProps} from './workspace';
import type {View} from './types';
import {download} from './engines';

export default function PlanAudit({d,project,setView,setPage}:Pick<WorkspaceProps,'d'|'project'|'setView'|'setPage'>){
 const [filter,setFilter]=useState('All');
 const report=auditProject(d,project.kit);
 const options=['All','Content','Structure','Design','Media'];
 const issues=report.issues.filter(i=>filter==='All'||filter===i.view);
 return <details className="sheet plan-audit">
  <summary>Review your plan <span>{report.issues.length} checks to review</span></summary>
  <p>{report.scope}</p>
  <label>Filter checks <select value={filter} onChange={e=>setFilter(e.target.value)}>{options.map(o=><option key={o}>{o}</option>)}</select></label>
  {issues.length?<ul>{issues.map((i,n)=><li key={n}><span>{i.page?i.page+': ':''}{i.message}</span> <button className="quiet" onClick={()=>{if(i.page&&d.pages.includes(i.page))setPage(i.page);setView(i.view as View)}}>Review in {i.view}</button></li>)}</ul>:<p>No issues matched these local checks.</p>}
  <button className="quiet" onClick={()=>download('sitekind-plan-audit.json',JSON.stringify(report,null,2))}>Download plan audit</button>
 </details>
}
