import {pages,niches,roles} from '../../core/catalog.js';
import {engine,download} from '../engines';
import {Field,Choice,Heading,Select} from '../components';
import type {Page,View,Block} from '../types';
import type {WorkspaceProps} from '../workspace';
const goalOptions=['Generate enquiries','Sell products','Build credibility','Educate visitors','Get bookings'];
const money=(n:number)=>'₹'+n.toLocaleString('en-IN');
export default function Media({project,d,update,edit,setView,selectedPage,setPage,changePage,setProject,setBlocks,copy,regenerate,mobile,setMobile}:WorkspaceProps){return (<><Heading eyebrow="05 / ASSETS" title="Find the right material.">External search links only. Live asset retrieval is not connected yet.</Heading><div className="summary-grid">{engine.media(d).map(([type,name,url])=><a className="summary-tile" key={type+name} href={url} target="_blank" rel="noreferrer"><small>{type}</small><strong>{name}</strong><span>Search assets ↗</span></a>)}</div></>)}
