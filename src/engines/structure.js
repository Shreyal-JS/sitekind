// Page names are stable keys for the existing project schema.
export function validPageName(v){return typeof v==='string'&&v===v.trim()&&v.length>0&&v.length<=64&&/^[\p{L}\p{N}][\p{L}\p{N} &/().'_-]*$/u.test(v)&&!Object.hasOwn(Object.prototype,v)&&!['__proto__','prototype'].includes(v)}
export function pageNames(list){if(!Array.isArray(list))return [];const seen=new Set();return list.filter(p=>{if(!validPageName(p)||seen.has(p.toLowerCase()))return false;seen.add(p.toLowerCase());return true}).slice(0,60)}
export function slugFor(v){return String(v).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,64)||'page'}
const navTypes=['Primary','Footer','Hidden'];
/** @returns {Record<string, {parent:string,slug:string,nav:'Primary'|'Footer'|'Hidden',purpose:string}>} */
export function normalizeStructure(d){
 const names=pageNames(d.pages),root=names.includes('Home')?'Home':names[0],raw=d.pageStructure&&typeof d.pageStructure==='object'?d.pageStructure:{},nodes={};
 for(const p of names){const v=Object.hasOwn(raw,p)?raw[p]:null,slug=typeof v?.slug==='string'&&/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(v.slug)&&v.slug.length<=64?v.slug:slugFor(p);nodes[p]={parent:p===root?'':names.includes(v?.parent)&&v.parent!==p?v.parent:root,slug:p===root?'':slug,nav:p===root?'Primary':navTypes.includes(v?.nav)?v.nav:'Primary',purpose:typeof v?.purpose==='string'?v.purpose.slice(0,500):''}}
 for(const p of names){let current=p;const seen=new Set();while(current){if(seen.has(current)){nodes[p].parent=p===root?'':root;break}seen.add(current);current=nodes[current]?.parent||''}}
 return nodes
}
export function allowedParents(d,page){const nodes=normalizeStructure(d),root=d.pages.includes('Home')?'Home':d.pages[0];if(page===root)return [];return pageNames(d.pages).filter(p=>{let n=p;while(n){if(n===page)return false;n=nodes[n]?.parent||''}return true})}
export function changeParent(d,page,parent){const nodes=normalizeStructure(d);if(!allowedParents(d,page).includes(parent))return nodes;return {...nodes,[page]:{...nodes[page],parent}}}
export function pagePath(nodes,p){const parts=[],seen=new Set();let n=p;while(n&&nodes[n]&&!seen.has(n)){seen.add(n);if(nodes[n].slug)parts.unshift(nodes[n].slug);n=nodes[n].parent}return '/'+parts.join('/')}
export function suggestPages(d){const selected=new Set(d.selectedFeatures||[]),r=new Map();const add=(name,reason)=>{if(!d.pages.some(p=>p.toLowerCase()===name.toLowerCase()))r.set(name,{name,reason})};
 if(d.goal==='Sell products'||selected.has('Cart and checkout')){add('Shop','Browse products and categories.');if(selected.has('Cart and checkout'))add('Checkout','Complete the selected purchase workflow.')}
 if(d.goal==='Get bookings'||selected.has('Booking / scheduling')||selected.has('Appointment booking'))add('Booking','Let visitors review booking options.');
 if(selected.has('Customer dashboard'))add('Account','Plan the selected private customer area.');
 if(selected.has('Authentication'))add('Sign in','Provide an entry point to selected account functionality.');
 if(d.industry==='Construction'||d.goal==='Build credibility')add('Projects','Show verified examples of work.');
 if(d.industry==='Agriculture')add('Availability','Explain seasonal availability without inventing stock.');
 if(d.industry==='Education')add('Courses','Organize learning options.');
 if(!d.pages.includes('Contact')&&d.goal==='Generate enquiries')add('Contact','Provide a clear enquiry destination.');
 if(selected.has('Advanced forms')||selected.has('Authentication')||selected.has('Payment integration'))add('Privacy','Plan a privacy notice appropriate to the actual data processing.');
 return [...r.values()]
}
export function structureReport(d){const nodes=normalizeStructure(d),paths=new Map(),warnings=[];const pages=pageNames(d.pages).map(name=>{const n=nodes[name],path=pagePath(nodes,name);if(paths.has(path))warnings.push('Duplicate route '+path+' — '+paths.get(path)+' and '+name);else paths.set(path,name);if(n.nav==='Hidden'&&n.parent)warnings.push(name+' is not in navigation; plan a deliberate access link.');return {name,...n,path}});if(!pages.some(p=>p.nav==='Primary'))warnings.push('No primary navigation pages.');for(const a of d.savedAssets||[])if(a.page&&!nodes[a.page])warnings.push('Asset needs a new intended page: '+a.title);return {pages,warnings,primary:pages.filter(p=>p.nav==='Primary').map(p=>p.name),footer:pages.filter(p=>p.nav==='Footer').map(p=>p.name)}}
export function recommendedBlocks(d,p){
 const feature=new Set(d.selectedFeatures||[]);const booking=d.goal==='Get bookings'||feature.has('Booking / scheduling')||feature.has('Appointment booking');const shop=d.goal==='Sell products'||feature.has('Cart and checkout');
 if(p==='Home')return [['Hero','Introduce the business and main visitor action','split'],[shop?'Product highlights':'Offerings','Present the main products or services','grid'],...(booking?[['Booking overview','Explain the confirmed reservation process','list']]:[]),...(d.approach?[['Approach','Explain the supplied working approach','text']]:[]),...(d.proof?[['Proof','Present only supplied credentials','grid']]:[]),['Conversion',booking?'Request booking details':shop?'Explore the collection':'Make an enquiry','cta']];
 if(p==='Booking')return [['Introduction','Explain booking options and policies','text'],['Availability','Plan time selection or request form; no live functionality','list'],['Confirmation','Explain the next step','cta']];
 if(p==='Shop')return [['Introduction','Introduce product categories','split'],['Product grid','Browse products and details','grid'],['Next step','Link to confirmed purchase or enquiry process','cta']];
 if(p==='Checkout')return [['Order summary','Review selected products and total','list'],['Order details','Plan delivery, contact and payment fields','text'],['Review order','Confirm final action and error handling','cta']];
 if(p==='Account'||p==='Sign in')return [['Account access','Plan authentication and recovery','text'],['Private workspace','Define permissions and visible information','list'],['Support','Provide account assistance','cta']];
 if(p==='Privacy')return [['Privacy overview','Describe actual data collection and purposes','text'],['Data rights and retention','Confirm policy details with qualified review','list'],['Contact','Provide appropriate privacy contact channel','text']];
 return null
}
export function moveItem(list,from,to){if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=list.length||to>=list.length)return list;const a=[...list];const [item]=a.splice(from,1);a.splice(to,0,item);return a}
