// Shared boundary: all provider output remains untrusted, plain text and opt-in.
export const contextFields=['description','name','offer','audience','location','goal','tone','approach','proof','access','pagePurpose'];
const plain=(value,limit)=>typeof value==='string'?value.trim().replace(/[\u0000-\u001f\u007f]+/g,' ').slice(0,limit):'';
export function prepareWritingContext(d,page){
 const fields=Object.fromEntries(contextFields.map(k=>[k,plain(k==='pagePurpose'?d.pageStructure?.[page]?.purpose:d[k],k==='description'?650:175)]).filter(([,v])=>v&&v!=='Untitled project'));
 return {page:plain(page,85),fields};
}
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const shape=(value,keys)=>object(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
const clean=v=>typeof v==='string'?v.trim().replace(/\s+/g,' ').toLowerCase():'';
const safeText=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.length<=max&&!/[<>\u0000-\u001f\u007f]/.test(v)&&!/(?:https?:\/\/|www\.|\b[\w.+-]+@[\w.-]+\.\w{2,})/i.test(v);
const bounded=(xs,min,max,fn)=>Array.isArray(xs)&&xs.length>=min&&xs.length<=max&&xs.every(fn);
const literal=(phrase,facts)=>(' '+facts.replace(/[^\p{L}\p{N}%₹$€£]+/gu,' ').trim()+' ').includes(' '+phrase.replace(/[^\p{L}\p{N}%₹$€£]+/gu,' ').trim()+' ');
const supported=(value,facts)=>[...value.matchAll(/(?:\b\d+(?:[.,]\d+)?(?:\s?(?:%|years?|clients?|customers?|projects?|lakhs?|crores?|km))?|(?:₹|\$|€|£)\s?\d+(?:[.,]\d+)*|\b(?:award[- ]winning|certified|guaranteed|licensed|accredited|number one|best in (?:india|the world)|official partner|free delivery)\b)/gi)].every(m=>literal(clean(m[0]),facts))&&!/\[(?:add|insert|placeholder|todo)\b/i.test(value);
export function validateWritingDraft(draft,fields){
 if(!shape(draft,['businessSummary','page','followUp','evidence'])||!safeText(draft.businessSummary,10,320)||!safeText(draft.followUp,0,160))return null;
 const page=draft.page;
 if(!shape(page,['headline','intro','sections','primaryAction','seo'])||!safeText(page.headline,3,95)||!safeText(page.intro,16,420)||!safeText(page.primaryAction,3,80))return null;
 if(!bounded(page.sections,1,4,s=>shape(s,['heading','text'])&&safeText(s.heading,3,85)&&safeText(s.text,12,600)))return null;
 if(!shape(page.seo,['title','description','keywords'])||!safeText(page.seo.title,8,60)||!safeText(page.seo.description,20,155)||!bounded(page.seo.keywords,1,6,x=>safeText(x,2,42)))return null;
 if(!bounded(draft.evidence,1,6,e=>shape(e,['field','quote'])&&contextFields.includes(e.field)&&safeText(e.quote,3,175)&&clean(fields?.[e.field]).includes(clean(e.quote))))return null;
 const facts=Object.values(fields??{}).map(clean).join(' ');
 const outputs=[draft.businessSummary,page.headline,page.intro,...page.sections.flatMap(s=>[s.heading,s.text]),page.primaryAction,page.seo.title,page.seo.description,...page.seo.keywords];
 return outputs.every(v=>supported(v,facts))?draft:null;
}
export const contextualBody=draft=>[
 draft.page.headline,draft.page.intro,...draft.page.sections.flatMap(s=>[s.heading,s.text]),draft.page.primaryAction
].join('\n\n');
export function contextualMetadata(data,page){
 try{
  if(typeof data.contextualCopy!=='string'||data.contextualCopy.length>32000)return null;
  const row=JSON.parse(data.contextualCopy)?.[page];
  if(!shape(row,['source','draft'])||row.source!==JSON.stringify(prepareWritingContext(data,page)))return null;
  const draft=validateWritingDraft(row.draft,prepareWritingContext(data,page).fields);
  return draft;
 }catch{return null;}
}
function readRecords(data){
 let rows={};
 try{
  if(typeof data.contextualCopy==='string'&&data.contextualCopy.length<=32000){
   const old=JSON.parse(data.contextualCopy);
   if(object(old)) rows=Object.fromEntries(Object.entries(old).filter(([name])=>data.pages?.includes(name)).slice(-9));
  }
 }catch{}
 return rows;
}
export function storeContextualMetadata(data,page,draft){
 const rows=readRecords(data);
 delete rows[page];
 const entries=[...Object.entries(rows),[page,{source:JSON.stringify(prepareWritingContext(data,page)),draft}]];
 let json=JSON.stringify(Object.fromEntries(entries));
 while(json.length>32000&&entries.length>1){entries.shift();json=JSON.stringify(Object.fromEntries(entries));}
 return json;
}
export function removeContextualMetadata(data,page){
 const rows=readRecords(data);
 delete rows[page];
 return JSON.stringify(rows);
}
