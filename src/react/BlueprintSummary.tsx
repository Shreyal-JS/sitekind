import {useMemo} from 'react';
import {createBlueprint,blueprintMarkdown} from '../engines/blueprint.js';
import {download} from './engines';
import type {WorkspaceProps} from './workspace';
import type {View} from './types';
import './blueprint.css';

export default function BlueprintSummary({d,project,setView,update}:{d:WorkspaceProps['d'];project:WorkspaceProps['project'];setView:WorkspaceProps['setView'];update:WorkspaceProps['update']}){
 const b=useMemo(()=>createBlueprint(d,project.kit),[d,project.kit]);
 const hire=(scope:string)=>{update('hireMode',scope);setView('Studio')};
 return <section className="sheet unified-blueprint" aria-labelledby="blueprint-title">
  <header><span className="eyebrow">ONE PLAN · EDITABLE AT ANY TIME</span><h2 id="blueprint-title">Your website blueprint</h2><p>{b.goal} · {b.pages.length} planned {b.pages.length===1?'page':'pages'} · {b.design.style}</p></header>
  <div className="bp-main">
   <section aria-labelledby="bp-pages"><h3 id="bp-pages">What you’re building</h3><ul>{b.pages.slice(0,5).map(p=><li key={p.name}><strong>{p.name}</strong><code>{p.path}</code></li>)}</ul>{b.pages.length>5&&<button className="quiet" onClick={()=>setView('Structure')}>View all {b.pages.length} pages</button>}</section>
   <section aria-labelledby="bp-route"><h3 id="bp-route">{b.route.label}</h3><p>You can use this plan without opening every tool.</p><ol>{b.route.steps.map(([view,label])=><li key={view}>{view==='Design'?<a className="bp-preview-link" href="#/design/preview">{label}</a>:<button className="quiet" onClick={()=>setView(view as View)}>{label}</button>}</li>)}</ol></section>
  </div>
  <details><summary>Decisions to confirm ({b.decisions.length})</summary><ul>{b.decisions.length?b.decisions.map(({label,view})=><li key={label}>{label}{view!=='Overview'&&<> <button className="quiet" onClick={()=>setView(view as View)}>Open {view}</button></>}</li>):<li>No missing items detected by the checklist. Review the actual brief before building.</li>}</ul><p>Project facts can be edited in <strong>All project details</strong> below. Unconfirmed choices stay open.</p></details>
  <section className="bp-actions" aria-labelledby="bp-build"><h3 id="bp-build">How do you want to build it?</h3><div className="actions"><button onClick={()=>download('sitekind-blueprint.md',blueprintMarkdown(b))}>Download planning brief</button><button className="quiet" onClick={()=>setView('Handover')}>Prepare AI handover</button></div><details><summary>Ask a developer for help (optional)</summary><p>Review the scope before sharing anything.</p><div className="actions"><button className="quiet" onClick={()=>hire('Full website')}>Discuss a full website</button><button className="quiet" onClick={()=>hire('Selected features only')}>Discuss selected features</button></div></details></section>
 </section>;
}
