import {useMemo} from 'react';
import {createBlueprint,blueprintMarkdown} from '../engines/blueprint.js';
import {download} from './engines';
import type {WorkspaceProps} from './workspace';
import type {View} from './types';
import './blueprint.css';

export default function BlueprintSummary({d,project,setView}:{d:WorkspaceProps['d'];project:WorkspaceProps['project'];setView:WorkspaceProps['setView']}){
 const b=useMemo(()=>createBlueprint(d,project.kit),[d,project.kit]);
 return <section className="sheet unified-blueprint" aria-labelledby="blueprint-title">
  <header className="blueprint-intro"><div><h1 id="blueprint-title">Your website blueprint</h1><p className="blueprint-name">{b.name}</p><p>{b.idea}</p></div><div className="blueprint-seal" aria-hidden="true"><svg viewBox="0 0 72 72" fill="none"><rect x="12" y="12" width="48" height="48" rx="12" stroke="currentColor" strokeWidth="2"/><path d="M12 27h48M36 27v33M20 35h9m-9 7h9m15-7h8m-8 7h8m-8 7h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><circle cx="20" cy="20" r="2" fill="currentColor"/></svg></div></header>
  <div className="blueprint-facts"><div><small>Purpose</small><strong>{b.goal}</strong></div><div><small>Pages planned</small><strong>{b.pages.length}</strong></div><div><small>Features in scope</small><strong>{b.features.feasibility.selected.length}</strong></div><div><small>Design direction</small><strong>{b.design.style}</strong><div className="blueprint-colours" aria-label="Current design palette">{b.design.palette.map((c:string,i:number)=><span key={i} style={{background:c}} title={c}/>)}</div></div></div>
  <div className="bp-main">
   <section aria-labelledby="bp-pages"><h3 id="bp-pages">Website structure</h3><ul>{b.pages.slice(0,5).map(p=><li key={p.name}><strong>{p.name}</strong><code>{p.path}</code></li>)}</ul>{b.pages.length>5&&<button className="quiet" onClick={()=>setView('Structure')}>View all {b.pages.length} pages</button>}</section>
   <section aria-labelledby="bp-route"><h3 id="bp-route">{b.route.label}</h3><p>Review the proposed design and prepare the handover when you’re ready.</p><button className="quiet" onClick={()=>setView('Content')}>Edit content and project details</button><ol>{b.route.steps.map(([view,label])=><li key={view}>{view==='Design'?<a className="bp-preview-link" href="#/design/preview">{label}</a>:<button className="quiet" onClick={()=>setView(view as View)}>{label}</button>}</li>)}</ol></section>
  </div>
  <section className="bp-actions" aria-labelledby="bp-build"><h3 id="bp-build">Take your blueprint further</h3><div className="actions"><button onClick={()=>download('sitekind-blueprint.md',blueprintMarkdown(b))}>Download planning brief</button><button className="quiet" onClick={()=>setView('Handover')}>Prepare AI handover</button></div></section>
 </section>;
}
