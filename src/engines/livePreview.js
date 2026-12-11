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
 const pages=options[mode]||options.service;
 const name=clean(data.name)&&data.name!=='Untitled project'?clean(data.name):facts.name||'Your brand';
 const offer=clean(data.offer)||statedOffer(idea)||facts.offer||'';
 const context={...data,industry,goal,name:name==='Your brand'?'':name,offer,pages:['Home','About','Products / Services','Contact'],contextualCopy:{}};
 const design=designPlan(context),local=planPage(context,'Home');
 const headline=offer?short(offer[0].toUpperCase()+offer.slice(1),100):idea?short(idea.replace(/^(?:I|We)\s+(?:want to build|need|am building)\s+/i,''),105):'Your next website starts here.';
 const sections={booking:['Services','Booking options','Contact'],shop:['Collection','Product details','Ordering'],portfolio:['Selected work','Approach','Get in touch'],learning:['Resources','Learning topics','Contact'],service:['What we do','Our approach','Get in touch']}[mode];
 return {idea,industry,goal,mode,name,offer,headline,pages,sections,design,action:local.cta,location:clean(data.location)||facts.location||'',hasIdea:!!idea};
}
