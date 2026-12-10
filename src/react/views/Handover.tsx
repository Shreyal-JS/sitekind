import {downloadBlob} from '../engines';
import {pages,niches,roles} from '../../core/catalog.js';
import {engine,download} from '../engines';
import {Field,Choice,Heading,Select} from '../components';
import type {Page,View,Block} from '../types';
import type {WorkspaceProps} from '../workspace';
const goalOptions=['Generate enquiries','Sell products','Build credibility','Educate visitors','Get bookings'];
const money=(n:number)=>'₹'+n.toLocaleString('en-IN');
async function exportZIP(d:WorkspaceProps['d'],kit:WorkspaceProps['project']['kit']){
 const {handoverZIP}=await import('../../engines/bundle.js');
 downloadBlob('sitekind-handover.zip',new Blob([new Uint8Array(handoverZIP(d,kit))],{type:'application/zip'}));
}
export default function Handover({project,d,update,edit,setView,selectedPage,setPage,changePage,setProject,setBlocks,copy,regenerate,mobile,setMobile}:WorkspaceProps){return (<><Heading eyebrow="07 / BUILD WITH AI" title="Take your plan anywhere.">Use your own AI account. No inference or credits are supplied by Sitekind.</Heading><div className="sheet"><Choice data={d} k="aiTarget" label="Preferred AI" options={['ChatGPT','Claude','Gemini','Cursor','GitHub Copilot','Lovable','Bolt']} update={update}/><Field label="Preferred technology (optional)" value={edit('aiStack')} onChange={v=>update('aiStack',v)}/><Choice data={d} k="aiExperience" label="AI experience" options={['Beginner','Intermediate','Advanced']} update={update}/><p>Download the instructions, review for private information, and share with your selected tool. Request a plan before writing code.</p><div className="actions"><button onClick={()=>void exportZIP(d,project.kit)}>Download handover ZIP</button><button onClick={()=>copy(engine.handover(d,project.kit)['MASTER-PROMPT.md'])}>Copy master prompt</button><button className="quiet" onClick={()=>download('sitekind-ai-handover.md',Object.entries(engine.handover(d,project.kit)).map(([n,v])=>'# FILE: '+n+'\n\n'+v).join('\n\n---\n\n'))}>Combined export</button></div><div className="file-list">{Object.entries(engine.handover(d,project.kit)).map(([n,v])=><button className="quiet" key={n} onClick={()=>download(n,v)}>{n} <span>↓</span></button>)}</div></div></>)}
