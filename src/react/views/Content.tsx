import {pages,niches,roles} from '../../core/catalog.js';
import {engine,download} from '../engines';
import {Field,Choice,Heading,Select} from '../components';
import type {Page,View,Block} from '../types';
import type {WorkspaceProps} from '../workspace';
const goalOptions=['Generate enquiries','Sell products','Build credibility','Educate visitors','Get bookings'];
const money=(n:number)=>'₹'+n.toLocaleString('en-IN');
export default function Content({project,d,update,edit,setView,selectedPage,setPage,changePage,setProject,setBlocks,copy,regenerate,mobile,setMobile}:WorkspaceProps){return (<><Heading eyebrow="02 / COPY" title="Words with a purpose.">Editable template-based drafts. Replace placeholders and verify every claim.</Heading><div className="page-tabs">{d.pages.map(p=><button key={p} className={p===selectedPage?'selected':''} onClick={()=>changePage(p)}>{p}</button>)}</div><div className="sheet"><textarea className="draft" aria-label="Page draft" value={project.kit[selectedPage]||''} onChange={e=>setProject(p=>({...p,kit:{...p.kit,[selectedPage]:e.target.value}}))}/><div className="actions"><button className="quiet" onClick={()=>copy(project.kit[selectedPage]||'')}>Copy page</button><button onClick={()=>download('sitekind-content.md',Object.entries(project.kit).map(([k,v])=>'# '+k+'\n\n'+v).join('\n\n'))}>Export content</button></div></div></>)}
