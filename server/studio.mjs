import {DatabaseSync} from 'node:sqlite';
import {chmodSync,mkdirSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {validHash,verifyStudioPassword,makeSession,sessionKey,readSession,sessionCookie} from './studio-auth.mjs';

const SESSION_SECONDS = 8 * 60 * 60;
const statuses = ['new','in_review','closed'];
const scopes = ['Full website','Selected features only'];
const validEmail = s => typeof s === 'string' && s.length <= 254 && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(s);
const validID = s => typeof s === 'string' && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(s);
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
class StudioError extends Error { constructor(status,message){super(message);this.status=status;} }
const bad = message => new StudioError(400,message);
function field(value,max,label,optional=true){
  if ((value===undefined||value==='')&&optional) return '';
  if (typeof value!=='string' || value.length>max || (!optional&&!value.trim())) throw bad('Check '+label+'.');
  return value.trim();
}
function cleanLead(input) {
  if(!object(input) || input.consent!==true) throw bad('Consent is required.');
  if(!validID(input.requestId)) throw bad('Invalid request reference.');
  const name=field(input.name,100,'your name',false),email=field(input.email,254,'your email',false);
  if(!validEmail(email)) throw bad('Enter a valid email address.');
  if(!scopes.includes(input.scope)) throw bad('Choose a hiring scope.');
  const requirements=field(input.requirements,4000,'your requirements');
  const features=input.features===undefined?[]:input.features;
  if(!Array.isArray(features)||features.length>40) throw bad('Check your selected features.');
  const selected=[...new Set(features.map(x=>field(x,120,'your selected features',false)))];
  if(input.scope==='Selected features only'&&!requirements&&!selected.length) throw bad('Select a feature or describe what you need.');
  let brief=null;
  if(input.includeBrief===true) {
    if(!object(input.brief)||!object(input.brief.drafts)) throw bad('Check the optional project brief.');
    const entries=Object.entries(input.brief.drafts);
    if(entries.length>60) throw bad('The optional brief is too large.');
    brief={project:field(input.brief.project,140,'the project name'),description:field(input.brief.description,4000,'the project description'),drafts:Object.fromEntries(entries.map(([key,value])=>[field(key,120,'a page name',false),field(value,6000,'a page draft')]))};
    if(Buffer.byteLength(JSON.stringify(brief))>45000) throw bad('The optional brief is too large. Uncheck the brief to submit without it.');
  }
  return {requestId:input.requestId,name,email,scope:input.scope,requirements,features:selected,budget:field(input.budget,120,'your budget'),timeline:field(input.timeline,120,'your timeline'),brief};
}

async function readJSON(req) {
  if (!/^application\/json(?:;|$)/i.test(String(req.headers['content-type']))) throw new StudioError(415,'JSON required.');
  const chunks=[]; let size=0;
  if(Number(req.headers['content-length'])>60000) throw new StudioError(413,'Request is too large.');
  for await (const chunk of req) {
    size+=chunk.length;
    if(size>60000) throw new StudioError(413,'Request is too large.');
    chunks.push(chunk);
  }
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw bad('Invalid JSON.');}
}
function limiter(limit,window){
  const buckets=new Map();
  return (key,now)=>{
    for (const [k,entry] of buckets) if(entry.until<=now) buckets.delete(k);
    if(!buckets.has(key)) {
      if(buckets.size>=4096) throw new StudioError(429,'Too many requests. Try again later.');
      buckets.set(key,{count:0,until:now+window});
    }
    if(++buckets.get(key).count>limit) throw new StudioError(429,'Too many requests. Try again later.');
  };
}
function transport(env,fetcher) {
  if(env.SITEKIND_EMAIL_ENABLED!=='yes') return null;
  if(!env.RESEND_API_KEY || !validEmail(env.SITEKIND_NOTIFY_TO) || !validEmail(env.SITEKIND_NOTIFY_FROM)) throw Error('Configure the Resend key and dedicated sender/recipient before enabling notifications.');
  return async ({id,scope})=>{
    const result=await fetcher('https://api.resend.com/emails',{
      method:'POST',signal:AbortSignal.timeout(8000),
      headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'sitekind-lead-'+id},
      body:JSON.stringify({from:env.SITEKIND_NOTIFY_FROM,to:[env.SITEKIND_NOTIFY_TO],subject:'New Sitekind enquiry',text:'A '+scope+' enquiry was saved. Reference: '+id+'\nSign in to the private Studio dashboard to review it.'})
    });
    if(!result.ok) throw Error('Notification provider did not accept the message.');
  };
}

