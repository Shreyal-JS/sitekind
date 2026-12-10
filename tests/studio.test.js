import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {createStudio} from '../server/studio.mjs';
import {hashStudioPassword} from '../server/studio-auth.mjs';

const password='only for test use, not a real secret';
const hash=await hashStudioPassword(password);
const origin='http://127.0.0.1:4173';
async function fixture(t, options={}) {
 const env={SITEKIND_STUDIO_ENABLED:'yes',SITEKIND_STUDIO_LOCAL_HTTP:'yes',SITEKIND_STUDIO_ORIGIN:origin,SITEKIND_STUDIO_ADMIN_HASH:hash,SITEKIND_DB_PATH:':memory:',...options.env};
 const studio=createStudio({...options,env});
 const http=createServer(async(req,res)=>{
  if(!await studio.handle(req,res,new URL(req.url,'http://127.0.0.1'))){res.statusCode=404;res.end()}
 });
 // Idempotent teardown: stop HTTP, close idle/active sockets, then release SQLite.
 let closing;
 const close=()=>closing??=(async()=>{
  try{
   if(http.listening){
    await new Promise((resolve,reject)=>{
     http.close(error=>error?reject(error):resolve());
     http.closeAllConnections();
    });
   }
  }finally{studio.close()}
 })();
 t.after(close);
 http.listen(0,'127.0.0.1');
 await once(http,'listening');
 const call=async(path,{method='GET',cookie,body,source=origin}={})=>{
  const headers={Origin:source};
  if(body!==undefined)headers['Content-Type']='application/json';
  if(cookie)headers.Cookie=cookie;
  const response=await fetch('http://127.0.0.1:'+http.address().port+'/api/studio'+path,{method,headers,signal:AbortSignal.timeout(10000),body:body===undefined?undefined:JSON.stringify(body)});
  return {status:response.status,headers:response.headers,body:await response.json()};
 };
 return {studio,call,close};
}
const lead=(overrides={})=>({requestId:randomUUID(),name:'Test User',email:'test@example.invalid',scope:'Full website',consent:true,requirements:'Make a clear landing page',...overrides});
async function login(call){
 const r=await call('/login',{method:'POST',body:{password}});
 assert.equal(r.status,200);
 const value=r.headers.get('set-cookie');
 assert.match(value,/HttpOnly/);assert.match(value,/SameSite=Strict/);assert.match(value,/Path=\/api\/studio/);
 return value.split(';')[0];
}

test('consented website and feature enquiries are persisted privately, filtered, and updated by an owner',async t=>{
 const {call}=await fixture(t);
 assert.equal((await call('/capabilities')).body.enabled,true);
 assert.equal((await call('/leads')).status,401);
 const r=await call('/enquiries',{method:'POST',body:lead({includeBrief:false,brief:{private:'not included'}})});
 assert.equal(r.status,201);assert.equal(r.body.saved,true);
 const f=await call('/enquiries',{method:'POST',body:lead({scope:'Selected features only',requirements:'',features:['Dashboard'],includeBrief:true,brief:{project:'Demo brief',description:'Example',drafts:{Home:'Testing only'}}})});
 assert.equal(f.status,201);
 assert.equal((await call('/leads/'+f.body.id,{method:'PATCH',body:{status:'closed'}})).status,401);
 assert.equal((await call('/login',{method:'POST',body:{password:'wrong password'}})).status,401);
 const cookie=await login(call);
 const rows=await call('/leads',{cookie});
 assert.equal(rows.headers.get('cache-control'),'no-store');
 assert.equal(rows.body.leads.length,2);
 assert.equal(rows.body.leads.find(x=>x.id===r.body.id).brief,null);
 assert.equal(rows.body.leads.find(x=>x.id===f.body.id).brief.drafts.Home,'Testing only');
 assert.equal((await call('/leads/'+f.body.id,{method:'PATCH',cookie,body:{status:'closed'}})).status,200);
 assert.equal((await call('/leads?status=closed',{cookie})).body.leads[0].id,f.body.id);
 assert.equal((await call('/logout',{method:'POST',cookie})).status,200);
 assert.equal((await call('/leads',{cookie})).status,401);
});

test('invalid input, wrong-origin attempts and duplicate references never create extra leads',async t=>{
 const {call}=await fixture(t);
 assert.equal((await call('/enquiries',{method:'POST',body:lead({consent:false})})).status,400);
 assert.equal((await call('/enquiries',{method:'POST',body:lead({scope:'Selected features only',requirements:'',features:[]})})).status,400);
 assert.equal((await call('/login',{method:'POST',source:'https://elsewhere.invalid',body:{password}})).status,403);
 const request=lead();
 const submitted=await call('/enquiries',{method:'POST',body:request});
 const retry=await call('/enquiries',{method:'POST',body:request});
 assert.equal(retry.status,200);assert.equal(retry.body.id,submitted.body.id);
 assert.equal((await call('/enquiries',{method:'POST',body:{...request,name:'Changed'}})).status,409);
 const cookie=await login(call);
 assert.equal((await call('/leads',{cookie})).body.leads.length,1);
});

