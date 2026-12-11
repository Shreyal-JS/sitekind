import LiveBlueprint from './LiveBlueprint';
import './flat.css';
import {createBlueprint,entryExamples} from '../engines/blueprint.js';
import ReviewPages,{ReviewLinks,reviewRoutes} from './ReviewPages';
import {recordUsage} from '../core/feedback.js';
import {normalizeStructure,pageNames,structureReport} from '../engines/structure.js';
import {lazy,Suspense,useEffect,useState,useRef} from 'react';
import {initialContext} from '../engines/discovery.js';
import {pages,niches,roles} from '../core/catalog.js';
import {engine,persistence,download} from './engines';
import {Brand,Field,Choice,Heading,Select} from './components';
import type {Project,ProjectData,Page,View,Block} from './types';
import {views as routeViews} from './navigation.js';
import {useNavigation} from './useNavigation';
import type {WorkspaceProps} from './workspace';
import ProjectLibrary from './ProjectLibrary';
import Overview from './views/Overview';
const Content=lazy(()=>import('./views/Content'));
const Design=lazy(()=>import('./views/Design'));
const Structure=lazy(()=>import('./views/Structure'));
const Media=lazy(()=>import('./views/Media'));
const Scope=lazy(()=>import('./views/Scope'));
const Handover=lazy(()=>import('./views/Handover'));
const Studio=lazy(()=>import('./views/Studio'));
const Research=lazy(()=>import('./views/Research'));
const Showcase=lazy(()=>import('./showcase/Showcase'));
const showcaseHref='#/showcase';
const isShowcase=(hash:string)=>hash===showcaseHref||hash.startsWith(showcaseHref+'/');
const views=routeViews as View[];
const goalOptions=['Generate enquiries','Sell products','Build credibility','Educate visitors','Get bookings'];
const money=(n:number)=>'₹'+n.toLocaleString('en-IN');
export default function App(){
 const [project,setProject]=useState<Project>(()=>persistence.load()),[page,setPage]=useState<Page>('Home'),[saved,setSaved]=useState(true),[mobile,setMobile]=useState(false),[notice,setNotice]=useState('');
 const [view,setView]=useNavigation();
 const [motion,setMotion]=useState(true);const shell=useRef<HTMLDivElement>(null);
 const [hash,setHash]=useState(()=>window.location.hash);
 useEffect(()=>{const sync=()=>setHash(window.location.hash);addEventListener('hashchange',sync);return()=>removeEventListener('hashchange',sync)},[]);
 const [showcaseStyle,setShowcaseStyle]=useState('');
 const metricRoute=useRef('');useEffect(()=>{const next=isShowcase(hash)?'showcase_opened':reviewRoutes.includes(hash)?'':'workspace_opened';if(next&&next!==metricRoute.current)void recordUsage(localStorage,next);metricRoute.current=next},[hash]);
 const openProject=(next:Project)=>{setProject(next);setPage(next.data.pages[0]||'Home');setView('Overview');};
 const d=project.data,ready=project.stage===3;const mainRef=useRef<HTMLElement>(null);const previousView=useRef(view);useEffect(()=>{if(previousView.current!==view){previousView.current=view;setNotice('');mainRef.current?.focus({preventScroll:true});window.scrollTo(0,0)}},[view]);
 useEffect(()=>{setSaved(persistence.save(project))},[project]);
 const update=(k:string,v:unknown)=>setProject(p=>{const data={...p.data,[k]:v,...(['industry','goal','audience'].includes(k)?{['confirmed_'+k]:true}:{})};if(k==='pages'){data.pages=pageNames(data.pages);if(!data.pages.length)return p;data.pageStructure=normalizeStructure(data);data.wireEdits=Object.fromEntries(Object.entries(data.wireEdits||{}).filter(([pg])=>data.pages.includes(pg)));const next=engine.drafts(data);return {...p,data,kit:Object.fromEntries(data.pages.map(pg=>[pg,p.kit[pg]??next[pg]??'']))}}if(p.stage===3&&['description','name','offer','industry','tone','audience','location','goal','approach','proof','contact','access','keywords'].includes(k)){
 const old=engine.drafts(p.data),next=engine.drafts(data);
 return {...p,data,kit:Object.fromEntries(data.pages.map(pg=>[pg,typeof p.kit[pg]!=='string'||p.kit[pg]===old[pg]?next[pg]:p.kit[pg]]))};
 }return {...p,data}});
 const edit=(k:string)=>String(d[k]??'');
 const changePage=(p:Page)=>setPage(p);
 const start=()=>{if(!d.description?.trim())return;void recordUsage(localStorage,'project_started');setProject(p=>{const data={...initialContext(p.data),pages:p.data.pages.length?p.data.pages:['Home' as Page]} as ProjectData;return {...p,data,kit:engine.drafts(data),stage:3}});setView('Overview');setPage(d.pages[0]||'Home');window.scrollTo(0,0)};
 const reset=()=>{if(confirm('Clear the current project in this browser?')){setProject(persistence.empty());setView('Overview');setPage('Home')}};
 const regenerate=()=>{if(confirm('Replace all current content drafts?')){setProject(p=>({...p,kit:engine.drafts(p.data)}));setNotice('Drafts refreshed. Review before publishing.')}};
 const exportProject=()=>{void recordUsage(localStorage,'project_exported');return download('sitekind-project.json',JSON.stringify({...project,design:engine.design(d),scope:engine.estimate(d),sitemap:structureReport(d),blueprint:createBlueprint(d,project.kit)},null,2));};
 const selectedPage=d.pages.includes(page)?page:d.pages[0]||'Home';
 const setBlocks=(blocks:Block[])=>update('wireEdits',{...d.wireEdits,[selectedPage]:blocks});
 const copy=async(s:string)=>{try{await navigator.clipboard.writeText(s);setNotice('Copied to clipboard.')}catch{setNotice('Clipboard unavailable. Use a file export.')}};
 const workspaceProps:WorkspaceProps={project,d,update,edit,setView,selectedPage,setPage,changePage,setProject,setBlocks,copy,regenerate,mobile,setMobile};
 if(reviewRoutes.includes(hash))return <ReviewPages key={hash} route={hash}/>;
 if(isShowcase(hash))return <Suspense fallback={<main><p role="status">Loading design showcase…</p></main>}><Showcase route={hash} onApply={style=>{update('style',style);setShowcaseStyle(style);setView(ready?'Design':'Overview')}}/></Suspense>;
 return <div className="sitekind-shell" data-design="flat" ref={shell} data-motion={motion?'on':'off'} onPointerMove={e=>{if(!motion||e.pointerType!=='mouse'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const el=shell.current;if(el){el.style.setProperty('--pointer-x',(e.clientX/Math.max(1,window.innerWidth)*100)+'%');el.style.setProperty('--pointer-y',(e.clientY/Math.max(1,window.innerHeight)*100)+'%')}}}><div className="ambient-field" aria-hidden="true"><i/><i/><i/></div><a className="skip-link" href="#workspace-main" onClick={e=>{e.preventDefault();mainRef.current?.focus()}}>Skip to content</a><header className="topbar"><a href="#/overview" className="brand-link" aria-label="Sitekind home"><Brand/></a><a className="header-showcase" href={showcaseHref}>Explore design showcase <span aria-hidden="true">↗</span></a><div className="top-actions"><ProjectLibrary project={project} onOpen={openProject} header/><button className="quiet motion-toggle" aria-pressed={!motion} onClick={()=>setMotion(v=>!v)}>{motion?'Pause motion':'Resume motion'}</button><span className="save-state">{saved?'Saved locally':'Not saved'}</span><button className="quiet" onClick={reset}>New project</button>{ready&&<button onClick={exportProject}>Export <span aria-hidden="true">↗</span></button>}</div></header>
 <main id="workspace-main" ref={mainRef} tabIndex={-1}><div className="journey-progress" aria-label="Planning progress">{['Discover','Plan','Build your way'].map((label,i)=>{const step=!ready?0:view==='Handover'||view==='Studio'?2:1;return <span key={label} aria-current={i===step?'step':undefined} className={i===step?'current':i<step?'complete':''}><b>{String(i+1).padStart(2,'0')}</b>{label}</span>})}</div>{!ready?<div className="entry"><section className="entry-copy"><h1>Make the idea<br/> <em>work.</em></h1><p className="lead">Describe your idea and get an editable website plan: page drafts, design direction and a build brief. Sitekind doesn’t publish a finished site.</p><div className="idea-form"><Field label="What are you building?" value={edit('description')} onChange={v=>update('description',v)} placeholder="A rice farm selling to wholesalers, a portfolio for my design work…" multiline/><div className="form-bottom"><span>Start with an idea. Refine it as you go.</span><button disabled={!d.description?.trim()} onClick={start}>Start planning <span aria-hidden="true">→</span></button></div></div><details className="bp-examples"><summary>Try an example idea</summary><p>This fills the idea field. It won’t create a project until you choose Start planning.</p><div className="actions example-ideas">{entryExamples.map(example=><button className="quiet" key={example.label} onClick={()=>{if(!d.description?.trim()||confirm('Replace the text in the idea field with this example?'))update('description',example.description)}}>Use {example.label} example</button>)}</div></details>{showcaseStyle&&d.style===showcaseStyle&&<p role="status">Design direction selected: {showcaseStyle}.</p>}</section><section className="entry-preview-column"><LiveBlueprint data={d}/><details className="entry-details"><summary>Personalize your starting point <span>Optional</span></summary><div className="field-grid"><Field label="Project name" value={edit('name')} onChange={v=>update('name',v)}/><Choice data={d} k="visitorRole" label="Your role" options={roles} update={update}/><Choice data={d} k="industry" label="Industry" options={Object.keys(niches)} update={update}/><Choice data={d} k="goal" label="Main objective" options={goalOptions} update={update}/></div></details></section></div>:<div className="workspace"><aside><div className="project-label"><span className="eyebrow">YOUR WORKSPACE</span><strong>{d.name}</strong><small>Local project</small></div><nav aria-label="Workspace sections">{views.map((v,i)=><button key={v} aria-current={view===v?'page':undefined} className={view===v?'nav-item active':'nav-item'} onClick={()=>{setView(v);setNotice('')}}><span>{String(i+1).padStart(2,'0')}</span>{v}<span className="nav-arrow">↗</span></button>)}</nav><div className="aside-foot">Free to plan.<br/>Build independently or with a developer.</div></aside><section className="work-main">
 {notice&&<p role="status" className="notice">{notice}</p>}
 <Suspense fallback={<p role="status">Loading workspace…</p>}>
 {view==='Overview'&&<Overview {...workspaceProps}/>}
 {view==='Content'&&<Content {...workspaceProps}/>}
 {view==='Design'&&<Design {...workspaceProps} focusPreview={hash==='#/design/preview'}/>}
 {view==='Structure'&&<Structure {...workspaceProps}/>}
 {view==='Media'&&<Media {...workspaceProps}/>}
 {view==='Scope'&&<Scope {...workspaceProps}/>}
 {view==='Handover'&&<Handover {...workspaceProps}/>}
 {view==='Studio'&&<Studio {...workspaceProps}/>}
 {view==='Research'&&<Research {...workspaceProps}/>}
 </Suspense>
 </section></div>}</main><footer><Brand/><span>Free tools. Your ideas stay yours.</span><a className="sk4-footer-link" href={showcaseHref}>Design showcase</a><a href="/showcase/">Showcase index</a><ReviewLinks/></footer></div>
}
