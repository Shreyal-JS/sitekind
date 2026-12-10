import {contextualMetadata} from './contextualCopy.js';
import {statedFacts,statedOffer} from './discovery.js';
// Deterministic copy composition; deliberately not an LLM or fact verification service.
const clean=v=>typeof v==='string'?v.trim().replace(/\s+/g,' ').slice(0,2000):'';
const sentence=v=>{const s=clean(v);return s?s.replace(/^./u,c=>c.toUpperCase()).replace(/[.!?]+$/,'')+'.':''};
const phrase=v=>clean(v).replace(/[.!?]+$/,'');
const compact=a=>a.filter(Boolean);
const short=(s,n)=>s.length<=n?s:s.slice(0,n-1).replace(/\s+\S*$/,'').trim()+'…';
const lowerFirst=s=>s&&s[0].toLowerCase()+s.slice(1);
const profiles={
 Agriculture:{noun:'produce',headline:'From the field to your business',action:'Discuss supply requirements',questions:['Which varieties are available?','What quantities can be supplied?','How are orders collected or delivered?'],visual:'Actual crops, harvests, packaging and growing environments'},
 Construction:{noun:'construction services',headline:'Plan your next project with clarity',action:'Discuss your project',questions:['Which types of projects are accepted?','How are quotations prepared?','What areas are served?'],visual:'Completed projects, site progress and workmanship details'},
 Healthcare:{noun:'healthcare services',headline:'Find the right care for your needs',action:'Request an appointment',questions:['Which services are available?','How are appointments arranged?','What should visitors bring?'],visual:'Actual facilities and approved team portraits; no identifiable patients without consent'},
 Retail:{noun:'products',headline:'Discover something that suits your needs',action:'Explore the collection',questions:['What products are available?','How do delivery and returns work?','Which payment methods are accepted?'],visual:'Accurate product photography, dimensions and detail views'},
 Education:{noun:'learning opportunities',headline:'Find your next step in learning',action:'Explore learning options',questions:['Which courses are offered?','What are the entry requirements?','How do learners enroll?'],visual:'Learning environments, materials and consented classroom photographs'},
 Technology:{noun:'technology services',headline:'Turn your requirements into practical solutions',action:'Discuss your requirements',questions:['Which problems can the service address?','What integrations are supported?','How does a project begin?'],visual:'Real product interfaces, diagrams and screenshots'},
 Hospitality:{noun:'hospitality services',headline:'Make your next visit worthwhile',action:'Explore your visit',questions:['What facilities are available?','How can guests book?','What are the cancellation policies?'],visual:'Actual spaces, facilities and local surroundings'},
 Other:{noun:'offerings',headline:'Explore what we do',action:'Get in touch',questions:['What is available?','How can visitors get started?','Where can visitors find more information?'],visual:'Authentic examples of the work, products or services'}
};
const ctas={'Sell products':'Explore available products','Get bookings':'Request booking details','Generate enquiries':'Discuss your requirements','Build credibility':'Explore our work','Educate visitors':'Explore the resources'};
function context(d){
 const facts=statedFacts(d.description), p=profiles[d.industry]||profiles.Other, suppliedName=clean(d.name),n=(suppliedName==='Untitled project'?'':suppliedName)||facts.name||'';
 const offer=phrase(d.offer)||statedOffer(d.description),audience=phrase(d.audience),location=phrase(d.location)||facts.location||'',access=phrase(d.access)||facts.access||'';
 const quoteAction=/^Request a quote (?:on WhatsApp|by email|by phone)$/i.test(access)?access:'';
 return {p,n,offer,audience,location,basedAt:location===facts.location,access,approach:clean(d.approach),proof:clean(d.proof),contact:clean(d.contact),description:clean(d.description),goal:d.goal,tone:d.tone,cta:d.goal==='Generate enquiries'&&quoteAction?quoteAction:d.goal==='Generate enquiries'&&/\brepairs?\b/i.test(offer)?'Request a repair estimate':ctas[d.goal]||p.action};
}
const block=(heading,...paragraphs)=>compact([heading,...paragraphs]).join('\n\n');
function compose(c,page){
 const {p,n,offer,audience,location,access,approach,proof,contact,goal,tone,cta}=c;
 const who=n||'Our team',thing=offer||p.noun;
 const specific=offer&&location&&access&&/^Request a quote /i.test(cta);
 const headline=specific?sentence(offer+' in '+location).replace(/\.$/,''):offer?(tone==='Formal and precise'?offer+' — '+(n||'Overview'):tone==='Friendly and casual'?'Let’s talk '+lowerFirst(offer):p.headline):p.headline;
 const repair=cta==='Request a repair estimate';
 const intro=repair?'Looking for '+lowerFirst(offer)+'? Tell us what needs attention so we can discuss the next step.':offer?(n?n+' offers '+lowerFirst(offer)+'.':sentence(offer)):'Explore our offerings and find out how to get started.';
 const audienceLine=audience?'If you are looking for information as '+(/^(?:a|an|the)\s/i.test(audience)?audience:'part of our '+lowerFirst(audience)+' audience')+', get in touch to discuss your requirements.':'';
 const area=location?(c.basedAt?'Based in ':'Service area: ')+location+'.':'';
 const contactLine=contact?'Contact: '+contact:'';
 const approachBlock=approach?block('Our approach',sentence(approach)):'';
 const proofBlock=proof?block('Experience and credentials',sentence(proof)):'';
 const supply=specific?'Tell us what you have in mind when you ask for a quote.':p===profiles.Agriculture&&offer?'Discuss crop varieties, quantities and availability before arranging supply.':goal==='Get bookings'?'Discuss availability and appointment arrangements before making a booking.':goal==='Sell products'?'Explore the available options and confirm order details before purchasing.':'Discuss your requirements, available options and next steps.';
 switch(page){
 case 'Home':return compact([block(headline,intro,specific?'':area),block('Explore '+lowerFirst(thing),supply,audienceLine),approachBlock,proofBlock,block(cta,contactLine)]).join('\n\n');
 case 'About':return compact([block(n?'About '+n:'About us',intro,area),audience?block('Who we serve',audienceLine):'',approachBlock,proofBlock,block('Find out more','Get in touch to discuss what you are looking for.',contactLine)]).join('\n\n');
 case 'Products / Services':return compact([block('Explore '+lowerFirst(thing),offer?intro:'Contact us to discuss available options.',supply),access?block('Getting started',sentence(access)):'',approachBlock,block(cta,contactLine)]).join('\n\n');
 case 'Contact':return compact([block(specific?cta:'Let’s discuss your requirements',n?'Get in touch with '+n+'.':'Get in touch to discuss your requirements.',offer?'Tell us what you need regarding '+lowerFirst(offer)+'.':'',area),contactLine,access?block('How to get started',sentence(access)):'']).join('\n\n');
 case 'FAQ':return compact([offer?block('What do you offer?',intro):'',location?block('Where do you operate?',area):'',access?block('How do I get started?',sentence(access)):'',contact?block('How can I contact you?',contactLine):'',approach?block('How do you work?',sentence(approach)):'']).join('\n\n')||'Questions and answers will be added once the relevant details are confirmed.';
 case 'Gallery':return block(n?'A closer look at '+n:'A closer look',offer?'Explore examples of '+lowerFirst(offer)+'.':'Explore examples of our work.');
 case 'Blog':return block('Resources and insights',offer?'Explore information about '+lowerFirst(offer)+'.':'Explore information about our work and offerings.');
 default:return block(page,intro,cta);
 }
}
export function planPage(d,page){
 const c=context(d),name=c.n||'',body=compose(c,page);
 const missing=[];
 const need=(key,label)=>{if(!clean(d[key]))missing.push({key,label})};
 if(!['Home','About','Products / Services','Contact','FAQ','Gallery','Blog'].includes(page)&&!clean(d.pageStructure?.[page]?.purpose))missing.push({key:'pagePurpose',label:'Confirm the purpose and content of this custom page'});
 if(!name)missing.push({key:'name',label:'Public business or project name'});
 if(['Home','About','Products / Services','FAQ'].includes(page)&&!c.offer)need('offer','Specific products or services');
 if(['Home','About'].includes(page))need('audience','Intended audience');
 if(page==='About'){need('approach','Business story or working approach');need('proof','Verified credentials, if applicable')}
 if(['Contact','Home'].includes(page))need('contact','Public contact channel');
 if(['Contact','Products / Services','FAQ'].includes(page))need('access','Confirmed ordering, booking or enquiry process');
 if(['Construction','Agriculture','Healthcare','Hospitality'].includes(d.industry)&&['Home','Contact'].includes(page))need('location','Service area');
 const title=short(compact([page==='Home'?(c.offer||name||'Home'):page,name&&!(page==='Home'&&!c.offer)?name:'']).join(' | '),60);
 const description=short(compact([name?name+(c.offer?' offers '+lowerFirst(c.offer):'')+'.':'',c.location?(c.basedAt?'Based in ':'Service area: ')+c.location+'.':'',page==='Contact'?'Find contact and enquiry information.':c.cta+'.']).join(' '),155);
 const topics=page==='Blog'?[c.offer?'A guide to '+lowerFirst(c.offer):'An introduction to our offerings',...c.p.questions]:page==='FAQ'?c.p.questions:[];
 const media=page==='Contact'?'Actual location or service-area illustration, if appropriate':page==='About'?'Approved photographs of the real team or workplace':c.p.visual;
 const contextual=contextualMetadata(d,page);
 return {page,body,seo:contextual?{...contextual.page.seo,keywords:contextual.page.seo.keywords.join(', ')}:{title,description,keywords:compact([c.offer,c.location,clean(d.keywords),d.industry==='Other'?clean(d.industryOther):clean(d.industry)]).join(', ')},missing,topics,media,cta:c.cta};
}
export function generateDrafts(d){return Object.fromEntries((d.pages||[]).map(p=>[p,planPage(d,p).body]))}
export function contentReport(d,kit){return (d.pages||[]).map(p=>{const plan=planPage(d,p);return {...plan,body:typeof kit[p]==='string'?kit[p]:plan.body}})}
export function auditCopy(copy,d){const text=String(copy||''),facts=[d.description,d.offer,d.approach,d.proof,d.access,d.contact,d.location].map(clean).join(' ').toLowerCase();const flags=[];for(const match of text.matchAll(/\b(?:\d+(?:\.\d+)?\s*(?:%|years?|customers?|clients?|projects?)|(?:iso|fssai|organic)\s+certified|guaranteed|number one|award[- ]winning|best in (?:india|the world))\b/gi)){if(!facts.includes(match[0].toLowerCase()))flags.push('Review unsupported claim: '+match[0])}if(/\[(?:add|insert|placeholder|todo)\b/i.test(text))flags.push('Remove editorial placeholders before publishing.');return [...new Set(flags)]}
export function replaceDraft(kit,page,copy){return {...kit,[page]:copy}}
