import {useState} from 'react';
import './showcase.css';

export const samples=[
 {id:'khar',name:'Khar & Field',sector:'Agriculture',tag:'A seasonal catalogue for a small grower.',note:'Filter produce by harvest season.'},
 {id:'joint',name:'Joint / Found',sector:'Architecture',tag:'A portfolio for a small architecture practice.',note:'Compare decisions across three projects.'},
 {id:'ink',name:'Second Print',sector:'Creative studio',tag:'A studio identity that behaves like a printing press.',note:'Build and download a custom poster.'},
 {id:'still',name:'Still Hours',sector:'Luxury commerce',tag:'An editorial shop for three quiet fragrances.',note:'Explore notes and build a sample set.'},
 {id:'fold',name:'The Far Fold',sector:'Travel',tag:'A field guide to slow walks in the hills.',note:'Compare itineraries by effort and duration.'}
] as const;
type Id=typeof samples[number]['id'];
export const galleryHref='#/showcase';
const href=(id:Id)=>galleryHref+'/'+id;
const examples={
 khar:[['Red rice','Monsoon','Earthy grain for slow-cooked dishes.'],['Pearl millet','Dry season','A nutty staple that toasts well.'],['Field beans','Monsoon','Tender pods for simple everyday cooking.'],['Sesame','Dry season','Small seeds with a deep, roasted finish.']],
 joint:[['Courtyard House','Housing','A shaded courtyard draws air through two wings.','120 m²'],['Stepwell Rooms','Culture','Low walls and a stepped threshold turn the entrance into seating.','260 m²'],['East Workshop','Workplace','A repeatable timber bay brings daylight to each workbench.','180 m²']],
 still:[['Rain on Stone','Mineral','Petrichor · vetiver · cedar'],['Late Fig','Green','Fig leaf · black tea · oak'],['Amber Lamp','Warm','Labdanum · vanilla · sandalwood']],
 fold:[['Ridge before rain','Moderate','4 hours','Rocky ridge with exposed stretches. Carry water and turn back if visibility falls.'],['Under the cedars','Easy','2 hours','Sheltered woodland loop with benches and an early exit.'],['Beyond the saddle','Moderate','6 hours','Longer ridge circuit with a steep final descent. A dry-weather concept.']],
};
const contrasts=['#e0f36a','#ffc5db','#a5d5ff'];
function Art({id,accent='#e0f36a'}:{id:Id;accent?:string}){
 return <svg viewBox="0 0 720 510" className="scene" aria-hidden="true">
  {id==='khar'&&<><rect width="720" height="510" fill="#e8a348"/><circle cx="580" cy="99" r="61" fill="#f2d293"/><path d="M0 212Q188 119 370 205T720 207V510H0Z" fill="#58683c"/>{Array.from({length:19},(_,n)=><path key={n} d={`M-160 ${221+n*17} Q250 ${51+n*34} 820 ${245+n*13}`} fill="none" stroke={n%2?'#dfae62':'#222c1c'} strokeWidth={n%2?3:10}/>)}</>}
  {id==='joint'&&<><rect width="720" height="510" fill="#d4c7ae"/>{Array.from({length:26},(_,i)=><path key={i} d={`M${i*30} 0V510 M0 ${i*30}H720`} stroke="#62594b" opacity=".2"/>)}<path d="M115 390V145L373 67 612 182V404L363 470Z" fill="#7d796d" stroke="#252623" strokeWidth="5"/><path d="M115 145L359 257 612 182 373 67Z" fill="#e5dfd0" stroke="#252623" strokeWidth="5"/><path d="M359 257V470M115 323L358 432 612 357M176 175V420M237 203V440M478 223V438M542 202V422" fill="none" stroke="#252623" strokeWidth="5"/><path d="M276 157L371 129 455 169 362 197Z" fill="#a53f28"/></>}
  {id==='ink'&&<><rect width="720" height="510" fill={accent}/><g fill="none" stroke="#221628" strokeWidth="9">{Array.from({length:14},(_,n)=><ellipse key={n} cx="365" cy="254" rx={85+n*8} ry={40+n*5} transform={`rotate(${n*13} 365 254)`}/>)}</g><circle cx="365" cy="254" r="42" fill="#221628"/><path d="M365 218V288M329 254H400" stroke={accent} strokeWidth="6"/></>}
  {id==='still'&&<><rect width="720" height="510" fill="#b28062"/><circle cx="438" cy="166" r="140" fill="#e0b48a"/><path d="M0 415L720 325V510H0Z" fill="#6d4133"/><path d="M336 432H525L587 475H382Z" fill="#3e2421" opacity=".6"/><rect x="380" y="132" width="100" height="72" rx="10" fill="#281f1d"/><rect x="345" y="189" width="170" height="230" rx="22" fill="#684131" stroke="#d2a581" strokeWidth="4"/><rect x="368" y="249" width="124" height="101" fill="#f0d6b6"/><text x="430" y="302" textAnchor="middle" fontSize="18" fontFamily="Georgia" fill="#281f1d">STILL HOURS</text></>}
  {id==='fold'&&<><rect width="720" height="510" fill="#122c32"/><circle cx="536" cy="146" r="62" fill="#f3c28a"/><path d="M0 345L155 112 257 274 384 124 560 296 658 191 720 277V510H0Z" fill="#3a5d61"/><path d="M0 391L144 263 214 327 322 252 462 370 720 282V510H0Z" fill="#728579"/><path d="M0 456L93 407 224 388 350 429 539 370 720 417V510H0Z" fill="#1c352e"/><path d="M366 510Q302 469 427 440T488 377" fill="none" stroke="#edc484" strokeWidth="5" strokeDasharray="10 10"/></>}
 </svg>;
}
function SelectShowcase({id}:{id:Exclude<Id,'ink'|'still'>}){
 const group=id==='khar'?'Season':id==='joint'?'Project':'Difficulty';
 const rows=examples[id];
 const options=id==='joint'?rows.map(row=>row[0]):['All',...new Set(rows.map(row=>row[1]))];
 const [choice,setChoice]=useState(options[0]);
 const selected=id==='joint'?rows.filter(row=>row[0]===choice):rows.filter(row=>choice==='All'||row[1]===choice);
 return <section className="demo-lab" id="explore"><h2>{id==='khar'?'What’s in season':id==='joint'?'Inside the projects':'Trail notes'}</h2>
 <div className="demo-controls" role="group" aria-label={group}>{options.map(o=><button key={o} aria-pressed={choice===o} onClick={()=>setChoice(o)}>{o}</button>)}</div>
 <div className="demo-results" aria-live="polite">{selected.map(row=><article key={row[0]}><small>{row[1]}{' '}{id==='fold'?' / '+row[2]:id==='joint'?' / '+row[3]:''}</small><h3>{row[0]}</h3><p>{id==='fold'?row[3]:row[2]}</p></article>)}</div></section>;
}
function Poster(){
 const [ink,setInk]=useState(0),[word,setWord]=useState('SECOND PRINT');
 function exportPoster(){
  const escape=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 510"><rect width="720" height="510" fill="${contrasts[ink]}"/><circle cx="360" cy="200" r="145" fill="none" stroke="#221628" stroke-width="10"/><circle cx="360" cy="200" r="115" fill="#221628"/><text x="360" y="432" fill="#221628" font-family="sans-serif" font-weight="700" font-size="38" text-anchor="middle">${escape(word)}</text></svg>`;
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  const link=document.createElement('a');link.href=url;link.download='second-print-poster.svg';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 return <section className="demo-lab" id="explore"><h2>Pull a print</h2><label>Poster text <input value={word} maxLength={24} onChange={e=>setWord(e.target.value)}/></label><div className="demo-controls" role="group" aria-label="Ink">{['Acid','Blush','Sky'].map((o,i)=><button key={o} aria-pressed={ink===i} onClick={()=>setInk(i)}>{o}</button>)}</div><svg className="poster-output" viewBox="0 0 720 510" role="img" aria-label={'Poster preview: '+word}><rect width="720" height="510" fill={contrasts[ink]}/><circle cx="360" cy="200" r="145" fill="none" stroke="#221628" strokeWidth="10"/><circle cx="360" cy="200" r="115" fill="#221628"/><text x="360" y="432" fill="#221628" fontFamily="sans-serif" fontWeight="700" fontSize="38" textAnchor="middle">{word}</text></svg><button onClick={exportPoster}>Download print SVG</button></section>;
}
function SampleSet(){
 const [chosen,setChosen]=useState<string[]>([]);
 return <section className="demo-lab" id="explore"><h2>Build a sample set</h2><p>Explore the scent notes and choose any two. Nothing is charged or submitted.</p><div className="demo-results">{examples.still.map(([name,family,note])=><article key={name}><small>{family}</small><h3>{name}</h3><p>{note}</p><button aria-pressed={chosen.includes(name)} disabled={chosen.length===2&&!chosen.includes(name)} onClick={()=>setChosen(old=>old.includes(name)?old.filter(x=>x!==name):[...old,name])}>{chosen.includes(name)?'Remove':'Add to set'} <span className="demo-sr-only">{name}</span></button></article>)}</div><p role="status">{chosen.length===2?'Sample set ready: '+chosen.join(' + '):chosen.length+' of 2 selected'}</p></section>;
}
const headlines={khar:'Good things come in seasons.',joint:'Space, made deliberate.',ink:'Pull a louder print.',still:'For the hours in between.',fold:'Take the long way.'};
export default function Showcase({id,onBack}:{id:string;onBack:()=>void}){
 const sample=samples.find(s=>s.id===id);
 if(!sample) return <main id="showcase-main" className="gallery-page">
  <header><button className="quiet" onClick={onBack}>Back to Sitekind</button><span>THE SITEKIND SHOWCASE</span></header>
  <h1>Five ideas.<br/><em>Five real interactions.</em></h1><p>Original, hand-built examples for fictional businesses. Explore how each design serves a different task. They are not automatically generated or client work.</p>
  <ul>{samples.map((s,n)=><li key={s.id}><a href={href(s.id)}><div><small>0{n+1} / {s.sector}</small><h2>{s.name}</h2><p>{s.note}</p><strong>Open demo ↗</strong></div><Art id={s.id}/></a></li>)}</ul>
 </main>;
 const sid=sample.id;
 return <main id="showcase-main" className={'demo-page demo-'+sid}>
  <div className="demo-utility"><a href={galleryHref}>← All demos</a><span>Fictional business · Hand-built example</span></div>
  <header className="demo-hero"><div><p className="demo-wordmark">{sample.name}</p><h1>{headlines[sid]}</h1><p>{sample.tag}</p><a className="demo-link" href="#explore" onClick={e=>{e.preventDefault();const task=document.getElementById('explore');task?.setAttribute('tabindex','-1');task?.focus();task?.scrollIntoView()}}>{sample.note.replace(/\.$/,'')} ↓</a></div><Art id={sid}/></header>
  {sid==='ink'?<Poster/>:sid==='still'?<SampleSet/>:<SelectShowcase id={sid}/>}
  <footer><span>{sample.name} / Sitekind design demonstration</span><a href={galleryHref}>Explore another site</a></footer>
 </main>
}
