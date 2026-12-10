import {reviewHeaders,gatewayAllowed,providerError} from './review-security.mjs';
import http from 'node:http';
import {capabilities,run,comfyStatus,stockSearch} from './providers.mjs';
import {createResearch} from './research.mjs';
import {createStudio} from './studio.mjs';
const handleResearch=createResearch();
const studio=createStudio();
const port=8787;let active=0;const recent=[];const jobs=new Set();
const allowedOrigins=['http://localhost:5173','http://127.0.0.1:5173','http://localhost:4173','http://127.0.0.1:4173',process.env.SITEKIND_STUDIO_ORIGIN].filter(Boolean);
const server=http.createServer(async(req,res)=>{
 for(const [key,value] of Object.entries(reviewHeaders))res.setHeader(key,value);
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))};
 if(!gatewayAllowed({host:req.headers.host,origin:req.headers.origin,site:req.headers['sec-fetch-site'],method:req.method,path:req.url},allowedOrigins,port))return send(403,{error:'Local request origin rejected'});
 try{const u=new URL(req.url,'http://localhost');if(await studio.handle(req,res,u)||await handleResearch(req,res,u))return;if(req.method==='GET'&&u.pathname==='/api/providers')return send(200,capabilities());
 if(req.method==='GET'&&u.pathname==='/api/stock'){const now=Date.now();while(recent.length&&recent[0]<now-60000)recent.shift();if(active>=2||recent.length>=6)return send(429,{error:'Local request limit reached'});active++;recent.push(now);try{return send(200,await stockSearch(u.searchParams.get('kind'),u.searchParams.get('query'),Number(u.searchParams.get('page'))))}finally{active--}}
 if(req.method==='GET'&&u.pathname==='/api/job'){const id=u.searchParams.get('id');if(!jobs.has(id))return send(404,{error:'Unknown job'});return send(200,await comfyStatus(id))}
 if(req.method!=='POST'||u.pathname!=='/api/generate')return send(404,{error:'Unknown route'});
 if(!String(req.headers['content-type']).startsWith('application/json'))return send(415,{error:'JSON required'});
 const now=Date.now();while(recent.length&&recent[0]<now-60000)recent.shift();if(active>=2||recent.length>=6)return send(429,{error:'Local generation limit reached'});
 active++;recent.push(now);try{let raw='';for await(const c of req){raw+=c;if(raw.length>30000){send(413,{error:'Request too large'});return}}const result=await run(JSON.parse(raw));if(result.jobId){jobs.add(result.jobId);if(jobs.size>100)jobs.delete(jobs.values().next().value)}return send(200,result)}finally{active--}
 }catch(e){return send(400,{error:providerError(e)})}
});server.requestTimeout=25_000;
server.headersTimeout=10_000;
server.listen(port,'127.0.0.1',()=>console.log('Sitekind local gateway on 127.0.0.1:'+port));
const processOutbox=()=>void studio.processOutbox().catch(()=>console.error('Private Studio notification processing failed.'));
if(studio.notifications){processOutbox();setInterval(processOutbox,30_000).unref();}
