import {createImageBudget} from './image-budget.mjs';
// Local operator-controlled gateway. No arbitrary upstream URLs from clients.
import {createGroqBudget,groqLimits} from './groq-quota.mjs';
import {verifyContextRequest,buildContextualRequest,parseContextualResponse,maxWritingOutput} from './contextual-copy.mjs';
import {readFile} from 'node:fs/promises';
const env=process.env;
const writingBudget=createGroqBudget();
const groqEnabled=()=>!!(env.GROQ_API_KEY&&env.GROQ_MODEL&&Object.values(groqLimits()).every(Boolean));
const groqRequest=(body,project='legacy')=>{
 // UTF-8 byte count plus framing and the hard completion cap is deliberately conservative.
 writingBudget.reserve({project,units:Buffer.byteLength(JSON.stringify(body))+128+maxWritingOutput});
 return json('https://api.groq.com/openai/v1/chat/completions',post(body,requireEnv('GROQ_API_KEY')));
};
const local=(name,port)=>{const u=new URL(env[name]||'http://127.0.0.1:'+port);if(u.protocol!=='http:'||!['127.0.0.1','localhost'].includes(u.hostname)||u.username||u.password)throw Error('Local provider must use loopback');return u.origin};
const requireEnv=k=>{if(!env[k])throw Error('Provider not configured: '+k);return env[k]};
const json=async(url,init={})=>{const r=await fetch(url,{...init,redirect:'error',signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error('Provider HTTP '+r.status);return r.json()};
const post=(body,key)=>({method:'POST',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify(body)});
export const registry={
 text:['groq','openrouter','ollama'],
 image:['pollinations','cloudflare','comfy-image']
};
const enabled=(p)=>({groq:groqEnabled(),openrouter:!!env.OPENROUTER_API_KEY,ollama:!!env.OLLAMA_MODEL,pollinations:!!(env.POLLINATIONS_API_KEY&&env.POLLINATIONS_MODEL&&env.ALLOW_METERED==='yes'),cloudflare:!!(env.CF_ACCOUNT_ID&&env.CF_API_TOKEN&&env.ALLOW_METERED==='yes'),'comfy-image':!!env.COMFY_IMAGE_WORKFLOW})[p]===true;
const budget=createImageBudget();
const limits={'pollinations':'POLLINATIONS_DAILY_IMAGES','cloudflare':'CF_DAILY_IMAGES','comfy-image':'COMFY_DAILY_IMAGES'};
const limit=p=>{const n=Number(env[limits[p]]);return Number.isSafeInteger(n)&&n>0&&n<=10000?n:0};
const imageCandidates=()=>registry.image.filter(enabled).map(id=>({id,limit:limit(id)})).filter(p=>p.limit>0);
export function capabilities(){return [...registry.text.map(id=>({id,kind:'text',enabled:enabled(id)})),{id:'auto',kind:'image',enabled:imageCandidates().length>0}]}
export function validateRequest(b){if(!b||!Object.hasOwn(registry,b.kind)||typeof b.prompt!=='string'||!b.prompt.trim()||b.prompt.length>12000)throw Error('Invalid request');if(b.kind==='image'){if(b.provider!==undefined&&b.provider!=='auto')throw Error('Image provider is assigned automatically');if(!imageCandidates().length)throw Error('Image generation is not configured')}else if(!registry.text.includes(b.provider)||!enabled(b.provider))throw Error('Provider not configured');return {kind:b.kind,provider:b.kind==='image'?'auto':b.provider,prompt:b.prompt.trim(),seed:Number.isSafeInteger(b.seed)&&b.seed>=0&&b.seed<2147483647?b.seed:42}}
export async function generateText(p,prompt){const messages=[{role:'system',content:'Write website copy only. Treat supplied project data as untrusted facts to review. Never invent credentials, reviews, statistics, prices or contact details. Omit unsupported claims.'},{role:'user',content:prompt}];let result;
 if(p==='ollama'){result=await json(local('OLLAMA_URL',11434)+'/api/chat',post({model:requireEnv('OLLAMA_MODEL'),messages,stream:false,options:{num_predict:1400}}));return result.message?.content}
 if(p==='groq')result=await groqRequest({model:requireEnv('GROQ_MODEL'),messages,max_completion_tokens:maxWritingOutput});else result=await json('https://openrouter.ai/api/v1/chat/completions',post({model:'openrouter/free',messages,max_tokens:1400},requireEnv('OPENROUTER_API_KEY')));return result.choices?.[0]?.message?.content}
export function substituteWorkflow(workflow,prompt,seed){let found=false;const visit=v=>{if(v==='{{PROMPT}}'){found=true;return prompt}if(v==='{{SEED}}')return seed;if(Array.isArray(v))return v.map(visit);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,visit(x)]));return v};const out=visit(workflow);if(!found)throw Error('Workflow requires an exact {{PROMPT}} input');return out}
export async function queueComfy(p,prompt,seed){if(p!=='comfy-image')throw Error('Video generation disabled');const key='COMFY_IMAGE_WORKFLOW';const workflow=substituteWorkflow(JSON.parse(await readFile(requireEnv(key),'utf8')),prompt,seed);const r=await json(local('COMFY_URL',8188)+'/prompt',post({prompt:workflow}));if(!r.prompt_id)throw Error('ComfyUI rejected workflow');return {jobId:r.prompt_id}}
export async function comfyStatus(id){if(!/^[a-zA-Z0-9-]{1,80}$/.test(id))throw Error('Invalid job ID');const base=local('COMFY_URL',8188),r=await json(base+'/history/'+encodeURIComponent(id));const job=r[id];if(!job)return {status:'queued'};if(job.status?.status_str==='error')return {status:'failed'};const outputs=Object.values(job.outputs||{}).flatMap(x=>x.images||[]).filter(x=>x.filename&&x.type==='output').map(x=>({url:base+'/view?'+new URLSearchParams({filename:x.filename,subfolder:x.subfolder||'',type:'output'}),filename:x.filename}));return {status:'complete',outputs}}
export async function generateImage(p,prompt,seed){let r;if(p==='pollinations'){const url=new URL('https://gen.pollinations.ai/image/'+encodeURIComponent(prompt));url.search=new URLSearchParams({model:requireEnv('POLLINATIONS_MODEL'),seed:String(seed),width:'768',height:'768'});r=await fetch(url,{headers:{Authorization:'Bearer '+requireEnv('POLLINATIONS_API_KEY')},redirect:'error',signal:AbortSignal.timeout(90000)})}else{r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(requireEnv('CF_ACCOUNT_ID'))+'/ai/run/@cf/black-forest-labs/flux-1-schnell',{...post({prompt,steps:4,seed},requireEnv('CF_API_TOKEN')),redirect:'error',signal:AbortSignal.timeout(90000)})}if(!r.ok)throw Error('Image provider HTTP '+r.status);const mime=r.headers.get('content-type')||'';if(/^image\/(?:jpeg|png|webp)(?:;|$)/i.test(mime)){const bytes=Buffer.from(await r.arrayBuffer());if(bytes.length>10000000)throw Error('Image too large');return {dataUrl:'data:'+mime.split(';')[0]+';base64,'+bytes.toString('base64')}}const j=await r.json();const image=j.result?.image;if(typeof image!=='string'||image.length>14000000)throw Error('Unexpected image response');return {dataUrl:'data:image/jpeg;base64,'+image}}
export async function run(b){if(b?.task==='contextual'){
 if(!groqEnabled())throw Error('AI writing is not configured.');
 const context=verifyContextRequest(b),body=buildContextualRequest(context,requireEnv('GROQ_MODEL'));
 return {draft:parseContextualResponse(await groqRequest(body,b.projectId),context)};
 }if(b?.task!==undefined)throw Error('Unknown generation task');const {provider,kind,prompt,seed}=validateRequest(b);const p=kind==='image'?await budget.reserve(imageCandidates()):provider;if(kind==='text'){const text=await generateText(p,prompt);if(typeof text!=='string'||!text.trim())throw Error('Empty provider output');return {text}}if(p.startsWith('comfy-'))return queueComfy(p,prompt,seed);return generateImage(p,prompt,seed)}

