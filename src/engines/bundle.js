import {blueprintMarkdown,createBlueprint} from './blueprint.js';
import {strToU8,zipSync} from 'fflate';
import {aiFiles} from './handover.js';
import {featurePlan} from './features.js';
import {structureReport} from './structure.js';
import {reviewBrief} from './briefReview.js';
import {researchEvidenceFile} from '../core/researchEvidence.js';

export function bundleFiles(data,drafts){
 const files=aiFiles(data,drafts);
 const blueprint=createBlueprint(data,drafts);
 files['WEBSITE-BLUEPRINT.md']=blueprintMarkdown(blueprint);
 files['WEBSITE-BLUEPRINT.json']=JSON.stringify(blueprint,null,2);
 if(files['.github-copilot-instructions.md']){
   files['.github/copilot-instructions.md']=files['.github-copilot-instructions.md'];
   delete files['.github-copilot-instructions.md'];
 }
 files['BRIEF-REVIEW.json']=JSON.stringify(reviewBrief(data,drafts),null,2);
 const {recommendations,feasibility,customRequirement}=featurePlan(data);
 const routes=structureReport(data).pages.map(({path,name,nav})=>'- '+path+' — '+name+' ('+nav+')');
 const selected=new Set(feasibility.selected);
 const selectedChecks=[...selected].map(name=>{
   const item=recommendations.find(r=>r.name===name);
   return '- '+name+': verify the main flow and a failure/empty state.'+
     (item?.question?' Before implementation: '+item.question:'');
 });
 files['IMPLEMENTATION-PLAN.md']=[
  '# Implementation plan',
  '## Approved scope\n'+(selectedChecks.join('\n')||'No features have been selected; get approval before adding one.'),
  '## Routes to verify\n'+routes.join('\n'),
  '## Hosting and operational decisions\n'+feasibility.architecture+ '\n'+feasibility.warnings.map(w=>'- '+w).join('\n'),
  customRequirement?'## Outstanding custom requirement\nConfirm the expected result before assigning an estimate.\n'+customRequirement:'',
  '## Acceptance\nVerify responsive navigation, keyboard access, empty states, URL sharing and exports. For external integrations, verify a fresh successful result and a failed request. Do not describe an integration as live from a mock test.',
 ].filter(Boolean).join('\n\n');
 files['START-HERE.md']=[
  '# Sitekind handover',
  'Open MASTER-PROMPT.md first. Review the context and assets before sharing them with any external service.',
  'Approve a sitemap and the scope before requesting implementation. Use TESTING-CHECKLIST.md to check the result.',
  'This archive contains a plan and asset references, not a running website or third-party media files. Any generated files available in this browser may be included separately; check GENERATED-FILES.json if present.',
 ].join('\n\n');
 const research=researchEvidenceFile(data.researchEvidence);
 if(research)files['RESEARCH-EVIDENCE.json']=research;
 return files;
}
export function handoverZIP(data,drafts,generatedFiles=new Map(),generatedStatus=[]){
 const files=Object.fromEntries(Object.entries(bundleFiles(data,drafts)).map(([name,contents])=>[name,strToU8(contents)]));
 if(generatedStatus.length)files['GENERATED-FILES.json']=strToU8(JSON.stringify({notice:'Generated artwork is not approved for publication. Check rights, quality and suitability.',files:generatedStatus},null,2));
 for(const [name,bytes] of generatedFiles){
  if(/^GENERATED\/gen-[a-f0-9-]{36}\.(?:jpg|png|webp)$/i.test(name)&&bytes instanceof Uint8Array)files[name]=bytes;
 }
 return zipSync(files,{level:5});
}
