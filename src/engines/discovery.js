// Local evidence matching; no inference becomes a verified business fact.
const sectors=[
 ['Agriculture',/\b(?:farm(?:er|ing|s)?|rice|wheat|crops?|agriculture|harvest|growers?|dairy|orchard)\b/i],
 ['Construction',/\b(?:construction|contractors?|civil engineering|architecture|renovation|interior design|builders?)\b/i],
 ['Healthcare',/\b(?:clinics?|hospitals?|dentists?|doctors?|healthcare|physiotherapy|medical)\b/i],
 ['Retail',/\b(?:retail|e-?commerce|online store|shops?|boutique|clothing|merchandise)\b/i],
 ['Education',/\b(?:schools?|tuition|tutors?|academy|courses?|education|training institute)\b/i],
 ['Technology',/\b(?:saas|software|web app|technology|developers?|programming|it services)\b/i],
 ['Hospitality',/\b(?:hotels?|resorts?|restaurants?|caf[eé]s?|homestay|hospitality)\b/i]];
const goals=[
 ['Sell products',/\b(?:online store|checkout|e-?commerce|buy online|online orders?|sell online)\b/i],
 ['Get bookings',/\b(?:bookings?|appointments?|reservations?)\b/i],
 ['Generate enquiries',/\b(?:leads?|enquir(?:y|ies)|inquir(?:y|ies)|wholesalers?|quotations?|rfq|new clients|bulk orders?|repair requests?|service requests?)\b/i],
 ['Build credibility',/\b(?:portfolio|showcase|credibility|case studies)\b/i],
 ['Educate visitors',/\b(?:educate|inform|tutorials?|learning resources)\b/i]];
function match(text,rules){const m=rules.flatMap(([value,re])=>{const hit=text.match(re);return hit?[{value,evidence:hit[0]}]:[]});return m.length===1?m[0]:null}
export function analyzeIdea(input){const text=String(input||'').trim().slice(0,5000);const a=text.match(/\b(?:wholesalers?|retailers?|distributors?|students?|patients?|homeowners?|business owners?|tourists?|job seekers?|recruiters?)\b/i);return {industry:match(text,sectors),goal:match(text,goals),audience:a?{value:a[0],evidence:a[0]}:null}}
export function suggestions(data){return Object.entries(analyzeIdea(data.description)).flatMap(([key,m])=>{if(!m||data['dismiss_'+key]===m.value||data['confirmed_'+key]||data[key+'Other']||data[key]===m.value)return [];if(key==='industry'&&data[key]&&data[key]!=='Other')return [];if(key==='goal'&&data[key]&&data[key]!=='Generate enquiries')return [];if(key==='audience'&&data[key])return [];return [{key,...m}]})}
const present=v=>typeof v==='string'&&v.trim().length>0;
// Use only explicit service language for the first draft, not guessed business facts.
export function explicitService(input) {
 const brief=String(input||'').trim().slice(0,5000);
 const short=brief.match(/^((?:[\p{L}][\p{L}\p{N}'-]*\s+){1,4}repairs?)(?=\s*[.;,!?]|$)/iu);
 if(short)return short[1];
 const clause=brief.match(/^(?:we|I)\s+(repair|restore|install|maintain|design|build|clean)\s+(.{2,65}?)(?=\s+and\s+(?:I |we )?(?:want|need|would like)\b|[.;,!?]|$)/iu);
 if(!clause)return '';
 const actions={repair:'repair',restore:'restoration',install:'installation',maintain:'maintenance',design:'design',build:'building',clean:'cleaning'};
 const action=clause[1].toLowerCase(),object=clause[2].trim();
 return (action==='repair'?object.replace(/\b(boats|bikes|cars|phones)\b/gi,m=>m.slice(0,-1)):object)+' '+actions[action];
}
export function nextQuestion(d){if(suggestions(d).length)return null;const i=d.industry,g=d.goal,service=explicitService(d.description);const q=[
{key:'access',when:!!service&&!present(d.access)&&g==='Generate enquiries',title:'How should customers send a request?',options:['Enquiry form','Call or message'],help:'The draft is ready to review even if you skip this.'},
{key:'offer',when:!present(d.offer)&&!service,title:/^rice[.!]?$/i.test(String(d.description||'').trim())?'Do you grow rice, sell it, or offer something else?':i==='Agriculture'?'What do you grow or supply?':g==='Sell products'?'What products will visitors be able to buy?':'What is the main service or offering?',options:i==='Agriculture'?['Rice','Vegetables','Fruits','Mixed crops']:[],help:'One short answer is enough.'},
{key:'audience',when:!present(d.audience),title:'Who should this website reach?',options:['Individuals','Businesses','Local customers'],help:'Choose a group or use your own words.'},
{key:'access',when:!present(d.access)&&g==='Get bookings',title:'How should visitors book?',options:['Call or message','Enquiry form','Online appointment booking'],help:'This helps plan the booking workflow.'},
{key:'access',when:!present(d.access)&&g==='Sell products',title:'How will customers receive their orders?',options:['Local delivery','Shipping','Pickup','Digital delivery'],help:'This helps plan checkout and delivery.'},
{key:'location',when:!present(d.location)&&['Agriculture','Construction','Healthcare','Hospitality'].includes(i),title:'Where do you operate?',options:[],help:'City, region or service area; skip if undecided.'},
{key:'name',when:!present(d.name)||d.name==='Untitled project',title:'What should we call this project?',options:[],help:'A working name is fine.'}];return q.find(x=>x.when&&!d['skip_'+x.key])||null}
export function initialContext(d){return {...d,name:present(d.name)?d.name.trim():'Untitled project'}}
