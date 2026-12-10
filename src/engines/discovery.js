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
 ['Generate enquiries',/\b(?:leads?|enquir(?:y|ies)|inquir(?:y|ies)|wholesalers?|quotes?|quotations?|rfq|new clients|bulk orders?)\b/i],
 ['Build credibility',/\b(?:portfolio|showcase|credibility|case studies)\b/i],
 ['Educate visitors',/\b(?:educate|inform|tutorials?|learning resources)\b/i]];
function match(text,rules){const m=rules.flatMap(([value,re])=>{const hit=text.match(re);return hit?[{value,evidence:hit[0]}]:[]});return m.length===1?m[0]:null}
export function analyzeIdea(input){const text=String(input||'').trim().slice(0,5000);const a=text.match(/\b(?:wholesalers?|retailers?|distributors?|students?|patients?|homeowners?|business owners?|tourists?|job seekers?|recruiters?)\b/i);return {industry:match(text,sectors),goal:match(text,goals),audience:a?{value:a[0],evidence:a[0]}:null}}
export function suggestions(data){return Object.entries(analyzeIdea(data.description)).flatMap(([key,m])=>{if(!m||data['dismiss_'+key]===m.value||data['confirmed_'+key]||data[key+'Other']||data[key]===m.value)return [];if(key==='industry'&&data[key]&&data[key]!=='Other')return [];if(key==='goal'&&data[key]&&data[key]!=='Generate enquiries')return [];if(key==='audience'&&data[key])return [];return [{key,...m}]})}
const present=v=>typeof v==='string'&&v.trim().length>0;
// Extract explicitly stated offers only; this is not a classifier for ambiguous briefs.
const explicitEntity=/^(?:I|We|i|we)\s+(?:run|own|operate)\s+([\p{Lu}][\p{L}\p{N} &’'-]{1,69}?)(?:\s+in\s+([\p{Lu}][\p{L}\p{N} ’'-]{1,54}?))?(?=\s*(?:[,.;!?]|$))/u;
const vagueEntity=/^(?:A|An|The|Some|Our|My|New|Business|Company|Shop|Bakery|Studio)(?:\s|$)/;
const namedWords=value=>value.split(/\s+/).every(word=>/^(?:[\p{Lu}\p{N}&][\p{L}\p{N}’'-]*|and|of|the|de|la)$/u.test(word));
const negation=/\b(?:not|never|no longer|don't|don’t|cannot|can’t|can't|used to|might|maybe|thinking about|hope to|plan to)\b/i;
const explicitQuoteChannel=/^(?:I|we)\s+want\s+(?:my |our )?(?:website visitors|customers|clients|visitors|people)\s+to\s+(?:request|ask for|get)\s+(?:a\s+)?(?:quotes?|quotations?|estimates?)\s+(?:on|via|through|over|by)\s+(WhatsApp|email|phone)(?=\s*$)/i;
export function statedFacts(input){
 const brief=String(input||'').trim().slice(0,5000), facts={};
 const entity=brief.match(explicitEntity);
 if(entity&&namedWords(entity[1])&&(!entity[2]||namedWords(entity[2]))&&!vagueEntity.test(entity[1])&&!negation.test(entity[0])){
  facts.name=entity[1].trim();
  if(entity[2])facts.location=entity[2].trim();
  const participle=brief.slice(entity[0].length).match(/^,\s*(?:selling|offering|providing|supplying|growing|teaching)\s+([^.;!?]+?)(?=\s+(?:and\s+(?:(?:I|we)\s+)?(?:want|need|would like)|in order to)\b|[.;!?]|$)/i);
  if(participle&&!negation.test(participle[1])&&!/[,:]/.test(participle[1]))facts.offer=participle[1].trim().slice(0,100);
 }
 const clauses=brief.split(/[.!?;]+/).map(x=>x.trim()).filter(Boolean);
 const proposals=clauses.flatMap(clause=>clause.match(explicitQuoteChannel)?.[1]||[]).map(x=>x.toLowerCase());
 // Conflicting or explicitly rejected channels are not silently resolved.
 const distinct=[...new Set(proposals)];
 if(distinct.length===1&&!clauses.some(clause=>negation.test(clause)&&/\b(?:whatsapp|e-?mail|phone)\b/i.test(clause))){
  const channel=distinct[0]==='whatsapp'?'WhatsApp':distinct[0];
  facts.access='Request a quote '+(channel==='WhatsApp'?'on ':'by ')+channel;
 }
 return facts;
}
export function statedOffer(input) {
 const brief=String(input||'').trim().slice(0,5000);
 if (/^(?:I|we)\s+(?:do not|don't|never|will not)\b/i.test(brief))return '';
 const clause=brief.match(/^(?:I|we)\s+(?:offer|provide|sell|teach|supply|grow)\s+([^.;!?]+?)(?=\s+(?:and\s+(?:(?:I|we)\s+)?(?:want|need|would like)|in order to)\b|[.;!?]|$)/i);
 if(clause&&!negation.test(clause[1]))return clause[1].trim().slice(0,100);
 const repair=brief.match(/^(?:I|we)\s+repair\s+([^.;!?]+?)(?=\s+and\s+(?:(?:I|we)\s+)?(?:want|need|would like)\b|[.;!?]|$)/i);
 if(repair&&!negation.test(repair[1]))return repair[1].trim().replace(/\b(boats|bikes|cars|phones)\b/gi,s=>s.slice(0,-1)).slice(0,90)+' repair';
 const label=brief.match(/^([\p{L}][\p{L}\p{N} '’-]{1,44}\srepairs?)(?=[.;!?]|$)/iu);
 return label?label[1]:(statedFacts(brief).offer||'');
}
export function nextQuestion(d){if(suggestions(d).length)return null;const i=d.industry,g=d.goal,facts=statedFacts(d.description),offer=statedOffer(d.description),access=present(d.access)||present(facts.access),ambiguousRice=/^rice[.!]?$/i.test(String(d.description||'').trim());const q=[
{key:'access',when:!!offer&&!access&&g==='Generate enquiries',title:'How should a visitor send a request?',options:['Enquiry form','Call or message'],help:'This is optional. Your first draft is already available.'},
{key:'offer',when:!present(d.offer)&&!offer,title:ambiguousRice?'Do you grow rice, sell it, or offer something else?':i==='Agriculture'?'What do you grow or supply?':g==='Sell products'?'What products will visitors be able to buy?':'What is the main service or offering?',options:ambiguousRice?['Grow rice','Sell rice','Other rice-related service']:i==='Agriculture'?['Rice','Vegetables','Fruits','Mixed crops']:[],help:'One short answer is enough.'},
{key:'audience',when:!present(d.audience),title:'Who should this website reach?',options:['Individuals','Businesses','Local customers'],help:'Choose a group or use your own words.'},
{key:'access',when:!access&&g==='Get bookings',title:'How should visitors book?',options:['Call or message','Enquiry form','Online appointment booking'],help:'This helps plan the booking workflow.'},
{key:'access',when:!access&&g==='Sell products',title:'How will customers receive their orders?',options:['Local delivery','Shipping','Pickup','Digital delivery'],help:'This helps plan checkout and delivery.'},
{key:'location',when:!present(d.location)&&!present(facts.location)&&['Agriculture','Construction','Healthcare','Hospitality'].includes(i),title:'Where do you operate?',options:[],help:'City, region or service area; skip if undecided.'},
{key:'name',when:(!present(d.name)||d.name==='Untitled project')&&!present(facts.name),title:'What should we call this project?',options:[],help:'A working name is fine.'}];return q.find(x=>x.when&&!d['skip_'+x.key])||null}
export function initialContext(d){
 const facts=statedFacts(d.description);
 return {...d,...Object.fromEntries(Object.entries(facts).filter(([k])=>!present(d[k]))),name:present(d.name)?d.name.trim():facts.name||'Untitled project'};
}
