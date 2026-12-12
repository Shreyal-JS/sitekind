import {useRef,useState} from 'react';
import BrandPreview from '../BrandPreview';
import {paletteHarmonies} from '../../engines/brand.js';
import {designPlan} from '../../engines/design.js';
import {Choice,Heading} from '../components';
import {extractLogo} from '../logo';
import type {WorkspaceProps} from '../workspace';
import './design-preview.css';

export default function Design({project,d,update,copy,focusPreview}:WorkspaceProps & {focusPreview?:boolean}){
 const design=designPlan(d);
 const [logoStatus,setLogoStatus]=useState('');
 const [seed,setSeed]=useState(typeof d.paletteSeed==='string'?d.paletteSeed:design.palette[0]);
 const [harmony,setHarmony]=useState(typeof d.paletteHarmony==='string'?d.paletteHarmony:'Nearby shades');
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
    update('logoColors',colors);update('ignoreLogo',false);update('paletteSeed','');update('paletteVariant',false);
    setLogoStatus(`Found ${colors.length} brand ${colors.length===1?'color':'colors'}. Both themes updated.`);
   }else setLogoStatus('No distinct marks detected. Try a transparent PNG or a clear, higher-contrast logo.');
  }catch{if(generation===latestLogo.current)setLogoStatus('Unable to read this logo. Confirm it opens as an image.');}
 }
 return <>
  <Heading eyebrow="03 / DIRECTION" title={design.style}>Create a colour system and see your project copy and structure together.</Heading>

  <div className="sheet">
   <h2>Start with your brand</h2>
   <fieldset className="palette-generator">
    <legend>Generate a project palette</legend>
    <p>Choose a starting colour. Sitekind builds coordinated light and dark colours without changing the app theme.</p>
    <div className="field-grid">
     <label className="field"><span>Starting colour</span><input aria-label="Starting colour" type="color" value={seed} onChange={e=>setSeed(e.target.value)}/></label>
     <label className="field"><span>Colour harmony</span><select aria-label="Colour harmony" value={harmony} onChange={e=>setHarmony(e.target.value)}>{paletteHarmonies.map(h=><option key={h}>{h}</option>)}</select></label>
    </div>
    <div className="actions"><button type="button" onClick={()=>{latestLogo.current++;update('paletteSeed',seed);update('paletteHarmony',harmony);update('paletteVariant',false);setLogoStatus('Project palette generated. The preview and swatches are updated.');}}>Generate project colours</button>{Boolean(d.paletteSeed)&&<button type="button" className="quiet" onClick={()=>{update('paletteSeed','');update('paletteVariant',false);setLogoStatus(d.logoColors?.length?'Logo palette restored.':'Industry palette restored.');}}>Restore previous palette</button>}</div>
   </fieldset>
   <p>{design.reason}</p>
   <label className="field">Optional logo (processed locally)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const input=e.currentTarget;void logo(input.files?.[0]);input.value='';}}/></label>
   <p className="muted">The logo stays on this device. Only the detected colours are saved with your project.</p>
   {logoStatus&&<p role="status">{logoStatus}</p>}
   <div className="actions"><button className="quiet" onClick={()=>update('paletteVariant',!d.paletteVariant)}>Switch color emphasis</button><button className="quiet" onClick={()=>{latestLogo.current++;update('logoColors',[]);update('paletteSeed','');update('paletteVariant',false);setLogoStatus('Industry palette restored.');}}>Use niche palette</button></div>
   {Boolean(d.logoColors?.length)&&!d.ignoreLogo&&!d.paletteSeed&&<p className="bp-source-colors">Logo source colours: {d.logoColors?.map(c=><span key={c}><i aria-hidden="true" style={{background:c}}/>{c}</span>)}</p>}
   <div className="field-grid">
    <Choice data={d} k="style" label="Preferred style" options={['Recommend for me','Minimalism','Editorial','Organic','Flat design','Neo-brutalism','Bento grid','Swiss design','Immersive','Skeuomorphism','Glassmorphism']} update={update}/>
    <Choice data={d} k="visual" label="Visual personality" options={['Recommend for me','Calm and approachable','Bold and expressive','Premium and refined','Technical and precise','Playful and creative']} update={update}/>
   </div>
  </div>
  <BrandPreview project={project} design={design} copy={copy} focusPreview={focusPreview}/>
  <div className="sheet"><h2>Design notes</h2><dl><dt>Typography</dt><dd>{design.typography}</dd><dt>Layout</dt><dd>{design.layout}</dd><dt>Motion</dt><dd>{design.motion}</dd></dl></div>
 </>;
}
