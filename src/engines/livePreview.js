import {analyzeIdea,statedFacts,statedOffer} from './discovery.js';
import {designPlan} from './design.js';
import {planPage} from './content.js';
const clean=v=>typeof v==='string'?v.trim().replace(/\s+/g,' '):'';
const short=(v,n)=>v.length>n?v.slice(0,n-1).trimEnd()+'…':v;
const types=[
 ['Healthcare',/\b(?:clinic|dentist|physio|doctor|healthcare|therapy|patient)\w*\b/i],
 ['Agriculture',/\b(?:farm|honey|apiary|harvest|crop|produce|orchard)\w*\b/i],
 ['Construction',/\b(?:construction|architecture|architect|interior|renovation|contractor)\w*\b/i],
 ['Education',/\b(?:course|school|tutor|academy|class|training|teach)\w*\b/i],
 ['Hospitality',/\b(?:restaurant|hotel|cafe|coffee shop|resort|homestay|bakery)\w*\b/i],
 ['Retail',/\b(?:shop|store|ecommerce|e-commerce|boutique|jewellery|clothing|sell)\w*\b/i],
 ['Technology',/\b(?:software|saas|developer|app|technology)\w*\b/i]
];
export function livePreview(data){
 const idea=clean(data.description).slice(0,5000),matches=analyzeIdea(idea),facts=statedFacts(idea);
 const industry=data.confirmed_industry&&data.industry!=='Other'?data.industry:matches.industry?.value||types.find(([,re])=>re.test(idea))?.[0]||'Other';
 const noGoal=/\b(?:no|without|not offering)\s+(?:online\s+)?(?:booking|payments|checkout)\b/i;
 const goal=data.confirmed_goal?data.goal:!noGoal.test(idea)&&/\b(?:book|appointment|reservation|schedule)\w*\b/i.test(idea)?'Get bookings':/\b(?:portfolio|showcase|case studies)\b/i.test(idea)?'Build credibility':/\b(?:store|checkout|e-?commerce|buy online|sell|shop)\b/i.test(idea)?'Sell products':matches.goal?.value||'Generate enquiries';
 const mode=goal==='Get bookings'?'booking':goal==='Sell products'?'shop':goal==='Build credibility'?'portfolio':goal==='Educate visitors'?'learning':'service';
 const options={booking:['Home','Services','Booking','Contact'],shop:['Home','Collection','About','Contact'],portfolio:['Home','Projects','About','Contact'],learning:['Home','Resources','About','Contact'],service:['Home','Services','About','Contact']};
 const pages=[...(options[mode]||options.service)];
 const extras=[['Gallery',/\b(?:gallery|photo gallery|photographs)\b/i],['Blog',/\b(?:blog|articles|news updates)\b/i],['FAQ',/\b(?:faq|frequently asked questions)\b/i],['Pricing',/\b(?:pricing|price list|pricing plans)\b/i],['Account',/\b(?:customer accounts?|member portal|login|sign in)\b/i],['Menu',/\b(?:menu|food menu)\b/i]];
 for(const [label,re] of extras){const hit=idea.match(re);if(hit&&!/\b(?:no|without|remove|don't need|do not need)\s+(?:an?\s+|the\s+)?$/i.test(idea.slice(Math.max(0,hit.index-40),hit.index))&&!pages.includes(label))pages.splice(pages.length-1,0,label)}
 const name=clean(data.name)&&data.name!=='Untitled project'?clean(data.name):facts.name||'Your brand';
 const offer=clean(data.offer)||statedOffer(idea)||facts.offer||'';
 const context={...data,industry,goal,name:name==='Your brand'?'':name,offer,pages:['Home','About','Products / Services','Contact'],contextualCopy:{}};
 const design=designPlan(context),local=planPage(context,'Home');
 const headline=offer?short(offer[0].toUpperCase()+offer.slice(1),100):idea?short(idea.replace(/^(?:I|We)\s+(?:want to build|need|am building)\s+/i,''),105):'Your next website starts here.';
 const sections={booking:['Services','Booking options','Contact'],shop:['Collection','Product details','Ordering'],portfolio:['Selected work','Approach','Get in touch'],learning:['Resources','Learning topics','Contact'],service:['What we do','Our approach','Get in touch']}[mode];
 const additions=pages.filter(p=>!options[mode].includes(p));
 const sectionText={Services:'Explore the services described in your idea.', 'Booking options':'Choose a time or send a booking request.',Contact:'Provide a clear contact route.',Collection:offer?short(offer,80):'Group the products you plan to sell.','Product details':'Present details and product photography.',Ordering:'Outline the ordering process.','Selected work':'Show examples of your work.','Approach':'Explain your process.','Get in touch':'Make the next step clear.',Resources:'Organize helpful reading and resources.','Learning topics':'Introduce the topics you cover.','What we do':offer?short(offer,80):'Introduce your main offering.','Our approach':'Explain how your business works.',Gallery:'Show relevant visual examples.',Blog:'Share helpful articles and updates.',FAQ:'Answer common visitor questions.',Pricing:'Present confirmed prices or request a quote.',Account:'Plan account access and recovery.',Menu:'Organize available menu items.'};
 const sectionDetails=[...sections,...additions].map(title=>({title,text:sectionText[title]||'Define this section using your confirmed information.'}));
 return {sectionDetails,additions,idea,industry,goal,mode,name,offer,headline,pages,sections,design,action:local.cta,location:clean(data.location)||facts.location||'',hasIdea:!!idea};
}
