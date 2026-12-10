import {useEffect,useRef} from 'react';
import {Artwork} from './Artwork';
import {Demo} from './Demos';
import {exampleHref,examples,showcaseHref} from './examples';
import './showcase.css';

const portfolioHref=showcaseHref+'/anscons';
const source='https://github.com/Shreyal-JS/ANSCONS';
const work=[['01','Project folio','A drafting-table portfolio with project dossiers, architectural diagrams and an as-built comparison.'],['02','Parametric estimator','A vernier-caliper control adjusts the brief and recalculates its indicative quantities and estimate.'],['03','Technical approach','A multi-page static frontend built with HTML, CSS, SVG and vanilla JavaScript modules.']];
export default function Showcase({route,onApply}:{route:string;onApply:(style:string)=>void}) {
 const main=useRef<HTMLElement>(null);
 useEffect(()=>{ window.scrollTo(0,0); main.current?.focus({preventScroll:true}); },[route]);
 const selected=examples.find(m=>exampleHref(m.id)===route);
 const portfolio=route===portfolioHref;
 const gallery=route===showcaseHref;
 const pageTitle=selected?.name??(portfolio?'ANSCONS case study':'Sitekind showcase');
 useEffect(()=>{const title=document.title;document.title=pageTitle+' · Sitekind';return()=>{document.title=title}},[pageTitle]);
 return <div className={`sk4 ${selected?'sk4-'+selected.id:''}`}>
   <a className="skip-link" href="#showcase-main" onClick={e=>{e.preventDefault();main.current?.focus()}}>Skip to showcase content</a><header className="sk4-nav"><a href={showcaseHref}>Sitekind <span>/ Showcase</span></a><a href="#/overview">Back to workspace <span aria-hidden="true">↗</span></a></header>
   <main id="showcase-main" className="sk4-main" ref={main} tabIndex={-1}>
   {gallery?<><section className="sk4-intro"><div><p className="sk4-kicker">DESIGN SHOWCASE · 01—05</p><h1>Good design<br/>does something.</h1></div><p>Try five working examples, from a seasonal produce catalogue to a print studio with its own press. Each is a fictional concept, not an AI-generated site or client project.</p></section>
   <div className="sk4-gallery">{examples.map((m,i)=><a key={m.id} href={exampleHref(m.id)} className="sk4-tile"><Artwork id={m.id}/><div><p className="sk4-kicker">0{i+1} / {m.sector}</p><h2>{m.name} <span aria-hidden="true">↗</span></h2><p>{m.tag}</p><strong>{m.task}</strong></div></a>)}</div>
   <section className="sk4-portfolio-banner" aria-labelledby="portfolio-heading"><div><p className="sk4-kicker">REAL PROJECT / SEPARATE FROM THE DEMOS</p><h2 id="portfolio-heading">ANSCONS</h2><p>A construction and interiors portfolio with a working parametric estimator.</p></div><a className="sk4-action" href={portfolioHref}>Read the case study <span aria-hidden="true">↗</span></a></section></>:null}
   {selected?<><a href={showcaseHref} className="sk4-back">← All examples</a><section className="sk4-hero"><div><p className="sk4-kicker">{selected.name} / {selected.sector}</p><h1>{selected.title}</h1><p>{selected.tag}</p><span className="sk4-label">Fictional concept · Hand-built demo</span></div><Artwork id={selected.id}/></section>
   <section className="sk4-interaction" aria-label={selected.task}><Demo key={selected.id} example={selected}/></section>
   <section className="sk4-recipe"><div><p className="sk4-kicker">BEHIND THE DEMO</p><h2>{selected.style}</h2><p>{selected.rationale}</p><div className="sk4-colours" role="group" aria-label="Demo colour palette">{selected.palette.map(color=><span key={color}><i style={{background:color}} aria-hidden="true"/>{color}</span>)}</div></div><div><dl><dt>Typography</dt><dd>{selected.type}</dd><dt>Good fit for</dt><dd>{selected.industries}</dd><dt>Page skeleton</dt><dd>{selected.skeleton}</dd></dl><button onClick={()=>onApply(selected.style)}>Use this design direction</button><p className="sk4-note">Sets the style preference in your local project. It won’t copy this demo or overwrite your content.</p></div></section></>:null}
   {portfolio?<><a href={showcaseHref} className="sk4-back">← Back to showcase</a><section className="sk4-hero sk4-case"><div><p className="sk4-kicker">DEVELOPER PORTFOLIO / CONSTRUCTION &amp; INTERIORS</p><h1>ANSCONS.</h1><p>Shreyal’s construction-company website, designed around the feel of an architect’s drafting desk.</p><a className="sk4-action" href={source}>View source on GitHub <span aria-hidden="true">↗</span></a></div><Artwork id="datum-works"/></section><p className="sk4-note">Illustration for this case study, not a project screenshot.</p>
   <section className="sk4-interaction"><div className="sk4-toolbar"><h2>Inside the build</h2></div><div className="sk4-rows">{work.map(([n,name,detail])=><article key={n}><div><small>{n}</small><h3>{name}</h3><p>{detail}</p></div></article>)}</div><p className="sk4-output">The estimator uses example inputs and rates. It is not a quote for construction services.</p></section>
   <section className="sk4-portfolio-banner"><div><h2>Have a project in mind?</h2><p>Plan a site, or scope a particular feature in Sitekind.</p></div><a className="sk4-action" href="#/overview">Start with your idea <span aria-hidden="true">↗</span></a></section></>:null}
   {!gallery&&!selected&&!portfolio?<section className="sk4-intro"><div><h1>Example not found.</h1><a className="sk4-action" href={showcaseHref}>Back to all examples</a></div></section>:null}
   </main>
   <div className="sk4-end"><a href={showcaseHref}>Design showcase</a><a href="#/overview">Sitekind workspace</a><a href="#/privacy">Privacy</a><a href="#/terms">Terms</a><a href="#/feedback">Feedback</a></div>
 </div>;
}
