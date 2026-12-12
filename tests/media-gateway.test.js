import {createServer} from 'node:http';
import {once} from 'node:events';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMedia} from '../server/media.mjs';

const headers={'content-type':'application/json'};
const reply=(j,status=200,extra={})=>new Response(JSON.stringify(j),{status,headers:{...headers,...extra}});
const photo={id:'test-1',alt_description:'Cocoa beans on a tray',links:{html:'https://unsplash.com/photos/test-1',download_location:'https://api.unsplash.com/photos/test-1/download?ixid=fixture'},urls:{regular:'https://images.unsplash.com/photo?ixid=fixture&fm=jpg',small:'https://images.unsplash.com/photo?ixid=fixture&w=400'},user:{name:'Example photographer',links:{html:'https://unsplash.com/@example'}}};
const common={pageid:1,title:'File:Repair.jpg',imageinfo:[{mime:'image/jpeg',url:'https://upload.wikimedia.org/example.jpg',descriptionurl:'https://commons.wikimedia.org/wiki/File:Repair.jpg',extmetadata:{LicenseShortName:{value:'CC BY-SA 4.0'},LicenseUrl:{value:'https://creativecommons.org/licenses/by-sa/4.0/'},Artist:{value:'<a>Example maker</a>'}}}]};
const eventId='01234567-8901-4abc-bcde-123456789012';
const q={kind:'image',filter:'commercial',query:'cocoa beans',page:1};

