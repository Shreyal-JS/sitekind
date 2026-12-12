import {reviewHeaders,gatewayAllowed,providerError} from './review-security.mjs';
import http from 'node:http';
import {capabilities,run,stockSearch} from './providers.mjs';
import {createStudio} from './studio.mjs';
import {createMedia} from './media.mjs';
// Keep existing private records accessible without creating new enquiries or sending old notifications.
const studio=createStudio({env:{...process.env,SITEKIND_EMAIL_ENABLED:'no'}});
const media=createMedia();
const port=8787;let active=0;const recent=[];
const allowedOrigins=['http://localhost:5173','http://127.0.0.1:5173','http://localhost:4173','http://127.0.0.1:4173',process.env.SITEKIND_STUDIO_ORIGIN].filter(Boolean);
const server=http.createServer(async(req,res)=>{
 for(const [key,value] of Object.entries(reviewHeaders))res.setHeader(key,value);
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))};
 if(!gatewayAllowed({host:req.headers.host,origin:req.headers.origin,site:req.headers['sec-fetch-site'],method:req.method,path:req.url},allowedOrigins,port))return send(403,{error:'Local request origin rejected'});
 try{const u=new URL(req.url,'http://localhost');if(u.pathname==='/api/studio/enquiries' || u.pathname.startsWith('/api/research'))return send(404,{error:'Unknown route'});if(await studio.handle(req,res,u)||await media.handle(req,res,u))return;if(req.method==='GET'&&u.pathname==='/api/providers')return send(200,capabilities().filter(provider=>provider.kind!=='image'));
 if(req.method==='GET'&&u.pathname==='/api/stock'){const now=Date.now();while(recent.length&&recent[0]<now-60000)recent.shift();if(active>=2||recent.length>=6)return send(429,{error:'Local request limit reached'});active++;recent.push(now);try{return send(200,await stockSearch(u.searchParams.get('kind'),u.searchParams.get('query'),Number(u.searchParams.get('page'))))}finally{active--}}
 if(req.method!=='POST'||u.pathname!=='/api/generate')return send(404,{error:'Unknown route'});
 if(!/^application\/json(?:;|$)/i.test(String(req.headers['content-type'])))return send(415,{error:'JSON required'});
 const now=Date.now();while(recent.length&&recent[0]<now-60000)recent.shift();if(active>=2||recent.length>=6)return send(429,{error:'Local generation limit reached'});
 active++;recent.push(now);try{let raw='';for await(const c of req){raw+=c;if(Buffer.byteLength(raw)>30000){res.setHeader('Connection','close');send(413,{error:'Request too large'});return}}let parsed;try{parsed=JSON.parse(raw)}catch{return send(400,{error:'Invalid JSON body'})}if(parsed?.kind!=='text'||parsed?.provider!=='groq'||parsed?.task!=='contextual')return send(404,{error:'Unknown route'});return send(200,await run(parsed))}finally{active--}
 }catch(e){return send(e?.status===429?429:400,{error:providerError(e)})}
});server.requestTimeout=25_000;
server.headersTimeout=10_000;
server.listen(port,'127.0.0.1',()=>console.log('Sitekind local gateway on 127.0.0.1:'+port));
