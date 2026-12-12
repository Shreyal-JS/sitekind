import {designPlan,wireBlocks} from './design.js';
import {contentReport} from './content.js';
import {featurePlan} from './features.js';
import {structureReport} from './structure.js';
import {assetManifest} from '../adapters/assets.js';
import {sanitizeResearchEvidence} from '../core/researchEvidence.js';

const clarified=(v)=>typeof v==='string'?v.trim():'';
const nonBlank=(draft)=>typeof draft==='string'&&!!draft.trim();
export const entryExamples=[
 {label:'Boat repair business',description:'I repair boats in Mumbai and want local boat owners to request a repair estimate.'},
 {label:'Developer portfolio',description:'I am a frontend developer building a portfolio to show my projects and get freelance enquiries.'},
 {label:'Specialty food supplier',description:'I sell single-origin raw honey to restaurant chefs and want an easy way to discuss wholesale orders.'},
 {label:'Dental clinic',description:'I run a dental clinic and want patients to book appointments and review available treatments.'},
 {label:'Architecture studio',description:'An architecture studio showcasing residential projects and interior design services.'},
 {label:'Online clothing store',description:'I sell handmade clothing online and need a product collection with checkout.'},
 {label:'Music teacher',description:'I teach guitar to beginners and want a website for lessons and online bookings.'},
 {label:'Independent café',description:'A cafe serving coffee and seasonal pastries with a menu and location information.'},
 {label:'Software product',description:'A SaaS product helping small businesses manage inventory and track orders.'},
 {label:'Animal rescue',description:'An animal rescue organization sharing adoption information and volunteer opportunities.'},
 {label:'Wedding photographer',description:'A wedding photographer showcasing intimate weddings, a gallery, packages and booking enquiries.'},
 {label:'Fitness coach',description:'An independent fitness coach offering personal training, online bookings and a blog for workout advice.'},
 {label:'Handmade ceramics',description:'An online store selling handmade ceramic mugs and planters with checkout and a gallery.'},
 {label:'Research laboratory',description:'A materials science research laboratory sharing research projects, publications and contact information.'},
 {label:'Neighborhood repair shop',description:'I repair bicycles and want customers to request estimates and see common repair questions.'},
 {label:'Community library',description:'A community library sharing reading resources, upcoming events and membership information.'},
 {label:'Travel planner',description:'An independent travel planner showcasing custom itineraries, destination galleries and booking requests.'},
 {label:'Home bakery',description:'I run a home bakery selling custom birthday cakes with a menu, pricing and WhatsApp enquiries.'},
];
function visitorRoute(role){
 const key=clarified(role).toLowerCase();
 if(/design|front.end|full.stack|developer|engineer|technical|freelanc/.test(key))return {label:'For builders',steps:[['Design','Preview the design'],['Structure','Review the pages and wireframes'],['Media','Find and review media']]};
 if(/first.time|building with ai|non.technical|student/.test(key))return {label:'For first-time planners',steps:[['Design','Preview the design'],['Structure','Review the pages and wireframes'],['Scope','Check scope and cost']]};
 return {label:'For business owners',steps:[['Design','Preview the design'],['Scope','Check scope and cost'],['Media','Find and review media']]};
}
export function createBlueprint(data,drafts){
 const design=designPlan(data);
 const sitemap=structureReport(data);
 const content=contentReport(data,drafts);
 const features=featurePlan(data);
 const assets=assetManifest(data);
 const decisions=[
   !clarified(data.name)||data.name==='Untitled project'?{label:'Name the project',view:'Content'}:null,
   !clarified(data.audience)?{label:'Confirm who the website should reach',view:'Content'}:null,
   !clarified(data.offer)?{label:'Confirm the main product or service',view:'Content'}:null,
   !clarified(data.contact)?{label:'Confirm where enquiries or requests should go',view:'Content'}:null,
   !sitemap.pages.every(p=>nonBlank(drafts[p.name]))?{label:'Draft the remaining pages',view:'Content'}:null,
   !data.selectedFeatures?.length?{label:'Confirm which features are in scope',view:'Scope'}:null,
   !data.savedAssets?.some(a=>a.reviewed)?{label:'Review media rights before using an asset',view:'Media'}:null,
   ...sitemap.warnings.map(label=>({label,view:'Structure'})),
 ];
 return {
  schemaVersion:1,
  name:clarified(data.name)||'Untitled project',
  idea:clarified(data.description),
  goal:clarified(data.goal),
  route:visitorRoute(data.visitorRole==='Other'?data.visitorRoleOther:data.visitorRole),
  pages:sitemap.pages.map(row=>({...row,draft:drafts[row.name]??'',blocks:wireBlocks(data,row.name)})),
  design,content,features,assets,research:sanitizeResearchEvidence(data.researchEvidence),
  decisions:decisions.flatMap(item=>item?[item]:[]),
 };
}
export function blueprintMarkdown(blueprint){
 const pages=blueprint.pages.map(p=>`- ${p.name} (${p.path}): ${p.purpose||p.nav}`).join('\n');
 const writing=blueprint.content.map(p=>'### '+p.page+'\n'+(p.body||'No draft yet.')+'\n\nSEO title: '+p.seo.title+'\n\nSEO description: '+p.seo.description).join('\n\n');
 const media=blueprint.assets.assets.filter(a=>a.reviewed).map(a=>'- '+a.title+' · '+a.page+' · '+a.license+' · '+a.sourceUrl).join('\n');
 const research=Object.values(blueprint.research).flatMap(r=>r?['- '+(r.title||r.source)+' · '+r.source+' · '+r.checkedAt]:[]).join('\n');
 return ['# Website blueprint: '+blueprint.name,blueprint.idea,'## Goal\n'+blueprint.goal,'## Site structure\n'+pages,
 '## Design direction\n'+blueprint.design.style+' · '+blueprint.design.typography,
 '## Features selected\n'+(blueprint.features.feasibility.selected.join(', ')||'None confirmed'),
 '## Page drafts and search snippets\n'+(writing||'No drafts yet.'),
 '## Media references marked reviewed\n'+(media||'No stock references have been reviewed.'),
 '## Static research evidence\n'+(research||'No public-page snapshots saved.'),
 '## Decisions before building\n'+(blueprint.decisions.map(d=>'- '+d.label).join('\n')||'No missing items detected in this brief.'),
 '## What this is\nAn editable planning brief, not a finished website, confirmed quote, or licence clearance.'].join('\n\n');
}
