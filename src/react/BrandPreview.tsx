import {useEffect,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import {contrast,designPlan} from '../engines/design.js';
import {structureReport} from '../engines/structure.js';
import {planPage} from '../engines/content.js';
import {engine} from './engines';
import type {Project,SavedAsset} from './types';

type DesignPlan=ReturnType<typeof designPlan>;
type Theme=keyof DesignPlan['themes'];
type Tokens=DesignPlan['themes'][Theme];
const roles: [keyof Tokens,string][]=[
 ['primary','Primary action'],['onPrimary','Text on primary'],['accent','Accent'],['onAccent','Text on accent'],['background','Background'],['surface','Surface'],['text','Body text'],['muted','Secondary text'],['border','Outline'],['focus','Focus ring'],
];
function safeURL(value:string) {
 try {
  const url=new URL(value);
  return url.protocol==='https:'&&!url.username&&!url.password?url.href:'';
 } catch {return '';}
}
function imageURL(asset:SavedAsset) {
 return safeURL(asset.thumbnail||asset.url);
}
function PageImage({asset,placeholder}:{asset?:SavedAsset;placeholder:string}) {
 const [failed,setFailed]=useState(false);
 if(!asset||failed)return <div className="bp-placeholder"><svg viewBox="0 0 40 30" fill="none" aria-hidden="true"><circle cx="30" cy="8" r="3"/><path d="M0 29l14-14 8 7 7-5 11 12"/></svg><p>{failed?'Image preview unavailable. Check the saved source in Media.':placeholder}</p></div>;
 return <figure><img src={imageURL(asset)} alt={asset.alt || asset.title} loading="lazy" decoding="async" onError={()=>setFailed(true)} referrerPolicy="no-referrer"/><figcaption>{asset.provider==='Unsplash'&&safeURL(asset.creatorUrl||'')&&safeURL(asset.sourceUrl)?<>Photo by <a href={safeURL(asset.creatorUrl||'')} target="_blank" rel="noreferrer">{asset.creator||'Unsplash photographer'}</a> on <a href={safeURL(asset.sourceUrl)} target="_blank" rel="noreferrer">Unsplash</a></>:safeURL(asset.sourceUrl)?<a href={safeURL(asset.sourceUrl)} target="_blank" rel="noreferrer">{asset.creator||asset.title} · {asset.provider}</a>:asset.title}{safeURL(asset.licenseUrl)&&<> · <a href={safeURL(asset.licenseUrl)} target="_blank" rel="noreferrer">{asset.license.toUpperCase()}</a></>}</figcaption></figure>;
}
export default function BrandPreview({project,design,copy,focusPreview}:{project:Project;design:DesignPlan;copy:(text:string)=>Promise<void>|void;focusPreview?:boolean}) {
 const {data:d}=project;
 const previewHeading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{
  if(!focusPreview)return;
  const frame=requestAnimationFrame(()=>{previewHeading.current?.focus({preventScroll:true});previewHeading.current?.scrollIntoView({block:'start'});});
  return()=>cancelAnimationFrame(frame);
 },[focusPreview]);
 const [mode,setMode]=useState<Theme>('light'),[phone,setPhone]=useState(false),[page,setPage]=useState(d.pages[0]||'Home');
 const active=d.pages.includes(page)?page:d.pages[0]||'Home';
 const palette=design.themes[mode];
 const pan=(c:string,b:string)=>contrast(c,b).toFixed(2)+':1';
 const sitemap=structureReport(d);
 const nav=sitemap.primary.length?sitemap.primary:d.pages.slice(0,4);
 const [title='',...draft]=(project.kit[active]||'').trim().split(/\n\s*\n/).filter(Boolean);
 const blocks=engine.blocks(d,active);
 const assets:SavedAsset[]=(d.savedAssets||[]).filter(a=>a.page===active&&a.reviewed&&a.kind==='image'&&imageURL(a));
 const colors=Object.fromEntries(Object.entries(palette).map(([k,v])=>['--bp-'+k,v]));
 const css={...colors,'--bp-heading':design.typePair.headingStack,'--bp-body':design.typePair.bodyStack} as CSSProperties;
 const displayTitle=title||active;
 const primaryAction=planPage(d,active).cta;
 const contact=d.pages.find(p=>p.toLowerCase()==='contact');
 const blueprintStyle=design.style.toLowerCase().replace(/[^a-z0-9]+/g,'-');
 const first=blocks[0];
 const used=new Set<string>();
 const assigned=(label:string)=>!!label&&assets.some(a=>a.section?.trim().toLowerCase()===label.trim().toLowerCase()&&!used.has(a.id));
 function image(label:string,fallback:boolean){
  const explicit=assets.find(a=>label&&a.section?.trim().toLowerCase()===label.trim().toLowerCase()&&!used.has(a.id));
  const asset=explicit||(fallback?assets.find(a=>!a.section&&!used.has(a.id)):undefined);
  if(asset)used.add(asset.id);
  return <PageImage key={asset?.id||label} asset={asset} placeholder={label?label+' image not assigned':'Image not assigned'}/>;
 }
 const heroImage=!!first&&(['split','image'].includes(first[2])||assigned(first[0]));
 return <>
  <section className="sheet bp-tools" aria-labelledby="brand-preview">
   <div className="bp-top"><div><h2 id="brand-preview" ref={previewHeading} tabIndex={-1}>Website direction preview</h2><p className="muted">Uses your saved copy, page order, sections and reviewed imagery. A visual draft, not a website or finished design.</p></div>
    <div className="bp-controls"><div className="bp-controls" role="group" aria-label="Preview color theme">{(['light','dark'] as const).map(v=><button key={v} type="button" className={v===mode?'':'quiet'} aria-pressed={v===mode} onClick={()=>setMode(v)}>{v==='light'?'Light theme':'Dark theme'}</button>)}</div><label className="field"><span>Preview page</span><select aria-label="Preview page" value={active} onChange={e=>setPage(e.target.value)}>{d.pages.map(p=><option key={p}>{p}</option>)}</select></label><div className="bp-controls" role="group" aria-label="Preview viewport"><button type="button" className={!phone?'':'quiet'} aria-pressed={!phone} onClick={()=>setPhone(false)}>Wide</button><button type="button" className={phone?'':'quiet'} aria-pressed={phone} onClick={()=>setPhone(true)}>Phone</button></div></div>
   </div>
   <div style={css} className={`bp-site bp-style-${blueprintStyle} ${phone?'bp-phone':''}`} role="region" aria-label={active+' visual preview'}>
    <div className="bp-site-nav"><b>{d.name||'Your project'}</b><div role="group" aria-label="Demo navigation">{nav.slice(0,6).map(p=><button key={p} type="button" aria-current={p===active?'page':undefined} onClick={()=>setPage(p)}>{p}</button>)}</div></div>
    <div className={`bp-hero ${heroImage?'bp-hero-split':''}`}>
     <div><p className="bp-kicker">{active}{first?' · '+first[0]:''}</p><h3>{displayTitle}</h3>{draft[0]&&<p>{draft[0]}</p>}{primaryAction&&contact&&active!==contact&&<button className="bp-hero-action" type="button" onClick={()=>setPage(contact)}>{primaryAction}</button>}</div>
     {heroImage&&first&&image(first[0],true)}
    </div>
    <div className="bp-body">
    {blocks.slice(1).map(([name,description,layout],i)=>{
     const copyText=(draft[i+1]||'').trim();
     const visual=['split','image','grid'].includes(layout);
     return <div className={`bp-section bp-layout-${layout}`} key={i}>
      <div><h4>{name||'Untitled section'}</h4>{copyText?<p>{copyText}</p>:<p className="bp-draft">Planned: {description||'Add section copy in Content.'}</p>}</div>
      {(visual||assigned(name))&&image(name,visual)}
     </div>
    })}
    {draft.slice(Math.max(1,blocks.length)).map((piece,i)=><p className="bp-overflow-copy" key={i}>{piece}</p>)}
    </div>
    <div className="bp-site-foot"><b>{d.name||'Your project'}</b><span>{active} · Preview only</span></div>
   </div>
   <div className="bp-components" style={css} aria-label="Component samples" role="region"><div><strong>{design.typePair.heading} / {design.typePair.body}</strong><div>Examples of typography, primary actions and accent labels.</div></div><div className="bp-component-samples"><span className="bp-sample-action">Primary action</span><span className="bp-sample-tag">Accent label</span></div></div>
  </section>
  <section className="sheet bp-tools" aria-labelledby="brand-colours">
   <div className="bp-top"><div><h2 id="brand-colours">Brand colour system</h2><p className="muted">Use these roles consistently in buttons, text, surfaces and outlines.</p></div></div>
   <div className="bp-swatches">{roles.map(([key,role])=><button className="bp-swatch" key={key} style={{background:palette[key],color:contrast(palette[key],'#ffffff')>=contrast(palette[key],'#000000')?'#ffffff':'#000000'}} title="Copy this colour" aria-label={role+' '+palette[key]+', copy colour'} onClick={()=>void copy(palette[key])}><span>{role}</span><b>{palette[key]}</b></button>)}</div>
   <dl className="bp-contrast"><div><dt>Text on background</dt><dd>{pan(palette.text,palette.background)}</dd></div><div><dt>Secondary text on surface</dt><dd>{pan(palette.muted,palette.surface)}</dd></div><div><dt>Primary button label</dt><dd>{pan(palette.onPrimary,palette.primary)}</dd></div><div><dt>Accent label</dt><dd>{pan(palette.onAccent,palette.accent)}</dd></div></dl>
  </section>
 </>;
}
