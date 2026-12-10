import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {prepareWritingContext,contextualBody,validateWritingDraft,storeContextualMetadata} from '../src/engines/contextualCopy.js';
import {contentReport} from '../src/engines/content.js';
import {buildContextualRequest,parseContextualResponse,verifyContextRequest} from '../server/contextual-copy.mjs';
import {createGroqBudget,groqLimits} from '../server/groq-quota.mjs';
const honey={
 name:'Golden Comb Collective', description:'A small apiary selling comb honey to restaurant chefs.',offer:'Comb honey',tone:'Formal and precise',goal:'Generate enquiries',pages:['Home','FAQ'],
 contact:'owner@example.test',stored:'Must not go in the prompt'
};
const output={businessSummary:'An apiary serving restaurant chefs who want comb honey.',
 page:{headline:'Comb honey for restaurant kitchens',intro:'Bring intact comb honey to the kitchen and choose how to feature it at service.',
 sections:[{heading:'Sourcing for your menu',text:'Tell us how you plan to serve the honey so we can discuss fit.'}],
 primaryAction:'Ask about comb honey',seo:{title:'Comb Honey for Chefs | Golden Comb Collective',description:'Discuss sourcing comb honey for your restaurant menu with Golden Comb Collective.',keywords:['comb honey','restaurant sourcing']}},
 followUp:'What quantities can chefs ask about?',evidence:[{field:'description',quote:'comb honey to restaurant chefs'}]};
const valid=()=>structuredClone(output);
const into=result=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(result)}}]});

test('structured writing request scopes public fields and uses supported Groq schema',()=>{
 const context=prepareWritingContext(honey,'Home');
 assert.deepEqual(Object.keys(context.fields),['description','name','offer','goal','tone']);
 const request={kind:'text',provider:'groq',projectId:'honey-demo',context};
 assert.deepEqual(verifyContextRequest(request),context);
 assert.throws(()=>verifyContextRequest({...request,context:{...context,fields:{...context.fields,contact:'private@example.test'}}}),/facts/);
 const body=buildContextualRequest(context,'openai/gpt-oss-20b');
 assert.equal(body.response_format.json_schema.strict,true);
 assert.equal(body.response_format.json_schema.schema.additionalProperties,false);
 assert.equal(body.max_completion_tokens,1400);
 assert.equal(buildContextualRequest(context,'custom-model').response_format.type,'json_object');
 assert.ok(!JSON.stringify(body).includes('owner@example.test'));
});

test('valid page-specific content and metadata apply independently and survive a round trip',()=>{
 const context=prepareWritingContext(honey,'Home'), draft=parseContextualResponse(into(output),context);
 assert.match(contextualBody(draft),/Comb honey for restaurant kitchens/);
 const report=contentReport(JSON.parse(JSON.stringify({...honey,contextualCopy:storeContextualMetadata(honey,'Home',draft)})),{Home:contextualBody(draft),FAQ:'Existing FAQ'});
 assert.equal(report[0].seo.title,output.page.seo.title);
 assert.equal(report[1].body,'Existing FAQ');
 assert.notEqual(report[1].seo.title,output.page.seo.title);
 const different={...honey,offer:'Boat repair'};
 assert.notEqual(contentReport({...different,contextualCopy:storeContextualMetadata(honey,'Home',draft)},{})[0].seo.title,output.page.seo.title);
});

test('rejects fabricated evidence, ungrounded claims, bad shape, markup and truncated responses',()=>{
 const fields=prepareWritingContext(honey,'Home').fields, altered=valid();
 altered.evidence[0].quote='award-winning honey';
 assert.equal(validateWritingDraft(altered,fields),null);
 for(const bad of ['Over 200 happy customers','Certified comb honey','Book for ₹500','<a href="https://test.invalid">Visit</a>','Email a@example.test now']){
  const candidate=valid();candidate.page.intro=bad+' for restaurant chefs';
  assert.equal(validateWritingDraft(candidate,fields),null,bad);
 }
 const extra=valid();extra.page.allowRawHtml=true;
 assert.equal(validateWritingDraft(extra,fields),null);
 assert.throws(()=>parseContextualResponse({choices:[{finish_reason:'length',message:{content:'{}'}}]},{fields}),/complete draft/);
 assert.throws(()=>parseContextualResponse(into({draft:'not allowed'}),{fields}),/verify/);
});

test('quota persists across instances and cannot bypass the account cap by switching projects',()=>{
 const root=mkdtempSync(join(tmpdir(),'sitekind-groq-'));
 try{
  let current=new Date('2026-12-11T21:00:00Z');
  const opts={path:join(root,'budget.sqlite'),clock:()=>current,limits:()=>({requests:3,tokens:300,projectRequests:1})};
  const first=createGroqBudget(opts),restart=createGroqBudget(opts);
  first.reserve({project:'honey',units:100});
  assert.throws(()=>restart.reserve({project:'honey',units:100}),/project/);
  restart.reserve({project:'apiary',units:160});
  assert.throws(()=>restart.reserve({project:'third',units:41}),/Daily/);
  restart.reserve({project:'third',units:40});
  assert.throws(()=>restart.reserve({project:'new',units:1}),/Daily/);
  current=new Date('2026-12-12T00:01:00Z');
  assert.doesNotThrow(()=>restart.reserve({project:'honey',units:300}));
  assert.equal(groqLimits({GROQ_DAILY_REQUESTS:'junk'}).requests,0);
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('gateway write operation tries Groq only after reserving and blocks quota overrun',()=>{
 const root=mkdtempSync(join(tmpdir(),'sitekind-groq-gateway-'));
 try{
  const source=`
   import {run} from ${JSON.stringify(new URL('../server/providers.mjs',import.meta.url).href)};
   import assert from 'node:assert/strict';
   let calls=0;
   globalThis.fetch=async(url,options)=>{
    calls++;
    assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(options.headers.Authorization,'Bearer test-token');
    assert.ok(JSON.parse(options.body).response_format.json_schema.strict);
    return new Response(JSON.stringify(${JSON.stringify(into(output))}));
   };
   const body=${JSON.stringify({kind:'text',provider:'groq',task:'contextual',projectId:'honey-demo',context:prepareWritingContext(honey,'Home')})};
   const first=await run(body);
   assert.ok(first.draft.page.headline.includes('Comb honey'));
   await assert.rejects(()=>run({...body,projectId:'different-project'}),e=>e.status===429);
   assert.equal(calls,1);
  `;
  const result=spawnSync(process.execPath,['--input-type=module','-e',source],{cwd:root,encoding:'utf8',env:{...process.env,GROQ_API_KEY:'test-token',GROQ_MODEL:'openai/gpt-oss-20b',GROQ_DAILY_REQUESTS:'1',GROQ_DAILY_TOKENS:'100000',GROQ_PROJECT_DAILY_REQUESTS:'10'}});
  assert.equal(result.status,0,result.stderr);
 }finally{rmSync(root,{recursive:true,force:true});}
});