test('outbox retries without changing the saved lead and displays provider acceptance accurately',async t=>{
 let now=Date.UTC(2026,0,1);
 const calls=[], {call,studio}=await fixture(t,{clock:()=>now,send:async message=>{calls.push(message);if(calls.length===1)throw Error('provider unavailable')}});
 const saved=await call('/enquiries',{method:'POST',body:lead()});
 assert.equal(saved.status,201);
 const cookie=await login(call);
 await studio.processOutbox();
 assert.equal(calls.length,1);
 assert.deepEqual(calls[0],{id:saved.body.id,scope:'Full website'});
 assert.equal((await call('/leads',{cookie})).body.leads[0].notification,'pending');
 now+=61000;
 await studio.processOutbox();
 await studio.processOutbox();
 assert.equal(calls.length,2);
 assert.equal((await call('/leads',{cookie})).body.leads[0].notification,'sent');
 now+=9*3600000;
 assert.equal((await call('/session',{cookie})).status,401);
});

test('notifications default to disabled and enabling Studio without owner configuration fails closed',async t=>{
 const {call}=await fixture(t,{env:{SITEKIND_STUDIO_ENABLED:'no'}});
 assert.deepEqual((await call('/capabilities')).body,{enabled:false,notifications:false,feedback:false,analytics:false});
 assert.equal((await call('/enquiries',{method:'POST',body:lead()})).status,503);
 assert.throws(()=>createStudio({env:{SITEKIND_STUDIO_ENABLED:'yes'}}),/ADMIN_HASH/);
});

test('SQLite persists across server restart', {timeout:30000}, async t=>{
 const dir=await mkdtemp(join(tmpdir(),'sitekind-studio-test-'));
 const db=join(dir,'studio.sqlite');
 let first,reopened;
 try{
  first=await fixture(t,{env:{SITEKIND_DB_PATH:db}});
  const res=await first.call('/enquiries',{method:'POST',body:lead()});
  assert.equal(res.status,201);
  await first.close(); // Simulate an actual shutdown before reopening the file.
  reopened=await fixture(t,{env:{SITEKIND_DB_PATH:db}});
  const cookie=await login(reopened.call);
  assert.equal((await reopened.call('/leads',{cookie})).body.leads[0].id,res.body.id);
 }finally{
  // All handles must be released before Windows can unlink the database.
  try{await reopened?.close()}finally{
   try{await first?.close()}finally{
    await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
   }
  }
 }
});

test('feedback is explicitly enabled, consented, private and deletable',async t=>{
 const {call}=await fixture(t,{env:{SITEKIND_FEEDBACK_ENABLED:'yes'}});
 const body={consent:true,category:'Bug',rating:3,message:'Synthetic feedback'};
 assert.equal((await call('/capabilities')).body.feedback,true);
 assert.equal((await call('/feedback',{method:'POST',body:{...body,consent:false}})).status,400);
 assert.equal((await call('/feedback',{method:'POST',body,source:'https://other.invalid'})).status,403);
 const saved=await call('/feedback',{method:'POST',body});assert.equal(saved.status,201);
 assert.equal((await call('/feedback')).status,401);
 assert.equal((await call('/feedback/'+saved.body.id,{method:'DELETE'})).status,401);
 const cookie=await login(call);assert.equal((await call('/feedback',{cookie})).body.feedback[0].message,body.message);
 assert.equal((await call('/feedback/'+saved.body.id,{method:'DELETE',cookie})).status,200);
 assert.equal((await call('/feedback',{cookie})).body.feedback.length,0);
 const entry=await call('/enquiries',{method:'POST',body:lead()});
 assert.equal((await call('/leads/'+entry.body.id,{method:'DELETE',cookie})).status,200);
 assert.equal((await call('/leads',{cookie})).body.leads.length,0);
});
test('feedback defaults to disabled even if Studio enabled',async t=>{const {call}=await fixture(t);assert.equal((await call('/feedback',{method:'POST',body:{consent:true,category:'Bug',rating:4,message:'Test'}})).status,503)});

test('aggregate analytics requires consent and owner read access; no arbitrary payload',async t=>{
 const {call}=await fixture(t,{env:{SITEKIND_ANALYTICS_ENABLED:'yes'}});
 const body={event:'project_started',consent:true};
 assert.equal((await call('/capabilities')).body.analytics,true);
 assert.equal((await call('/metrics',{method:'POST',body:{...body,consent:false}})).status,400);
 assert.equal((await call('/metrics',{method:'POST',body:{...body,prompt:'not allowed'}})).status,400);
 assert.equal((await call('/metrics',{method:'POST',body:{...body,event:'unknown'}})).status,400);
 assert.equal((await call('/metrics',{method:'POST',body})).status,200);
 assert.equal((await call('/metrics',{method:'POST',body})).status,200);
 assert.equal((await call('/metrics')).status,401);
 const cookie=await login(call);const r=await call('/metrics',{cookie});assert.equal(r.body.days.length,1);assert.equal(r.body.days[0].count,2);assert.deepEqual(Object.keys(r.body.days[0]).sort(),['count','day','event']);
});
