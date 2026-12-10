import {useRef,useState} from 'react';
import BrandPreview from '../BrandPreview';
import {download,engine} from '../engines';
import {designPlan} from '../../engines/design.js';
import {Choice,Heading} from '../components';
import {extractLogo} from '../logo';
import type {WorkspaceProps} from '../workspace';
import './design-preview.css';

export default function Design({project,d,update,copy,focusPreview}:WorkspaceProps & {focusPreview?:boolean}){
 const design=designPlan(d);
 const [logoStatus,setLogoStatus]=useState('');
 const latestLogo=useRef(0);
 async function logo(file:File|undefined){
  if(!file)return;
  const generation=++latestLogo.current;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024){setLogoStatus('Select a PNG, JPEG or WebP under 10 MB.');return;}
  setLogoStatus('Reading logo colors locally…');
  try{
   const colors=await extractLogo(file);
   if(generation!==latestLogo.current)return;
   if(colors.length){
    update('logoColors',colors);update('ignoreLogo',false);
    setLogoStatus(`Found ${colors.length} brand ${colors.length===1?'color':'colors'}. Both themes updated.`);
   }else setLogoStatus('No distinct marks detected. Try a transparent PNG or a clear, higher-contrast logo.');
  }catch{if(generation===latestLogo.current)setLogoStatus('Unable to read this logo. Confirm it opens as an image.');}
 }
 return <>
  <Heading eyebrow="03 / DIRECTION" title={design.style}>Create a colour system and see your project copy and structure together.</Heading>
  <BrandPreview project={project} design={design} copy={copy} focusPreview={focusPreview}/>
  <div className="sheet">
   <h2>Start with your brand</h2>
   <p>{design.reason}</p>
   <label className="field">Optional logo (processed locally)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const input=e.currentTarget;void logo(input.files?.[0]);input.value='';}}/></label>
   <p className="muted">The logo stays on this device. Only the detected colours are saved with your project.</p>
   {logoStatus&&<p role="status">{logoStatus}</p>}
   <div className="actions"><button className="quiet" onClick={()=>update('paletteVariant',!d.paletteVariant)}>Switch color emphasis</button><button className="quiet" onClick={()=>{latestLogo.current++;update('logoColors',[]);update('paletteVariant',false);setLogoStatus('Industry palette restored.');}}>Use niche palette</button></div>
   {d.logoColors?.length&&!d.ignoreLogo&&<p className="bp-source-colors">Logo source colours: {d.logoColors.map(c=><span key={c}><i aria-hidden="true" style={{background:c}}/>{c}</span>)}</p>}
   <div className="field-grid">
    <Choice data={d} k="style" label="Preferred style" options={['Recommend for me','Minimalism','Editorial','Organic','Flat design','Neo-brutalism','Bento grid','Swiss design','Immersive','Skeuomorphism','Glassmorphism']} update={update}/>
    <Choice data={d} k="visual" label="Visual personality" options={['Recommend for me','Calm and approachable','Bold and expressive','Premium and refined','Technical and precise','Playful and creative']} update={update}/>
   </div>
  </div>
  <div className="sheet"><h2>Design notes</h2><dl><dt>Typography</dt><dd>{design.typography}</dd><dt>Layout</dt><dd>{design.layout}</dd><dt>Motion</dt><dd>{design.motion}</dd></dl><button onClick={()=>download('sitekind-design.md',engine.designFile(d))}>Export design brief</button></div>
 </>;
}
