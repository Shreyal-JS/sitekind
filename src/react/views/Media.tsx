import {planPage} from '../../engines/content.js';
import type {ContentPlan} from '../types';
import ProviderLab from '../ProviderLab';
import {useEffect,useRef,useState} from 'react';
import {assetQuery,mediaSearch,assetManifest,reportUnsplashUse,sectionAssetQuery} from '../../adapters/assets.js';
import {recommendedBlocks} from '../../engines/structure.js';
import {engine,download} from '../engines';
import {downloadGeneratedFile,saveGeneratedFile} from '../mediaFiles';
import {Field,Heading,Select} from '../components';
import type {Asset,SavedAsset,GeneratedAsset} from '../types';
import type {WorkspaceProps} from '../workspace';

const filterOptions={'Commercial-use candidates':'commercial','Public domain / CC0':'public','All licenses':'all'};
const mediaOptions={Images:'image',Video:'video',Audio:'audio'} as const;
type Label=keyof typeof mediaOptions;
type Filter=keyof typeof filterOptions;
type SearchResult={assets:Asset[];provider?:string|null;unavailable?:string[];direct?:boolean;hasMore:boolean};

function Preview({asset}:{asset:Asset}){
 const [failed,setFailed]=useState(false);
 if(asset.kind==='video')return failed?<div className="asset-empty">Video preview unavailable · Open original source</div>:<video aria-label={asset.title} controls preload="none" poster={asset.thumbnail||undefined} src={asset.url} style={{width:'100%',aspectRatio:'4/3',background:'#e4ebe0'}} onError={()=>setFailed(true)}/>;
 if(asset.kind==='audio')return <div className="audio-preview"><span>Audio track</span><audio aria-label={asset.title} controls preload="none" src={asset.url} onError={()=>setFailed(true)}/>{failed&&<small>Playback unavailable; open source.</small>}</div>;
 return failed||!asset.thumbnail?<div className="asset-empty">Preview unavailable · Open original source</div>:<img loading="lazy" decoding="async" referrerPolicy="no-referrer" src={asset.thumbnail} alt={asset.title} onError={()=>setFailed(true)}/>;
}
function Credit({asset}:{asset:Asset}){
 return <p>{asset.creatorUrl?<a href={asset.creatorUrl} target="_blank" rel="noreferrer">{asset.creator}</a>:asset.creator||'Creator not supplied'} · {asset.provider==='Unsplash'?<a href={asset.sourceUrl} target="_blank" rel="noreferrer">Unsplash ↗</a>:asset.provider}</p>;
}
function GeneratedImage({asset,onFailure}:{asset:GeneratedAsset;onFailure:(message:string)=>void}){
 return <button className="quiet" onClick={()=>void downloadGeneratedFile(asset.id,asset.mime).catch(e=>onFailure(e instanceof Error?e.message:'Unable to download image.'))}>Download generated file</button>;
}
export default function Media({d,update,copy,selectedPage,project,setProject}:WorkspaceProps){
 const [query,setQuery]=useState(assetQuery(d)),[label,setLabel]=useState<Label>('Images'),[filter,setFilter]=useState<Filter>('Commercial-use candidates');
 const [results,setResults]=useState<SearchResult|null>(null),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 const [page,setPage]=useState(1),[saveId,setSaveId]=useState(''),[assetStatus,setAssetStatus]=useState('');
 const [placementPage,setPlacementPage]=useState(selectedPage),[placementSection,setPlacementSection]=useState('');
 const request=useRef<AbortController|null>(null),last=useRef(''),selectionIds=useRef(new Map<string,string>()),mounted=useRef(false);
 const saved=d.savedAssets||[],generated=d.generatedAssets||[];
 const kind=mediaOptions[label];
 const pageFor=d.pages.includes(placementPage)?placementPage:d.pages[0]||'Home';
 const sections=(forPage:string)=>[...new Set<string>((d.wireEdits?.[forPage]||recommendedBlocks(d,forPage)||[]).map(row=>String(row[0])).filter(Boolean))];
 const sectionOptions=sections(pageFor);
 const activeSection=sectionOptions.includes(placementSection)?placementSection:'';
 const fingerprint=JSON.stringify([kind,query,filter]);
 const same=last.current===fingerprint;

 useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;request.current?.abort();request.current=null}},[]);
 const search=async(next=1)=>{
  if(!query.trim())return;
  request.current?.abort();const controller=new AbortController();request.current=controller;
  setBusy(true);setStatus('');setAssetStatus('');setResults(null);last.current=fingerprint;
  const timeout=setTimeout(()=>controller.abort('timeout'),17_000);
  try{
   const r=await mediaSearch({kind,query,filter:filterOptions[filter],page:next},{signal:controller.signal});
   if(request.current===controller){setResults(r as SearchResult);setPage(next);}
  }catch(e){
   if(request.current===controller)setStatus(controller.signal.reason==='timeout'?'Search timed out. Try again or use the source links.':e instanceof Error?e.message:'Search failed.');
  }finally{clearTimeout(timeout);if(request.current===controller)setBusy(false);}
 };
 const add=async(a:Asset)=>{
  if(saveId||saved.some(item=>item.id===a.id))return;
  if(saved.length>=100){setAssetStatus('Asset library limit reached (100).');return;}
  setSaveId(a.id);setAssetStatus('');
  try{
   if(a.provider==='Unsplash'){
    if(!a.tracking)throw Error('Search again before using this Unsplash photo.');
    const eventId=selectionIds.current.get(a.id)||crypto.randomUUID();
    selectionIds.current.set(a.id,eventId);
    await reportUnsplashUse(a.tracking,eventId);
    selectionIds.current.delete(a.id);
   }
   if(!mounted.current)return;
   const {tracking: _tracking,...asset}=a;
   setProject(prev=>prev.data.description===project.data.description?{...prev,data:{...prev.data,savedAssets:[...(prev.data.savedAssets||[]).filter(existing=>existing.id!==asset.id),{...asset,page:pageFor,section:activeSection,alt:'',reviewed:false}]}}:prev);
   setAssetStatus('Saved '+a.title+' to '+pageFor+(activeSection?' / '+activeSection:'')+'.');
  }catch(e){setAssetStatus(e instanceof Error?e.message:'Unable to save asset.');}
  finally{setSaveId('');}
 };
 const editAsset=(id:string,change:Partial<SavedAsset>)=>update('savedAssets',saved.map(a=>a.id===id?{...a,...change}:a));
 const saveGenerated=async(url:string)=>{
  if(generated.length>=12)throw Error('Generated image library limit reached (12 per project).');
  const file=await saveGeneratedFile(url);
  if(!mounted.current)return;
  setProject(prev=>prev.data.description===project.data.description?{...prev,data:{...prev.data,generatedAssets:[...(prev.data.generatedAssets||[]),{...file,title:'Generated concept for '+pageFor,page:pageFor,section:activeSection,createdAt:new Date().toISOString()}]}}:prev);
  setAssetStatus('Generated image saved locally for '+pageFor+'.');
 };
 const editGenerated=(id:string,change:Partial<GeneratedAsset>)=>update('generatedAssets',generated.map(a=>a.id===id?{...a,...change}:a));
 const applySuggestion=()=>{setLabel('Images');setQuery(sectionAssetQuery(d,pageFor,activeSection));};
 return <><Heading eyebrow="05 / ASSETS" title="Find the right material.">Find media for a page or section and save the sources with your plan.</Heading><details className="sheet"><summary>Media direction and content topics</summary>{d.pages.map(p=>{const plan:ContentPlan=planPage(d,p);return <div key={p}><h3>{p}</h3><p>{plan.media}</p>{plan.topics.map(t=><p key={t}>{t}</p>)}</div>})}</details>
 <div className="sheet asset-search">
  <div className="field-grid">
   <Select label="Search for page" value={pageFor} options={d.pages} onChange={v=>{setPlacementPage(v);setPlacementSection('')}}/>
   <Select label="Search for section" value={activeSection||'Any section'} options={['Any section',...sectionOptions.filter(s=>s!=='Any section')]} onChange={v=>setPlacementSection(v==='Any section'?'':v)}/>
   <Select label="Media type" value={label} options={Object.keys(mediaOptions)} onChange={v=>setLabel(v as Label)}/>
   <Select label="License filter" value={filter} options={Object.keys(filterOptions)} onChange={v=>setFilter(v as Filter)}/>
  </div>
  <Field label="Asset search terms" value={query} onChange={setQuery} placeholder="e.g. rice harvest, architectural detail"/>
  <p className="muted">Sitekind chooses an available source automatically. Search terms go to the selected service; previews load from that service. Check the original license and third-party rights before publishing.</p>
  <div className="actions"><button disabled={busy||!query.trim()} onClick={()=>void search()}>Search assets</button><button className="quiet" onClick={applySuggestion}>Suggest search for this section</button></div>
  {busy&&<p role="status">Searching stock media…</p>}{status&&<div className="notice"><p role="alert">{status}</p><a href={'https://commons.wikimedia.org/wiki/Special:Search?'+new URLSearchParams({search:query+' filetype:'+(kind==='image'?'bitmap':kind)})} target="_blank" rel="noreferrer">Open Wikimedia Commons search ↗</a></div>}
  {results&&same&&<p role="status">{results.direct?'Using Wikimedia Commons directly; the gateway isn’t available. ':results.unavailable?.length?'Switched sources because a provider was unavailable. ':''}{results.assets.length?results.assets.length+' results from '+results.provider+'.':'No suitable assets on this page. Try a shorter search or a different license filter.'}</p>}
 </div>
 {results&&!same&&<p className="muted">Search again to apply the changed terms or filters.</p>}
 {results&&same&&<><div className="asset-grid">{results.assets.map(a=><article className="asset-card" key={a.id}><Preview asset={a}/><div className="asset-info"><h3>{a.title}</h3><Credit asset={a}/><a href={a.licenseUrl} target="_blank" rel="noreferrer">{a.license.toUpperCase()} {a.licenseVersion} ↗</a><div className="actions"><a href={a.sourceUrl} target="_blank" rel="noreferrer">Original source ↗</a><button disabled={!!saveId||saved.some(s=>s.id===a.id)} onClick={()=>void add(a)}>{saved.some(s=>s.id===a.id)?'Saved':saveId===a.id?'Saving…':'Save asset'}</button></div></div></article>)}</div>
 {(page>1||results.hasMore)&&<div className="actions"><button className="quiet" disabled={busy||page<=1} onClick={()=>void search(page-1)}>Previous</button><span>Page {page}</span><button className="quiet" disabled={busy||!results.hasMore} onClick={()=>void search(page+1)}>Next</button></div>}</>}
 <p role="status">{assetStatus}</p>
 <section className="sheet"><h2>Project asset library ({saved.length})</h2><p className="muted">Saving a reference does not approve its license. Verify the terms on the original source.</p>
 {saved.map(a=><article className="saved-asset" key={a.id}><h3>{a.title}</h3><Credit asset={a}/><p><a href={a.licenseUrl} target="_blank" rel="noreferrer">{a.license.toUpperCase()} {a.licenseVersion} ↗</a> · <a href={a.sourceUrl} target="_blank" rel="noreferrer">Source ↗</a></p>
 <div className="field-grid"><Select label="Intended page" value={a.page} options={[...new Set([...d.pages,a.page])]} onChange={v=>editAsset(a.id,{page:v,section:''})}/><Select label="Intended section" value={a.section||'Any section'} options={[...new Set(['Any section',...sections(a.page),...(a.section?[a.section]:[])])]} onChange={v=>editAsset(a.id,{section:v==='Any section'?'':v})}/></div>
 <Field label={a.kind==='image'?'Alt text / image purpose':a.kind==='video'?'Video purpose / captions note':'Audio purpose / transcript note'} value={a.alt} onChange={v=>editAsset(a.id,{alt:v})}/>
 <label className="check-line"><input type="checkbox" checked={a.reviewed} onChange={e=>editAsset(a.id,{reviewed:e.target.checked})}/> I reviewed the original source and usage terms</label>
 <div className="actions"><button className="quiet" onClick={()=>copy(a.attribution||[a.title,a.creator,a.sourceUrl,a.licenseUrl].filter(Boolean).join(' · '))}>Copy attribution</button><button className="quiet" onClick={()=>update('savedAssets',saved.filter(s=>s.id!==a.id))}>Remove asset</button></div></article>)}
 <button onClick={()=>download('sitekind-assets.json',JSON.stringify(assetManifest(d),null,2))}>Export asset manifest</button></section>
 <ProviderLab kind="image" initial={sectionAssetQuery(d,pageFor,activeSection)||assetQuery(d)} onSaveImage={saveGenerated}/>
 {generated.length>0&&<section className="sheet"><h2>Generated images ({generated.length})</h2><p className="muted">Files live in this browser. Download them separately before moving to another device or clearing browser data. Review each image and its provider’s usage terms before publication.</p>
 {generated.map(a=><article className="saved-asset" key={a.id}><h3>{a.title}</h3><div className="field-grid"><Select label="Generated image page" value={a.page} options={[...new Set([...d.pages,a.page])]} onChange={v=>editGenerated(a.id,{page:v,section:''})}/><Select label="Generated image section" value={a.section||'Any section'} options={[...new Set(['Any section',...sections(a.page),...(a.section?[a.section]:[])])]} onChange={v=>editGenerated(a.id,{section:v==='Any section'?'':v})}/></div>
 <div className="actions"><GeneratedImage asset={a} onFailure={setAssetStatus}/><button className="quiet" onClick={()=>update('generatedAssets',generated.filter(s=>s.id!==a.id))}>Remove generated reference</button></div></article>)}</section>}
 <details className="sheet"><summary>Other media providers and reference links</summary><p>Additional GIF and animation searches remain external links.</p><div className="summary-grid">{engine.media(d).filter(([,name])=>!String(name).includes('Pexels')).map(([type,name,url])=><a className="summary-tile" key={type+name} href={url} target="_blank" rel="noreferrer"><small>{type}</small><strong>{name}</strong><span>Search externally ↗</span></a>)}</div></details></>;
}