/** Pass env secrets from the server only. Fake send and clock are injectable for tests. */
export function createStudio({env=process.env,fetcher=fetch,send,clock=Date.now}={}) {
  const enabled=env.SITEKIND_STUDIO_ENABLED==='yes';
  const feedbackEnabled=enabled&&env.SITEKIND_FEEDBACK_ENABLED==='yes';
  const analyticsEnabled=enabled&&env.SITEKIND_ANALYTICS_ENABLED==='yes';
  const metricNames=['workspace_opened','project_started','showcase_opened','project_exported'];
  const consumeMetrics=limiter(120,60*60*1000);
  const insecure=env.SITEKIND_STUDIO_LOCAL_HTTP==='yes';
  const origin=env.SITEKIND_STUDIO_ORIGIN;
  const hash=env.SITEKIND_STUDIO_ADMIN_HASH;
  let db=null, email=null;
  const consumeLogin=limiter(6,15*60*1000),consumeSubmit=limiter(12,10*60*1000);
  if(enabled) {
    if(!validHash(hash)) throw Error('Set SITEKIND_STUDIO_ADMIN_HASH before enabling private Studio.');
    if(!insecure && (!origin || new URL(origin).origin!==origin || !origin.startsWith('https://'))) throw Error('Set an exact HTTPS SITEKIND_STUDIO_ORIGIN or opt into loopback-only local HTTP.');
    if(insecure&&origin&&!/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin)) throw Error('Local HTTP Studio origin must be loopback.');
    const file=env.SITEKIND_DB_PATH||'.sitekind-private/studio.sqlite';
    if(file!==':memory:') mkdirSync(dirname(resolve(file)),{recursive:true,mode:0o700});
    email=send??transport(env,fetcher);
    db=new DatabaseSync(file);
    if(file!==':memory:' && process.platform!=='win32') chmodSync(file,0o600);
    db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS studio_leads(id TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, signature TEXT NOT NULL, created INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','in_review','closed')), payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS studio_sessions(key TEXT PRIMARY KEY, expiry INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS studio_outbox(lead_id TEXT PRIMARY KEY REFERENCES studio_leads(id) ON DELETE CASCADE, state TEXT NOT NULL CHECK(state IN ('pending','sending','sent','failed')), attempts INTEGER NOT NULL DEFAULT 0, due INTEGER NOT NULL, sent INTEGER);
      CREATE TABLE IF NOT EXISTS studio_metrics(day TEXT NOT NULL,event TEXT NOT NULL,count INTEGER NOT NULL CHECK(count>=0),PRIMARY KEY(day,event));
      CREATE TABLE IF NOT EXISTS studio_feedback(id TEXT PRIMARY KEY, created INTEGER NOT NULL, category TEXT NOT NULL, rating INTEGER NOT NULL, message TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS studio_leads_status_created ON studio_leads(status,created DESC);`);
  }
  const remote = req => String(req.socket.remoteAddress||'unknown');
  const allowOrigin = req => {
    const actual=req.headers.origin;
    if(!actual || !(origin ? actual===origin : insecure&&/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(actual))) throw new StudioError(403,'Request origin rejected.');
  };
  const authenticate=req=>{
    const token=readSession(req.headers.cookie);
    if(!token||!db.prepare('SELECT 1 FROM studio_sessions WHERE key=? AND expiry>?').get(sessionKey(token),clock())) throw new StudioError(401,'Admin sign-in required.');
    return token;
  };
  const summary=row=>{
    const {name,email,scope,budget,timeline,requirements,features,brief}=JSON.parse(row.payload);
    return {id:row.id,created:row.created,status:row.status,notification:row.notification??'disabled',name,email,scope,budget,timeline,requirements,features,brief};
  };
  const response=(res,status,data,extra={})=>{res.writeHead(status,{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra});res.end(JSON.stringify(data));};
  let dispatching=false;
  async function processOutbox(){
    if(!db||!email||dispatching) return;
    dispatching=true;
    try {
      const now=clock();
      db.prepare("UPDATE studio_outbox SET state='pending' WHERE state='sending' AND due<=?").run(now);
      const pending=db.prepare("SELECT o.lead_id,o.attempts,l.payload FROM studio_outbox o JOIN studio_leads l ON l.id=o.lead_id WHERE o.state='pending' AND o.due<=? ORDER BY o.due LIMIT 10").all(now);
      for (const row of pending) {
        const reserved=db.prepare("UPDATE studio_outbox SET state='sending',attempts=attempts+1,due=? WHERE lead_id=? AND state='pending' AND due<=?").run(now+30000,row.lead_id,now);
        if(!reserved.changes) continue;
        try {
          await email({id:row.lead_id,scope:JSON.parse(row.payload).scope});
          db.prepare("UPDATE studio_outbox SET state='sent', sent=? WHERE lead_id=?").run(clock(),row.lead_id);
        } catch {
          db.prepare('UPDATE studio_outbox SET state=?,due=? WHERE lead_id=?').run(row.attempts>=4?'failed':'pending',clock()+60_000*2**row.attempts,row.lead_id);
        }
      }
    } finally {dispatching=false;}
  }

  async function handle(req,res,url) {
    if(!url.pathname.startsWith('/api/studio/')) return false;
    const path=url.pathname.slice(11),method=req.method;
    try {
      if(method==='GET'&&path==='/capabilities') {response(res,200,{enabled,notifications:!!email,feedback:feedbackEnabled,analytics:analyticsEnabled});return true;}
      if(!enabled) throw new StudioError(503,'Online enquiries are not configured.');
      if(method!=='GET'&&method!=='HEAD') allowOrigin(req);
      if(method==='POST'&&path==='/enquiries') {
        consumeSubmit(remote(req),clock());
        const lead=cleanLead(await readJSON(req));
        const signature=createHash('sha256').update(JSON.stringify(lead)).digest('hex');
        const previous=db.prepare('SELECT id,signature FROM studio_leads WHERE request_id=?').get(lead.requestId);
        if(previous) {
          if(previous.signature!==signature) throw new StudioError(409,'That request reference is already in use.');
          response(res,200,{id:previous.id,saved:true}); return true;
        }
        const id=randomUUID(),now=clock();
        db.exec('BEGIN IMMEDIATE');
        try {
          db.prepare('INSERT INTO studio_leads(id,request_id,signature,created,payload) VALUES (?,?,?,?,?)').run(id,lead.requestId,signature,now,JSON.stringify(lead));
          if(email) db.prepare("INSERT INTO studio_outbox(lead_id,state,due) VALUES (?,'pending',?)").run(id,now);
          db.exec('COMMIT');
        } catch (err) {db.exec('ROLLBACK');throw err;}
        response(res,201,{id,saved:true}); return true;
      }
      if(method==='POST'&&path==='/metrics'){
        if(!analyticsEnabled)throw new StudioError(503,'Analytics is not configured.');
        consumeMetrics(remote(req),clock());const input=await readJSON(req);
        if(!object(input)||input.consent!==true||!metricNames.includes(input.event)||Object.keys(input).some(k=>!['event','consent'].includes(k)))throw bad('Invalid usage event.');
        const day=new Date(clock()).toISOString().slice(0,10),cutoff=new Date(clock()-90*86400000).toISOString().slice(0,10);
        db.prepare('DELETE FROM studio_metrics WHERE day<?').run(cutoff);
        db.prepare('INSERT INTO studio_metrics(day,event,count) VALUES (?,?,1) ON CONFLICT(day,event) DO UPDATE SET count=MIN(count+1,1000000)').run(day,input.event);
        response(res,200,{counted:true});return true;
      }
      if(method==='GET'&&path==='/metrics'){
        authenticate(req);const cutoff=new Date(clock()-29*86400000).toISOString().slice(0,10);
        const rows=db.prepare('SELECT day,event,count FROM studio_metrics WHERE day>=? ORDER BY day DESC,event').all(cutoff);
        response(res,200,{enabled:analyticsEnabled,days:rows});return true;
      }
      if(method==='POST'&&path==='/feedback'){
        if(!feedbackEnabled)throw new StudioError(503,'Feedback is not configured.');
        consumeSubmit(remote(req),clock());
        const input=await readJSON(req);
        if(!object(input)||input.consent!==true||!['Suggestion','Bug','Accessibility','Other'].includes(input.category)||!Number.isInteger(input.rating)||input.rating<1||input.rating>5)throw bad('Check feedback and consent.');
        const message=field(input.message,2000,'feedback message',false),id=randomUUID();
        if(db.prepare('SELECT COUNT(*) AS n FROM studio_feedback').get().n>=5000)throw new StudioError(429,'Feedback inbox is full.');
        db.prepare('INSERT INTO studio_feedback VALUES (?,?,?,?,?)').run(id,clock(),input.category,input.rating,message);
        response(res,201,{id,saved:true});return true;
      }
      if(method==='GET'&&path==='/feedback'){
        authenticate(req);const offset=Number(url.searchParams.get('offset')||'0');
        if(!Number.isInteger(offset)||offset<0||offset>5000)throw bad('Invalid offset.');
        const rows=db.prepare('SELECT id,created,category,rating,message FROM studio_feedback ORDER BY created DESC,rowid DESC LIMIT 26 OFFSET ?').all(offset);
        response(res,200,{feedback:rows.slice(0,25),next:rows.length>25?offset+25:null});return true;
      }
      if(method==='DELETE'&&/^\/feedback\/[^/]+$/.test(path)){
        authenticate(req);const id=path.slice(10);if(!validID(id))throw bad('Invalid feedback reference.');
        if(!db.prepare('DELETE FROM studio_feedback WHERE id=?').run(id).changes)throw new StudioError(404,'Feedback not found.');
        response(res,200,{deleted:true});return true;
      }
      if(method==='POST'&&path==='/login') {
        consumeLogin(remote(req),clock());
        const input=await readJSON(req);
        if(!await verifyStudioPassword(input?.password,hash)) throw new StudioError(401,'Sign-in failed.');
        const token=makeSession(),now=clock();
        db.prepare('DELETE FROM studio_sessions WHERE expiry<=?').run(now);
        const prior=readSession(req.headers.cookie);
        if(prior) db.prepare('DELETE FROM studio_sessions WHERE key=?').run(sessionKey(prior));
        db.prepare('INSERT INTO studio_sessions(key,expiry) VALUES (?,?)').run(sessionKey(token),now+SESSION_SECONDS*1000);
        response(res,200,{authenticated:true},{'Set-Cookie':sessionCookie(token,!insecure,SESSION_SECONDS)});return true;
      }
      if(method==='GET'&&path==='/session') {
        authenticate(req);response(res,200,{authenticated:true});return true;
      }
      if(method==='POST'&&path==='/logout') {
        const token=authenticate(req);
        db.prepare('DELETE FROM studio_sessions WHERE key=?').run(sessionKey(token));
        response(res,200,{authenticated:false},{'Set-Cookie':sessionCookie('',!insecure,0)});return true;
      }
      if(method==='GET'&&path==='/leads'){
        authenticate(req);
        const status=url.searchParams.get('status')||'all';
        const offset=Number(url.searchParams.get('offset')||'0');
        if(!['all',...statuses].includes(status)||!Number.isInteger(offset)||offset<0||offset>10000) throw bad('Check the lead filter.');
        const rows=db.prepare(`SELECT l.*,o.state AS notification FROM studio_leads l LEFT JOIN studio_outbox o ON o.lead_id=l.id
          WHERE (?='all' OR l.status=?) ORDER BY l.created DESC,l.rowid DESC LIMIT 26 OFFSET ?`).all(status,status,offset);
        response(res,200,{leads:rows.slice(0,25).map(summary),next:rows.length>25?offset+25:null});return true;
      }
      if(method==='DELETE'&&/^\/leads\/[^/]+$/.test(path)){
        authenticate(req);const id=path.slice(7);if(!validID(id))throw bad('Invalid enquiry reference.');
        if(!db.prepare('DELETE FROM studio_leads WHERE id=?').run(id).changes)throw new StudioError(404,'Enquiry not found.');
        response(res,200,{deleted:true});return true;
      }
      if(method==='PATCH'&&/^\/leads\/[^/]+$/.test(path)){
        authenticate(req);
        const id=path.slice(7), data=await readJSON(req);
        if(!validID(id)||!statuses.includes(data?.status)) throw bad('Check the request and status.');
        if(!db.prepare('UPDATE studio_leads SET status=? WHERE id=?').run(data.status,id).changes) throw new StudioError(404,'Enquiry not found.');
        response(res,200,{status:data.status});return true;
      }
      throw new StudioError(404,'Studio route not found.');
    } catch(error) {
      response(res,error instanceof StudioError?error.status:500,{error:error instanceof StudioError?error.message:'Could not complete the Studio request.'});
    }
    return true;
  }
  return {handle,processOutbox,close:()=>db?.close(),enabled,notifications:!!email};
}
