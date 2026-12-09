import {lazy,Suspense} from 'react';
const Showcase=lazy(()=>import('./showcase/Showcase'));
import ProjectCopies from './ProjectCopies';
import {normalizeStructure,pageNames,structureReport} from '../engines/structure.js';
import {useEffect,useState,useRef} from 'react';
import {initialContext} from '../engines/discovery.js';
import {pages,niches,roles} from '../core/catalog.js';
import {engine,persistence,download} from './engines';
import {Brand,Field,Choice,Heading,BlueprintArt,Select} from './components';
import type {Project,ProjectData,Page,View,Block} from './types';
import {views as routeViews} from './navigation.js';
import {useNavigation} from './useNavigation';
import type {WorkspaceProps} from './workspace';
import Overview from './views/Overview';
import Content from './views/Content';
import Design from './views/Design';
import Structure from './views/Structure';
import Media from './views/Media';
import Scope from './views/Scope';
import Handover from './views/Handover';
import Studio from './views/Studio';
import Research from './views/Research';
const views=routeViews as View[];
const goalOptions=['Generate enquiries','Sell products','Build credibility','Educate visitors','Get bookings'];
const money=(n:number)=>'₹'+n.toLocaleString('en-IN');
export default function App(){
 const [project,setProject]=useState<Project>(()=>persistence.load()),[page,setPage]=useState<Page>('Home'),[saved,setSaved]=useState(true),[mobile,setMobile]=useState(false),[notice,setNotice]=useState('');
 const [view,setView]=useNavigation();
 const [hash,setHash]=useState(()=>window.location.hash);
 useEffect(()=>{const changed=()=>setHash(window.location.hash);window.addEventListener('hashchange',changed);return()=>window.removeEventListener('hashchange',changed)},[]);
 const gallery=hash.match(/^#\/showcase(?:\/([a-z]+))?$/);
 useEffect(()=>{if(gallery)window.scrollTo(0,0)},[hash]);
 const d=project.data,ready=project.stage===3;const mainRef=useRef<HTMLElement>(null);const previousView=useRef(view);useEffect(()=>{if(previousView.current!==view){previousView.current=view;setNotice('');mainRef.current?.focus({preventScroll:true});window.scrollTo(0,0)}},[view]);
 useEffect(()=>{setSaved(persistence.save(project))},[project]);
 const update=(k:string,v:unknown)=>setProject(p=>{const data={...p.data,[k]:v,...(['industry','goal','audience'].includes(k)?{['confirmed_'+k]:true}:{})};if(k==='pages'){data.pages=pageNames(data.pages);if(!data.pages.length)return p;data.pageStructure=normalizeStructure(data);data.wireEdits=Object.fromEntries(Object.entries(data.wireEdits||{}).filter(([pg])=>data.pages.includes(pg)));const next=engine.drafts(data);return {...p,data,kit:Object.fromEntries(data.pages.map(pg=>[pg,p.kit[pg]??next[pg]??'']))}}return {...p,data}});
 const edit=(k:string)=>String(d[k]??'');
 const changePage=(p:Page)=>setPage(p);
 const start=()=>{if(!d.description?.trim())return;setProject(p=>{const data={...initialContext(p.data),pages:p.data.pages.length?p.data.pages:['Home' as Page]} as ProjectData;return {...p,data,kit:engine.drafts(data),stage:3}});setView('Overview');setPage(d.pages[0]||'Home');window.scrollTo(0,0)};
 const reset=()=>{if(confirm('Clear the current project in this browser?')){setProject(persistence.empty());setView('Overview');setPage('Home')}};
 const regenerate=()=>{if(confirm('Replace all current content drafts?')){setProject(p=>({...p,kit:engine.drafts(p.data)}));setNotice('Drafts refreshed. Review before publishing.')}};
 const exportProject=()=>download('sitekind-project.json',JSON.stringify({...project,design:engine.design(d),scope:engine.estimate(d),sitemap:structureReport(d)},null,2));
 const selectedPage=d.pages.includes(page)?page:d.pages[0]||'Home';
 const setBlocks=(blocks:Block[])=>update('wireEdits',{...d.wireEdits,[selectedPage]:blocks});
 const copy=async(s:string)=>{try{await navigator.clipboard.writeText(s);setNotice('Copied to clipboard.')}catch{setNotice('Clipboard unavailable. Use a file export.')}};
 const openProject=(copy:Project)=>{setProject(copy);setView('Overview');setPage(copy.data.pages[0]||'Home');window.scrollTo(0,0)};
 const workspaceProps:WorkspaceProps={project,d,update,edit,setView,selectedPage,setPage,changePage,setProject,setBlocks,copy,regenerate,mobile,setMobile};
 if(gallery)return <Suspense fallback={<p role="status">Loading design demos…</p>}><Showcase key={gallery[1]||'gallery'} id={gallery[1]||''} onBack={()=>{window.location.hash='#/overview';setView('Overview')}}/></Suspense>;
 return <><a className="skip-link" href="#workspace-main" onClick={e=>{e.preventDefault();mainRef.current?.focus()}}>Skip to content</a><header className="topbar"><a href="#/overview" className="brand-link" aria-label="Sitekind home"><Brand/></a><span className="top-note">Independent website planning</span><div className="top-actions"><span className="save-state">{saved?'Saved locally':'Not saved'}</span><button className="quiet" onClick={reset}>New project</button>{ready&&<button onClick={exportProject}>Export <span aria-hidden="true">↗</span></button>}</div></header>
 <main id="workspace-main" ref={mainRef} tabIndex={-1}>{!ready?<div className="entry"><section className="entry-copy"><span className="eyebrow"><span className="status-dot"/> A FREE, LOCAL-FIRST WORKSPACE</span><h1>Make the idea<br/> <em>work.</em></h1><p className="lead">Everything before you build. Turn your website idea into a plan for content, design and functionality.</p><div className="idea-form"><Field label="What are you building?" value={edit('description')} onChange={v=>update('description',v)} placeholder="A rice farm selling to wholesalers, a portfolio for my design work…" multiline/><div className="form-bottom"><span>No account. No AI credits.</span><button disabled={!d.description?.trim()} onClick={start}>Start planning <span aria-hidden="true">→</span></button></div></div><p><a href="#/showcase">Explore five working design demos ↗</a></p><details className="entry-details"><summary>Personalize your starting point <span>Optional</span></summary><div className="field-grid"><Field label="Project name" value={edit('name')} onChange={v=>update('name',v)}/><Choice data={d} k="visitorRole" label="Your role" options={roles} update={update}/><Choice data={d} k="industry" label="Industry" options={Object.keys(niches)} update={update}/><Choice data={d} k="goal" label="Main objective" options={goalOptions} update={update}/></div></details></section><BlueprintArt/><div className="entry-library"><ProjectCopies project={project} onOpen={openProject}/></div><section className="entry-foot"><span>01 &nbsp; Discover</span><span>02 &nbsp; Plan</span><span>03 &nbsp; Build your way</span></section></div>:<div className="workspace"><aside><div className="project-label"><span className="eyebrow">YOUR WORKSPACE</span><strong>{d.name}</strong><small>Local project</small></div><nav aria-label="Workspace sections">{views.map((v,i)=><button key={v} aria-current={view===v?'page':undefined} className={view===v?'nav-item active':'nav-item'} onClick={()=>{setView(v);setNotice('')}}><span>{String(i+1).padStart(2,'0')}</span>{v}<span className="nav-arrow">↗</span></button>)}</nav><div className="aside-foot">Free to plan.<br/>Build independently or with a developer.</div></aside><section className="work-main">
 {notice&&<p role="status" className="notice">{notice}</p>}
 {view==='Overview'&&<><Overview {...workspaceProps}/><ProjectCopies project={project} onOpen={openProject}/></>}
 {view==='Content'&&<Content {...workspaceProps}/>} 
 {view==='Design'&&<Design {...workspaceProps}/>} 
 {view==='Structure'&&<Structure {...workspaceProps}/>} 
 {view==='Media'&&<Media {...workspaceProps}/>} 
 {view==='Scope'&&<Scope {...workspaceProps}/>} 
 {view==='Handover'&&<Handover {...workspaceProps}/>} 
 {view==='Studio'&&<Studio {...workspaceProps}/>} 
 {view==='Research'&&<Research {...workspaceProps}/>} 
 </section></div>}</main><footer><Brand/><span>Free tools. Your ideas stay yours.</span><a href="#/showcase">Design showcase ↗</a></footer></>
}