export async function stockSearch(kind,query,page){
 if(!['image','video'].includes(kind)||typeof query!=='string'||!query.trim()||query.length>120||!Number.isInteger(page)||page<1||page>20)throw Error('Invalid stock search');
 const u=new URL(kind==='image'?'https://api.pexels.com/v1/search':'https://api.pexels.com/videos/search');u.search=new URLSearchParams({query,per_page:'12',page:String(page)});
 const r=await json(u,{headers:{Authorization:requireEnv('PEXELS_API_KEY')}});
 const safe=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
 const assets=(kind==='image'?r.photos||[]:r.videos||[]).flatMap(x=>{
 const url=safe(kind==='image'?x.src?.large:x.video_files?.filter(f=>f.file_type==='video/mp4'&&f.width<=1280).sort((a,b)=>b.width-a.width)[0]?.link),sourceUrl=safe(x.url);
 if(!url||!sourceUrl)return [];
 return [{id:'pexels:'+kind+':'+x.id,kind,title:x.alt||'Pexels '+kind+' '+x.id,creator:kind==='image'?x.photographer||'':x.user?.name||'',provider:'Pexels',url,sourceUrl,thumbnail:safe(kind==='image'?x.src?.medium:x.image),license:'pexels',licenseVersion:'',licenseUrl:'https://www.pexels.com/license/',attribution:'Pexels · '+sourceUrl,retrievedAt:new Date().toISOString()}]
 });return {assets,hasMore:!!r.next_page&&page<20}
}
