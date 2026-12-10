import {parse} from 'parse5';
import {lookup} from 'node:dns/promises';
import https from 'node:https';
import ipaddr from 'ipaddr.js';
import robotsParser from 'robots-parser';

const USER_AGENT='SitekindResearch';
const PAGE_MAX=512_000;
const ROBOTS_MAX=96_000;
const clean=(value,max=260)=>String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
const kids=(node)=>node.childNodes??[];
const attrs=(node)=>Object.fromEntries((node.attrs??[]).map(a=>[a.name,a.value]));
function textFrom(node){
 if(['script','style','template','noscript'].includes(node.tagName))return '';
 return node.nodeName==='#text'?node.value:kids(node).map(textFrom).join(' ');
}
const unique=(entries,max)=>[...new Set(entries.filter(Boolean))].slice(0,max);

export function analyzeHtml(html,source,checkedAt=new Date().toISOString()){
 if(typeof html!=='string'||Buffer.byteLength(html)>PAGE_MAX)throw Error('HTML exceeds the size limit.');
 const document=parse(html);
 const headings=[],navigation=[];
 let title='',description='',lang='',canonical='';
 const base=new URL(source);
 const publicLink=(href)=>{try{const u=new URL(href,base);return u.origin===base.origin&&!u.username&&!u.password?u.pathname:''}catch{return ''}};
 const queue=[[document,false]];
 while(queue.length){
  const [node,inNav]=queue.pop();
  const a=attrs(node),tag=node.tagName;
  if(tag==='html'&&!lang)lang=clean(a.lang,30);
  if(tag==='title'&&!title)title=clean(textFrom(node));
  if(tag==='meta'&&String(a.name??'').toLowerCase()==='description'&&!description)description=clean(a.content,350);
  if(tag==='link'&&a.rel?.toLowerCase()==='canonical'&&a.href&&!canonical)canonical=publicLink(a.href);
  if(/^h[1-6]$/.test(tag??'')&&headings.length<40){
   const label=clean(textFrom(node)); if(label)headings.push({level:Number(tag[1]),text:label});
  }
  if(inNav&&tag==='a'&&navigation.length<25&&a.href){
   const path=publicLink(a.href),label=clean(textFrom(node),90);
   if(path&&label)navigation.push({label,path});
  }
  if(!['script','style','template','noscript'].includes(tag))for(let i=kids(node).length-1;i>=0;i--)queue.push([kids(node)[i],inNav||tag==='nav'||a.role==='navigation']);
 }
 const observations=[];
 if(!title)observations.push('No page title was found in the downloaded HTML.');
 if(!description)observations.push('No meta description was found.');
 const h1=headings.filter(h=>h.level===1).length;
 if(h1!==1)observations.push(h1===0?'No H1 was found.':'Multiple H1 elements were found; review heading structure.');
 if(!navigation.length)observations.push('No internal links were found inside a navigation landmark.');
 return {source,checkedAt,title,description,language:lang,canonicalPath:canonical,headings,navigation,observations,
  limits:'One static HTML page. No JavaScript, subpages, performance tests or private content.'};
}

export const configuredHosts=(value)=>unique(String(value??'').split(',').map(x=>x.trim().toLowerCase()).filter(x=>/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/.test(x)),30);
export function researchURL(input,allow){
 if(typeof input!=='string'||input.length>500)throw Error('Enter an allowed public HTTPS page URL.');
 let url;try{url=new URL(input)}catch{throw Error('Enter an allowed public HTTPS page URL.')}
 if(url.protocol!=='https:'||url.port||url.username||url.password||url.search||url.hash||!allow.includes(url.hostname))
  throw Error('Use an allowlisted HTTPS hostname, without credentials, query strings or fragments.');
 return url;
}

export async function approvedAddresses(host,resolver=lookup){
 let timer;
 try{
  const records=await Promise.race([resolver(host,{all:true,verbatim:true}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Public DNS lookup timed out.')),3000);})]);
  if(!records.length||records.some(({address})=>{try{return ipaddr.process(address).range()!=='unicast'}catch{return true}}))throw Error('The host did not resolve exclusively to public addresses.');
  return records;
 }finally{clearTimeout(timer)}
}

export function fetchPublicPage(url,records,maxBytes){
 return new Promise((resolve,reject)=>{
  let total=0;const chunks=[];
  const req=https.request(url,{method:'GET',agent:false,headers:{'User-Agent':USER_AGENT,'Accept-Encoding':'identity','Accept':'text/html,text/plain;q=0.9'},
   lookup:(_host,options,done)=>options.all?done(null,records):done(null,records[0].address,records[0].family)},res=>{
   const type=String(res.headers['content-type']??'').split(';')[0].trim().toLowerCase();
   const code=res.statusCode??0;
   if(code!==200){res.destroy();resolve({code,type,body:''});return;}
   if(res.headers['content-encoding']&&!/^identity$/i.test(String(res.headers['content-encoding']))){res.destroy();reject(Error('The page returned unsupported compressed content.'));return;}
   if(Number(res.headers['content-length']??0)>maxBytes){res.destroy();reject(Error('The response is too large.'));return;}
   res.on('data',chunk=>{total+=chunk.length;if(total>maxBytes){res.destroy(Error('The response is too large.'));return;}chunks.push(chunk);});
   res.on('error',reject);
   res.on('end',()=>resolve({code,type,body:Buffer.concat(chunks).toString('utf8')}));
  });
  const timer=setTimeout(()=>req.destroy(Error('The page took too long to respond.')),7000);
  req.on('close',()=>clearTimeout(timer));
  req.on('error',reject);
  req.end();
 });
}
export async function researchPage(input,hosts,{resolve=approvedAddresses,request=fetchPublicPage}={}){
 const url=researchURL(input,hosts);
 const records=await resolve(url.hostname);
 const robotsURL=new URL('/robots.txt',url);
 const rules=await request(robotsURL,records,ROBOTS_MAX);
 if(rules.code===200){
   if(rules.type!=='text/plain')throw Error('The site’s automated access policy could not be confirmed.');
   if(robotsParser(robotsURL.href,rules.body).isAllowed(url.href,USER_AGENT)===false)throw Error('This page disallows automated access.');
 }else if(rules.code!==404&&rules.code!==410)throw Error('The site’s automated access policy could not be confirmed.');
 const page=await request(url,records,PAGE_MAX);
 if(page.code!==200||page.type!=='text/html')throw Error('The site did not return a public HTML page. Redirects are not followed.');
 return analyzeHtml(page.body,url.href);
}

export function createResearch({env=process.env}={}){
 const hosts=configuredHosts(env.SITEKIND_RESEARCH_HOSTS);
 let active=false,last=0;
 return async function handle(req,res,url){
  if(url.pathname!=='/api/research')return false;
  const send=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));};
  if(req.method!=='GET'){send(405,{error:'Method not allowed.'});return true;}
  if(!url.searchParams.has('url')){send(200,{hosts});return true;}
  if(!hosts.length){send(503,{error:'Public website research is not configured.'});return true;}
  if(active||Date.now()-last<2500){send(429,{error:'Wait a moment before analyzing another page.'});return true;}
  try{
   active=true;last=Date.now();
   send(200,await researchPage(url.searchParams.get('url'),hosts));
  }catch(e){send(422,{error:e instanceof Error?clean(e.message,150):'Public website analysis failed.'});}
  finally{active=false;}
  return true;
 };
}