test('configured Unsplash keeps hotlink URLs, credits both parties and tracks explicit selection once',async()=>{
 const calls=[];
 const media=createMedia({env:{UNSPLASH_ACCESS_KEY:'fixture-only'},fetcher:async(input,options)=>{
  const u=new URL(input); calls.push(u.href);
  assert.equal(u.host,'api.unsplash.com');assert.equal(options.headers.Authorization,'Client-ID fixture-only');assert.equal(options.redirect,'error');
  if(u.pathname.endsWith('/download')){assert.equal(u.searchParams.get('ixid'),'fixture');return reply({url:'not used'});}
  assert.equal(u.searchParams.get('content_filter'),'high');
  return reply({total_pages:2,results:[photo,{...photo,id:'plus',premium:true}]});
 }});
 const r=await media.search(q);const a=r.assets[0];
 assert.equal(r.assets.length,1);assert.equal(r.provider,'Unsplash');assert.equal(a.url,photo.urls.regular);assert.equal(a.thumbnail,photo.urls.small);
 assert.match(a.creatorUrl,/utm_source=sitekind/);assert.match(a.sourceUrl,/utm_medium=referral/);
 assert.equal(calls.length,1,'search must not be reported as a download');
 await assert.rejects(()=>media.track(a.tracking.slice(0,-4)+'zzzz',eventId),/Choose the photo/);
 await Promise.all([media.track(a.tracking,eventId),media.track(a.tracking,eventId)]);
 assert.equal(calls.length,2);
 assert.equal(calls[1],'https://api.unsplash.com/photos/test-1/download?ixid=fixture');
 assert.doesNotMatch(JSON.stringify(r),/fixture-only/);
});
test('Openverse 504 retries exactly once, then uses Commons and caches short-lived fallback',async()=>{
 let at=0;const calls=[];
 const media=createMedia({env:{},now:()=>at,fetcher:async(input)=>{
  const u=new URL(input);calls.push(u.host);
  if(u.host==='api.openverse.org')return reply({},504);
  assert.equal(u.host,'commons.wikimedia.org');
  assert.equal(u.searchParams.get('gsrsearch'),'cocoa beans filetype:bitmap');
  return reply({query:{pages:{'1':common}}});
 }});
 const result=await media.search(q);
 assert.deepEqual(calls,['api.openverse.org','api.openverse.org','commons.wikimedia.org']);
 assert.equal(result.provider,'Wikimedia Commons');
 assert.equal(result.assets[0].creator,'Example maker');assert.equal(result.assets[0].license,'by-sa');
 assert.deepEqual(result.unavailable,['Openverse']);
 assert.deepEqual(await media.search({...q,query:' cocoa  beans '}),result);
 assert.equal(calls.length,3);
 at=31_000;
 await media.search(q);
 assert.equal(calls.length,6);
 assert.deepEqual(media.configured().providers,['Openverse','Wikimedia Commons']);
});
test('empty or failed sources never fabricate results and public domain excludes Unsplash',async()=>{
 const calls=[];
 const media=createMedia({env:{UNSPLASH_ACCESS_KEY:'fixture-only'},fetcher:async(input)=>{
  const u=new URL(input);calls.push(u.host);
  if(u.host==='api.openverse.org')return reply({page_count:1,results:[]});
  return reply({});
 }});
 const r=await media.search({...q,filter:'public'});
 assert.deepEqual(r.assets,[]);assert.equal(r.provider,null);assert.ok(!calls.includes('api.unsplash.com'));
 await assert.rejects(()=>media.search({...q,page:21}),/valid media/);
 const broken=createMedia({env:{},fetcher:async()=>reply({},504)});
 await assert.rejects(()=>broken.search(q),e=>e.status===504&&/timed out/.test(e.message));
});
test('video search uses Commons video metadata rather than the photo-only Unsplash API',async()=>{
 const media=createMedia({env:{UNSPLASH_ACCESS_KEY:'fixture-only'},fetcher:async(input)=>{
  const u=new URL(input);
  assert.equal(u.host,'commons.wikimedia.org');assert.equal(u.searchParams.get('gsrsearch'),'cocoa beans filetype:video');
  return reply({query:{pages:{'1':{...common,title:'File:Repair.webm',imageinfo:[{...common.imageinfo[0],mime:'video/webm',url:'https://upload.wikimedia.org/example.webm'}]}}}});
 }});
 const r=await media.search({...q,kind:'video'});
 assert.equal(r.assets[0].kind,'video');
});
test('Unsplash 35-per-hour search budget does not affect the automatic fallback',async()=>{
 let unsplash=0, at=0;
 const media=createMedia({env:{UNSPLASH_ACCESS_KEY:'fixture-only'},now:()=>at,fetcher:async(input)=>{
  if(new URL(input).host==='api.unsplash.com'){unsplash++;return reply({total_pages:1,results:[photo]});}
  return reply({results:[{id:'fallback',url:'https://example.org/p.jpg',foreign_landing_url:'https://example.org/p',license:'cc0',license_url:'https://creativecommons.org/publicdomain/zero/1.0/'}]});
 }});
 for(const query of Array.from({length:35},(_,n)=>'subject '+n)){at+=2200;await media.search({...q,query});}
 assert.equal(unsplash,35);
 at+=2200;
 assert.equal((await media.search({...q,query:'new subject'})).provider,'Openverse');
 assert.equal(unsplash,35);
});
test('gateway routes expose responses and validate explicit Unsplash selection via HTTP',async t=>{
 const media=createMedia({env:{UNSPLASH_ACCESS_KEY:'fixture'},fetcher:async input=>new URL(input).pathname.endsWith('/download')?reply({url:'unused'}):reply({results:[photo]})});
 const app=createServer(async(req,res)=>{
  const called=await media.handle(req,res,new URL(req.url,'http://127.0.0.1'));
  if(!called){res.writeHead(404);res.end();}
 });
 app.listen(0,'127.0.0.1');
 await once(app,'listening');
 t.after(()=>new Promise(resolve=>app.close(resolve)));
 const url='http://127.0.0.1:'+app.address().port;
 const feature=await fetch(url+'/api/media/capabilities');
 assert.deepEqual((await feature.json()).providers,['Openverse','Wikimedia Commons','Unsplash']);
 const failed=await fetch(url+'/api/media/search?kind=bogus&query=honey');
 assert.equal(failed.status,400);
 await failed.arrayBuffer();
 const search=await (await fetch(url+'/api/media/search?kind=image&query=honey')).json();
 const tracking=search.assets[0].tracking;
 const opts={method:'POST',headers:{...headers,Origin:'http://127.0.0.1:5173'},body:JSON.stringify({tracking,eventId})};
 const rejected=await fetch(url+'/api/media/unsplash-use',{...opts,headers:{...headers,Origin:'https://unrelated.invalid'}});
 assert.equal(rejected.status,403);
 await rejected.arrayBuffer();
 const sent=await fetch(url+'/api/media/unsplash-use',opts);
 assert.equal(sent.status,200);
 assert.deepEqual(await sent.json(),{ok:true});
});
test('illustrations use key-free provider-specific filters and save as images',async()=>{
 const calls=[];
 const media=createMedia({env:{UNSPLASH_ACCESS_KEY:'not-used',PEXELS_API_KEY:'not-used'},fetcher:async input=>{
  const u=new URL(input);calls.push(u.host);
  if(u.host==='api.openverse.org'){
   assert.equal(u.pathname,'/v1/images/');
   assert.equal(u.searchParams.get('category'),'illustration');
   return reply({results:[{id:'photo',category:'photograph',url:'https://example.org/p.jpg',foreign_landing_url:'https://example.org/p',license:'cc0',license_url:'https://creativecommons.org/publicdomain/zero/1.0/'}]});
  }
  assert.equal(u.host,'commons.wikimedia.org');
  assert.equal(u.searchParams.get('gsrsearch'),'honeycomb filetype:drawing');
  return reply({query:{pages:{'1':common,'2':{...common,pageid:2,title:'File:Honeycomb.svg',imageinfo:[{...common.imageinfo[0],mime:'image/svg+xml',url:'https://upload.wikimedia.org/honeycomb.svg',extmetadata:{...common.imageinfo[0].extmetadata,LicenseUrl:{value:'http://creativecommons.org/licenses/by-sa/4.0/'}}}]}}}});
 }});
 const r=await media.search({kind:'illustration',query:'honeycomb',filter:'commercial',page:1});
 assert.deepEqual(calls,['api.openverse.org','commons.wikimedia.org']);
 assert.equal(r.assets.length,1);
 assert.deepEqual([r.assets[0].kind,r.assets[0].title,r.assets[0].creator,r.assets[0].license],['image','Honeycomb.svg','Example maker','by-sa']);
 assert.equal(r.assets[0].licenseUrl,'https://creativecommons.org/licenses/by-sa/4.0/');
});
