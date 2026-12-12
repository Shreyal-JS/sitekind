import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { normalizeAsset, normalizeCommons, searchURL, commonsFileQuery } from '../src/adapters/assets.js';

const KINDS=['image','illustration','audio','video'];
const FILTERS=['commercial','public','all'];
const PUBLIC=new Set(['cc0','pdm']);
const COMMERCIAL=new Set(['cc0','pdm','by','by-sa','unsplash','pexels']);
const PAGE_SIZE=12;
const TTL=5*60_000;
function relevantFirst(items,query){
 const terms=new Set((query.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[]).filter(t=>!['and','the','for','with'].includes(t)));
 if(!terms.size)return items;
 const relevance=asset=>{
  const title=asset.title.toLowerCase();
  return [...terms].reduce((score,term)=>score+(title.includes(term)?1:0),0);
 };
 return [...items].sort((a,b)=>relevance(b)-relevance(a));
}
const RETRYABLE=new Set([500,502,503,504]);
const UPSTREAM_TIMEOUT=1800;
const COMMONS_TIMEOUT=7500;
const MAX_BYTES=1024*1024;

function mediaError(status,message){return Object.assign(new Error(message),{status});}
function safeHttps(value,host){
 try{
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.port||(host&&url.hostname!==host))return null;
  return url;
 }catch{return null}
}
function creditLink(value){
 const u=safeHttps(value,'unsplash.com');
 if(!u)return '';
 u.searchParams.set('utm_source','sitekind');
 u.searchParams.set('utm_medium','referral');
 return u.href;
}
function downloadLocation(value,id){
 const url=safeHttps(value,'api.unsplash.com');
 return url&&/^[a-zA-Z0-9_-]{1,80}$/.test(id)&&url.pathname==='/photos/'+id+'/download'&&!url.hash&&!url.searchParams.has('client_id')&&!url.searchParams.has('access_token')?url.href:'';
}
function today(){return new Date().toISOString();}
function readCredit(photo){return String(photo.user?.name||'').trim().slice(0,200);}
function normalizeUnsplash(photo,makeTracking){
 if(photo?.premium===true||photo?.plus===true||photo?.promoted===true||photo?.asset_type==='illustration')return null;
 const id=String(photo?.id||'');
 const dl=downloadLocation(photo?.links?.download_location,id);
 const sourceUrl=creditLink(photo?.links?.html),creatorUrl=creditLink(photo?.user?.links?.html);
 const creator=readCredit(photo||{});
 const url=safeHttps(photo?.urls?.regular,'images.unsplash.com'),thumbnail=safeHttps(photo?.urls?.small,'images.unsplash.com');
 if(!dl||!sourceUrl||!creatorUrl||!creator||!url||!thumbnail)return null;
 const title=String(photo.alt_description||photo.description||'Unsplash photo').slice(0,240);
 return {id:'unsplash:'+id,kind:'image',provider:'Unsplash',title,creator,creatorUrl,url:url.href,thumbnail:thumbnail.href,sourceUrl,license:'unsplash',licenseVersion:'',licenseUrl:'https://unsplash.com/license?utm_source=sitekind&utm_medium=referral',attribution:'Photo by '+creator+' ('+creatorUrl+') on Unsplash ('+sourceUrl+')',retrievedAt:today(),tracking:makeTracking(id,dl)};
}
function normalizePexels(photo,kind){
 const c=kind==='video'?photo.video_files?.filter(f=>f.file_type==='video/mp4'&&f.width<=1280).sort((a,b)=>b.width-a.width)[0]?.link:photo.src?.large;
 const url=safeHttps(c),sourceUrl=safeHttps(photo.url,'www.pexels.com');
 if(!url||!sourceUrl)return null;
 return {id:'pexels:'+kind+':'+photo.id,kind,provider:'Pexels',title:String(photo.alt||'Pexels '+kind).slice(0,240),creator:String(photo.photographer||photo.user?.name||'').slice(0,200),url:url.href,sourceUrl:sourceUrl.href,thumbnail:safeHttps(kind==='video'?photo.image:photo.src?.medium)?.href||'',license:'pexels',licenseVersion:'',licenseUrl:'https://www.pexels.com/license/',attribution:'Pexels · '+sourceUrl.href,retrievedAt:today()};
}
async function readJson(response){
 if(Number(response.headers.get('content-length'))>MAX_BYTES)throw mediaError(502,'Provider response too large');
 if(!response.body)return response.json();
 const reader=response.body.getReader(), decoder=new TextDecoder();let raw='',bytes=0;
 try{
  for(;;){const result=await reader.read();if(result.done)break;bytes+=result.value.byteLength;if(bytes>MAX_BYTES)throw mediaError(502,'Provider response too large');raw+=decoder.decode(result.value,{stream:true});}
  return JSON.parse(raw+decoder.decode());
 }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
function searchParams({kind,query,page,filter}){
 const q=typeof query==='string'?query.trim().replace(/\s+/g,' '):'';
 if(!KINDS.includes(kind)||!FILTERS.includes(filter)||!q||q.length>120||/[\u0000-\u001f\u007f]/.test(q)||!Number.isSafeInteger(page)||page<1||page>20)throw mediaError(400,'Use a search term of 1–120 characters and a valid media type, filter and page.');
 return {kind,query:q,page,filter};
}
function fromReq(url){return searchParams({kind:url.searchParams.get('kind'),query:url.searchParams.get('query'),page:Number(url.searchParams.get('page')??1),filter:url.searchParams.get('filter')??'commercial'});}
function rateBucket(now,limit,windowMs){
 const uses=[];
 return ()=>{const at=now();while(uses.length&&uses[0]<=at-windowMs)uses.shift();if(uses.length>=limit)return false;uses.push(at);return true;};
}
export function createMedia({env=process.env,fetcher=fetch,now=Date.now}={}){
 const secret=randomBytes(32);
 const cache=new Map(),pending=new Map(),cooldown=new Map(),selection=new Map();
 const allowSearch=rateBucket(now,30,60_000);
 const allowTracking=rateBucket(now,20,60_000);
 const unsplashSearchQuota=rateBucket(now,35,60*60_000);
 const unsplashUseQuota=rateBucket(now,15,60*60_000);
 const makeTracking=(id,url)=>{
  const ref=Buffer.from(JSON.stringify({id,url,expires:now()+30*60_000})).toString('base64url');
  return ref+'.'+createHmac('sha256',secret).update(ref).digest('base64url');
 };
 function decodeTracking(token){
  if(typeof token!=='string'||token.length>1500||!/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]{43}$/.test(token))throw mediaError(400,'Choose the photo again from the search results.');
  const [ref,sig]=token.split('.'),expected=createHmac('sha256',secret).update(ref).digest();
  const got=Buffer.from(sig,'base64url');
  if(got.length!==expected.length||!timingSafeEqual(expected,got))throw mediaError(400,'Choose the photo again from the search results.');
  const data=JSON.parse(Buffer.from(ref,'base64url').toString());
  if(data.expires<now()||!downloadLocation(data.url,data.id))throw mediaError(400,'Search again before using this photo.');
  return data;
 }
 const configured=()=>({search:true,providers:['Openverse','Wikimedia Commons',...(env.UNSPLASH_ACCESS_KEY?['Unsplash']:[]),...(env.PEXELS_API_KEY?['Pexels']:[])]});
 const headers={Accept:'application/json','User-Agent':'Sitekind/0.7 (https://github.com/Shreyal-JS/sitekind)'};
 const providerHeaders=(p)=>p==='Unsplash'?{...headers,Authorization:'Client-ID '+env.UNSPLASH_ACCESS_KEY,'Accept-Version':'v1'}:p==='Pexels'?{...headers,Authorization:env.PEXELS_API_KEY}:headers;
 async function request(provider,url,{retry=false,tracking=false}={}){
  if(!tracking&&cooldown.get(provider)>now())throw mediaError(429,'Provider temporarily unavailable');
  let err;
  for(let i=0;i<(retry?2:1);i++){
   try{
    const r=await fetcher(url,{headers:providerHeaders(provider),signal:AbortSignal.timeout(provider==='Wikimedia Commons'?COMMONS_TIMEOUT:UPSTREAM_TIMEOUT),redirect:'error'});
    if(!r.ok){
     const remaining=r.headers.get('Retry-After');
     if(r.status===429||provider==='Unsplash'&&r.status===403){
      const delay=Number(remaining);
      if(!tracking)cooldown.set(provider,now()+Math.min(60*60_000,Math.max(30_000,delay>0?delay*1000:60_000)));
     }
     await r.body?.cancel().catch(()=>{});
     throw mediaError(r.status,'Media provider is temporarily unavailable');
    }
    const result=await readJson(r);
    if(!tracking&&provider==='Unsplash'&&r.headers.get('X-Ratelimit-Remaining')==='0')cooldown.set(provider,now()+60*60_000);
    return result;
   }catch(e){
    err=e;
    if(!retry||i===1||e?.status&&!RETRYABLE.has(e.status))break;
   }
  }
  throw err;
 }
 async function lookup(provider,p){
  const {kind,query,filter,page}=p;
  if(provider==='Openverse'){
   const r=await request(provider,searchURL(p),{retry:true});
   if(!Array.isArray(r.results))throw mediaError(502,'Unexpected provider response');
   return {assets:r.results.slice(0,PAGE_SIZE).map(a=>normalizeAsset(a,kind)),hasMore:Number(r.page_count)>page};
  }
  if(provider==='Wikimedia Commons'){
   const u=new URL('https://commons.wikimedia.org/w/api.php');
   u.search=new URLSearchParams({action:'query',generator:'search',gsrsearch:commonsFileQuery(query,kind),gsrnamespace:'6',gsrlimit:String(PAGE_SIZE),gsroffset:String((page-1)*PAGE_SIZE),prop:'imageinfo',iiprop:'url|mime|extmetadata',iiurlwidth:'400',format:'json'});
   const r=await request(provider,u);
   if(r.error)throw mediaError(502,'Unexpected provider response');
   return {assets:Object.values(r.query?.pages||{}).sort((a,b)=>(a.index??0)-(b.index??0)).slice(0,PAGE_SIZE).map(a=>normalizeCommons(a,kind)),hasMore:!!r.continue};
  }
  if(provider==='Unsplash'){
   if(!unsplashSearchQuota())throw mediaError(429,'Unsplash search quota reached');
   const u=new URL('https://api.unsplash.com/search/photos');
   u.search=new URLSearchParams({query,page:String(page),per_page:String(PAGE_SIZE),content_filter:'high'});
   const r=await request(provider,u);
   if(!Array.isArray(r.results))throw mediaError(502,'Unexpected provider response');
   return {assets:r.results.slice(0,PAGE_SIZE).map(a=>normalizeUnsplash(a,makeTracking)),hasMore:Number(r.total_pages)>page};
  }
  const u=new URL(kind==='video'?'https://api.pexels.com/videos/search':'https://api.pexels.com/v1/search');
  u.search=new URLSearchParams({query,per_page:String(PAGE_SIZE),page:String(page)});
  const r=await request(provider,u),raw=kind==='video'?r.videos:r.photos;
  if(!Array.isArray(raw))throw mediaError(502,'Unexpected provider response');
  return {assets:raw.slice(0,PAGE_SIZE).map(a=>normalizePexels(a,kind)),hasMore:!!r.next_page};
 }
 async function execute(p){
  const {kind,filter,page}=p;
  const providers=kind==='video'?['Wikimedia Commons']:['Openverse','Wikimedia Commons'];
  if(kind==='image'&&filter!=='public'&&env.UNSPLASH_ACCESS_KEY)providers.unshift('Unsplash');
  if((kind==='image'||kind==='video')&&filter!=='public'&&env.PEXELS_API_KEY)providers.push('Pexels');
  const unavailable=[];let sawResponse=false,timedOut=0,lastEmpty=null;
  for(const provider of providers){
   try{
    const r=await lookup(provider,p);
    const assets=r.assets.filter(a=>a&&(filter==='all'||(filter==='public'?PUBLIC:COMMERCIAL).has(a.license)));
    sawResponse=true;
    if(assets.length)return {assets:relevantFirst(assets,p.query),hasMore:r.hasMore&&page<20,provider,unavailable};
    if(r.hasMore&&!lastEmpty)lastEmpty=provider;
   }catch(e){if(e?.name==='TimeoutError'||e?.status===504)timedOut++;unavailable.push(provider);}
  }
  if(!sawResponse)throw mediaError(timedOut===providers.length?504:503,timedOut===providers.length?'Stock search timed out. Try again or search the source directly.':'Stock search providers are temporarily unavailable. Try again later or open the source links.');
  return {assets:[],hasMore:!!lastEmpty&&page<20,provider:lastEmpty,unavailable};
 }
 async function search(params){
  const p=searchParams(params),key=JSON.stringify({...p,query:p.query.toLowerCase()});
  const cached=cache.get(key);
  if(cached&&cached.expires>now())return cached.result;
  if(pending.has(key))return pending.get(key);
  if(pending.size>=4||!allowSearch())throw mediaError(429,'Stock search is busy. Try again shortly.');
  const job=execute(p).then(result=>{
   if(cache.size>=180)cache.delete(cache.keys().next().value);
   cache.set(key,{result,expires:now()+(result.unavailable.length?30_000:TTL)});
   return result;
  }).finally(()=>pending.delete(key));
  pending.set(key,job);
  return job;
 }
 async function track(token,eventId){
  if(!env.UNSPLASH_ACCESS_KEY)throw mediaError(503,'Unsplash is not configured');
  const ref=decodeTracking(token);
  if(typeof eventId!=='string'||!/^([a-f0-9]{8}-){1}[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(eventId))throw mediaError(400,'Invalid selection reference');
  const eventKey=ref.id+':'+eventId;
  if(selection.has(eventKey))return selection.get(eventKey);
  if(!allowTracking()||!unsplashUseQuota())throw mediaError(429,'Unsplash selection quota reached. Please try again later.');
  if(selection.size>=300)selection.delete(selection.keys().next().value);
  const event=request('Unsplash',ref.url,{tracking:true}).then(()=>({ok:true})).catch(()=>{
   selection.delete(eventKey);
   throw mediaError(503,'Unsplash could not confirm this selection. Try again.');
  });
  selection.set(eventKey,event);
  return event;
 }
 function send(res,status,data){
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(data));
 }
 async function handle(req,res,url){
  if(!['/api/media/capabilities','/api/media/search','/api/media/unsplash-use'].includes(url.pathname))return false;
  try{
   if(url.pathname==='/api/media/unsplash-use'){
    if(req.method!=='POST')throw mediaError(405,'Method not allowed');
    if(!/^application\/json(?:;|$)/i.test(String(req.headers['content-type'])))throw mediaError(415,'JSON required');
    const origin=req.headers.origin;
    if(!origin||!['http://localhost:5173','http://127.0.0.1:5173','http://localhost:4173','http://127.0.0.1:4173',env.SITEKIND_STUDIO_ORIGIN].includes(origin))throw mediaError(403,'Origin denied');
    let content='';
    for await(const chunk of req){content+=chunk;if(Buffer.byteLength(content)>2000)throw mediaError(413,'Request too large');}
    let body;try{body=JSON.parse(content)}catch{throw mediaError(400,'Invalid JSON')}
    send(res,200,await track(body?.tracking,body?.eventId));
   }else{
    if(req.method!=='GET')throw mediaError(405,'Method not allowed');
    send(res,200,url.pathname.endsWith('/capabilities')?configured():await search(fromReq(url)));
   }
  }catch(e){send(res,e?.status??503,e?.status?{error:e.message}:{error:'Stock search is temporarily unavailable.'});}
  return true;
 }
 return {handle,search,track,configured};
}
