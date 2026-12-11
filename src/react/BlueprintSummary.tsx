import {useMemo} from 'react';
import {createBlueprint,blueprintMarkdown} from '../engines/blueprint.js';
import {download} from './engines';
import type {WorkspaceProps} from './workspace';
import type {View} from './types';
import './blueprint.css';

export default function BlueprintSummary({d,project,setView}:{d:WorkspaceProps['d'];project:WorkspaceProps['project'];setView:WorkspaceProps['setView']}){
 const b=useMemo(()=>createBlueprint(d,project.kit),[d,project.kit]);
 return <section className="sheet unified-blueprint" aria-labelledby="blueprint-title">
  <header><h1 id="blueprint-title">Your website blueprint</h1><p>{b.goal} · {b.pages.length} planned {b.pages.length===1?'page':'pages'} · {b.design.style}</p></header>
  <div className="bp-main">
   <section aria-labelledby="bp-pages"><h3 id="bp-pages">What you’re building</h3><ul>{b.pages.slice(0,5).map(p=><li key={p.name}><strong>{p.name}</strong><code>{p.path}</code></li>)}</ul>{b.pages.length>5&&<button className="quiet" onClick={()=>setView('Structure')}>View all {b.pages.length} pages</button>}</section>
   <section aria-labelledby="bp-route"><h3 id="bp-route">{b.route.label}</h3><p>You can use this plan without opening every tool.</p><button className="quiet" onClick={()=>setView('Content')}>Edit content and project details</button><ol>{b.route.steps.map(([view,label])=><li key={view}>{view==='Design'?<a className="bp-preview-link" href="#/design/preview">{label}</a>:<button className="quiet" onClick={()=>setView(view as View)}>{label}</button>}</li>)}</ol></section>
  </div>
  <section className="bp-actions" aria-labelledby="bp-build"><h3 id="bp-build">How do you want to build it?</h3><div className="actions"><button onClick={()=>download('sitekind-blueprint.md',blueprintMarkdown(b))}>Download planning brief</button><button className="quiet" onClick={()=>setView('Handover')}>Prepare AI handover</button></div></section>
 </section>;
}
