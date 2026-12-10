import {useState} from 'react';
import type { Example } from './examples';

function useSet(limit:number) {
 const [items,setItems]=useState<string[]>([]);
 return {items,toggle:(name:string)=>setItems(old=>old.includes(name)?old.filter(item=>item!==name):old.length<limit?[...old,name]:old)};
}
const crops=[
 {name:'Red rice',season:'Monsoon',detail:'Whole grain with a firm bite, suitable for milling or bulk dry storage.'},
 {name:'Pigeon pea',season:'Monsoon',detail:'A staple pulse for bulk kitchens and local mills.'},
 {name:'Pearl millet',season:'Dry season',detail:'Pairs well with dry storage and small-batch flour milling.'},
 {name:'White sesame',season:'Dry season',detail:'An oilseed suited to pressing and bakery supply.'},
];
function Pantry() {
 const [season,setSeason]=useState('All seasons');
 const {items,toggle}=useSet(crops.length);
 return <><div className="sk4-toolbar"><h2>Harvest catalogue</h2><label>Harvest season<select value={season} onChange={e=>setSeason(e.target.value)}>{['All seasons','Monsoon','Dry season'].map(s=><option key={s}>{s}</option>)}</select></label></div>
 <div className="sk4-rows">{crops.filter(c=>season==='All seasons'||c.season===season).map(c=><article key={c.name}><div><small>{c.season}</small><h3>{c.name}</h3><p>{c.detail}</p></div><button aria-pressed={items.includes(c.name)} onClick={()=>toggle(c.name)}>{items.includes(c.name)?'Remove':'Shortlist'} {c.name}</button></article>)}</div>
 <p className="sk4-output" role="status">Sourcing shortlist: {items.length?items.join(', '):'empty'}. Demo only; nothing is sent.</p></>;
}
const buildings=[
 {name:'Courtyard House',type:'Housing',size:'120 m²',plan:'Two rooms frame a shaded courtyard and a shared outdoor dining space.',section:'High openings vent the warm air above the low courtyard roof.',span:104},
 {name:'Stepwell Rooms',type:'Culture',size:'260 m²',plan:'A series of stepped platforms separates the reading room from the performance space.',section:'The main floor sits below street level, with light brought in from above.',span:165},
 {name:'East Workshop',type:'Workplace',size:'180 m²',plan:'A repeatable timber bay organises benches down both sides of one service spine.',section:'A north-facing clerestory brings diffuse light to the workbenches.',span:136},
];
function Datum() {
 const [project,setProject]=useState(0),[drawing,setDrawing]=useState<'plan'|'section'>('plan');
 const b=buildings[project];
 return <><div className="sk4-toolbar"><h2>Drawing archive</h2><label>Project<select value={project} onChange={e=>setProject(Number(e.target.value))}>{buildings.map((item,i)=><option key={item.name} value={i}>{item.name}</option>)}</select></label></div>
 <div className="sk4-control-row">{(['plan','section'] as const).map(d=><button aria-pressed={drawing===d} key={d} onClick={()=>setDrawing(d)}>{d==='plan'?'Plan':'Section'}</button>)}</div>
 <article className="sk4-drawing"><svg viewBox="0 0 300 140" role="img" aria-label={`${b.name} conceptual ${drawing}`}><g fill="none" stroke="currentColor" strokeWidth="3">{drawing==='plan'?<><rect x="35" y="20" width={b.span+85} height="100"/><rect x="73" y="48" width={b.span-12} height="43"/><path d="M35 68h38m-18-48v26m-8 74v-28"/></>:<><path d={`M30 109V70l57-44 ${b.span} 31 60 28v24ZM30 109h250M87 26v83m${b.span} -52v52`}/><path strokeDasharray="4 4" d="M25 86h253"/></>}</g></svg><div><small>{b.type} · {b.size}</small><h3>{b.name}</h3><p>{b[drawing]}</p></div></article></>;
}
const inks={Acid:'#eaff5f',Orchid:'#faabdf',Glacier:'#b6d7ff'};
function Press() {
 const [ink,setInk]=useState<keyof typeof inks>('Acid'),[repeat,setRepeat]=useState(9);
 const title='OVERPRINT'; const loops=Array.from({length:repeat},(_,i)=>i*180/repeat);
 function save() {
  const art=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 420"><rect width="540" height="420" fill="${inks[ink]}"/><g transform="translate(270 190)" fill="none" stroke="#21182b" stroke-width="5">${loops.map(a=>`<ellipse rx="155" ry="67" transform="rotate(${a})"/>`).join('')}</g><text x="270" y="382" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="32" fill="#21182b">${title}</text></svg>`;
  const url=URL.createObjectURL(new Blob([art],{type:'image/svg+xml'})); const link=document.createElement('a');link.href=url;link.download='overprint-poster.svg';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <><div className="sk4-toolbar"><h2>Print a proof</h2><button onClick={save}>Download poster SVG</button></div><div className="sk4-press"><svg viewBox="0 0 540 420" role="img" aria-label={`Poster proof in ${ink} with ${repeat} passes`}><rect width="540" height="420" fill={inks[ink]}/><g transform="translate(270 190)" fill="none" stroke="#21182b" strokeWidth="5">{loops.map(a=><ellipse key={a} rx="155" ry="67" transform={`rotate(${a})`}/>)}</g><text x="270" y="382" textAnchor="middle" fontFamily="sans-serif" fontWeight="bold" fontSize="32" fill="#21182b">{title}</text></svg><div><label>Spot colour<select value={ink} onChange={e=>setInk(e.target.value as keyof typeof inks)}>{Object.keys(inks).map(c=><option key={c}>{c}</option>)}</select></label><label>Press passes: {repeat}<input aria-label="Press passes" type="range" min="3" max="16" value={repeat} onChange={e=>setRepeat(Number(e.target.value))}/></label></div></div></>;
}
const scents=[
 {name:'Rain on Stone',family:'Mineral',top:'Petrichor · juniper',dry:'Vetiver · cedar'},
 {name:'Late Fig',family:'Green',top:'Fig leaf · lemon peel',dry:'Black tea · oak'},
 {name:'Amber Lamp',family:'Warm',top:'Clove · orange rind',dry:'Labdanum · vanilla'},
];
function Vesper() {
 const {items,toggle}=useSet(2);
 return <><div className="sk4-toolbar"><h2>The evening collection</h2><span>Discovery set · choose up to two</span></div><div className="sk4-rows">{scents.map(s=><article key={s.name}><div><small>{s.family}</small><h3>{s.name}</h3><details><summary>Read scent notes for {s.name}</summary><p>Opening: {s.top}<br/>After an hour: {s.dry}</p></details></div><button disabled={items.length===2&&!items.includes(s.name)} aria-pressed={items.includes(s.name)} onClick={()=>toggle(s.name)}>{items.includes(s.name)?'Remove':'Add'} {s.name}</button></article>)}</div><p className="sk4-output" role="status">Discovery set ({items.length}/2): {items.join(', ')||'empty'}. No checkout or payment.</p></>;
}
const routes=[
 {name:'Cedar Loop',hours:2,difficulty:'Easy',distance:'4 km',itinerary:'North gate → cedar grove → river footbridge → north gate.'},
 {name:'Slate Ridge',hours:4,difficulty:'Moderate',distance:'8 km',itinerary:'Valley shelter → slate steps → ridge lookout → valley shelter.'},
 {name:'High Tarn Circuit',hours:6,difficulty:'Moderate',distance:'13 km',itinerary:'Trailhead → west saddle → tarn → high pasture → trailhead.'},
];
function Waymark() {
 const [hours,setHours]=useState(6),[difficulty,setDifficulty]=useState('Any difficulty');
 const shown=routes.filter(r=>r.hours<=hours&&(difficulty==='Any difficulty'||r.difficulty===difficulty));
 return <><div className="sk4-toolbar"><h2>Find a walk</h2><div className="sk4-control-row"><label>Time available<select value={hours} onChange={e=>setHours(Number(e.target.value))}>{[2,4,6].map(h=><option key={h} value={h}>Up to {h} hours</option>)}</select></label><label>Difficulty<select value={difficulty} onChange={e=>setDifficulty(e.target.value)}>{['Any difficulty','Easy','Moderate'].map(d=><option key={d}>{d}</option>)}</select></label></div></div><p role="status">{shown.length?shown.length+' matching '+(shown.length===1?'route':'routes'):'No routes match. Try more time or a different difficulty.'}</p><div className="sk4-rows">{shown.map(r=><article key={r.name}><div><small>{r.hours} hours · {r.distance} · {r.difficulty}</small><h3>{r.name}</h3><details><summary>View {r.name} itinerary</summary><p>{r.itinerary}</p></details></div></article>)}</div><p className="sk4-output">Fictional routes. Not navigation advice.</p></>;
}
const demos={'monsoon-pantry':Pantry,'datum-works':Datum,overprint:Press,vesper:Vesper,waymark:Waymark};
export function Demo({example}:{example:Example}) {
 const Component=demos[example.id];
 return <Component/>;
}
