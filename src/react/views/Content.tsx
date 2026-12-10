import ProviderLab from '../ProviderLab';
import ContextualWriting from '../ContextualWriting';
import {contextualBody,contextualMetadata,storeContextualMetadata,removeContextualMetadata} from '../../engines/contextualCopy.js';
import {useState} from 'react';
import {planPage,auditCopy,contentReport,replaceDraft} from '../../engines/content.js';
import {download} from '../engines';
import {Heading} from '../components';
import type {ContentPlan} from '../types';
import type {WorkspaceProps} from '../workspace';
export default function Content({project,d,selectedPage,changePage,setProject,copy,setView}:WorkspaceProps){
 const [preview,setPreview]=useState<string|null>(null),[previewPage,setPreviewPage]=useState('');
 const plan:ContentPlan=planPage(d,selectedPage),draft=project.kit[selectedPage]||'',flags=auditCopy(draft,d);
 const candidate=previewPage===selectedPage?preview:null,aiMetadata=!!contextualMetadata(d,selectedPage);
 const report=()=>contentReport(d,project.kit);
 return <><Heading eyebrow="02 / COPY" title="Words with a purpose.">Editable local copy drafts, with research needs and SEO metadata kept separate. Review every statement before publishing.</Heading>
 <div className="page-tabs">{d.pages.map(p=><button key={p} className={p===selectedPage?'selected':''} onClick={()=>{setPreview(null);changePage(p)}}>{p}</button>)}</div>
 <ContextualWriting key={'groq:'+selectedPage} data={d} page={selectedPage}
 onProjectId={id=>setProject(p=>({...p,data:{...p.data,contextualProjectId:id}}))}
 onApply={v=>setProject(p=>({...p,data:{...p.data,contextualCopy:storeContextualMetadata(p.data,selectedPage,v)},kit:replaceDraft(p.kit,selectedPage,contextualBody(v))}))}/>
 <ProviderLab key={selectedPage} excludeGroq kind="text" initial={JSON.stringify({page:selectedPage,business:d.name,offer:d.offer,audience:d.audience,goal:d.goal,tone:d.tone,location:d.location,proof:d.proof,approach:d.approach,access:d.access})} onApply={v=>setProject(p=>({...p,kit:replaceDraft(p.kit,selectedPage,v)}))}/><div className="content-workbench"><div className="sheet"><div className="editor-heading"><h2>{selectedPage} / Website copy</h2><span className="muted">{draft.trim()?draft.trim().split(/\s+/).length:0} words</span></div><textarea className="draft" aria-label="Page draft" value={draft} onChange={e=>setProject(p=>({...p,kit:replaceDraft(p.kit,selectedPage,e.target.value)}))}/><div className="actions"><button className="quiet" onClick={()=>copy(draft)}>Copy page</button><button onClick={()=>{setPreview(plan.body);setPreviewPage(selectedPage)}}>Preview fresh draft</button></div>
 {candidate!==null&&<section className="regeneration-preview"><h3>Proposed replacement</h3><p>Current copy is unchanged until you apply this draft.</p><pre>{candidate}</pre><div className="actions"><button onClick={()=>{setProject(p=>({...p,data:{...p.data,contextualCopy:removeContextualMetadata(p.data,selectedPage)},kit:replaceDraft(p.kit,selectedPage,candidate)}));setPreview(null)}}>Apply to this page</button><button className="quiet" onClick={()=>setPreview(null)}>Keep current copy</button></div></section>}</div>
 <aside className="content-inspector"><section className="sheet"><h2>SEO metadata</h2>{aiMetadata&&<p className="muted">AI suggestions for this page. <button className="quiet" onClick={()=>setProject(p=>({...p,data:{...p.data,contextualCopy:removeContextualMetadata(p.data,selectedPage)}}))}>Restore local metadata</button></p>}<small>Suggested page title</small><p>{plan.seo.title}</p><small>Suggested description</small><p>{plan.seo.description}</p><small>Keywords / topics</small><p>{plan.seo.keywords||'Add more business context'}</p><button className="quiet" onClick={()=>copy(JSON.stringify(plan.seo,null,2))}>Copy metadata</button></section>
 <section className="sheet"><h2>Content gaps</h2>{plan.missing.length?plan.missing.map(m=><p key={m.key}>○ {m.label}</p>):<p>No gaps detected by the local checklist.</p>}<button className="quiet" onClick={()=>setView('Overview')}>Refine business facts</button></section>
 <section className="sheet"><h2>Claim review</h2>{flags.length?flags.map(f=><p key={f}>{f}</p>):<p>No supported-pattern warnings detected. This is not fact verification.</p>}</section>
 <section className="sheet"><h2>Media direction</h2><p>{plan.media}</p>{plan.topics.length>0&&<><h3>Topics to develop</h3>{plan.topics.map(t=><p key={t}>{t}</p>)}</>}</section></aside></div>
 <div className="actions"><button onClick={()=>download('sitekind-content.md',Object.entries(project.kit).map(([k,v])=>'# '+k+'\n\n'+v).join('\n\n'))}>Export website copy</button><button className="quiet" onClick={()=>download('sitekind-content-plan.json',JSON.stringify(report(),null,2))}>Export content plan + metadata</button></div></>
}
