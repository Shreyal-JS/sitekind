import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';

export const DEFAULT_GROQ_LIMITS={requests:40,tokens:200000,projectRequests:12};
export const groqLimits=(env=process.env)=>Object.fromEntries([
 ['requests','GROQ_DAILY_REQUESTS',10000],
 ['tokens','GROQ_DAILY_TOKENS',100000000],
 ['projectRequests','GROQ_PROJECT_DAILY_REQUESTS',10000]
].map(([name,key,max])=>{
 const raw=env[key]?.trim();
 const value=raw===undefined||raw===''?DEFAULT_GROQ_LIMITS[name]:/^\d+$/.test(raw)?Number(raw):-1;
 return [name,Number.isSafeInteger(value)&&value>=0&&value<=max?value:0];
}));

export class GroqQuotaError extends Error {
 constructor(message){super(message);this.status=429;}
}
export function createGroqBudget({path=resolve('.sitekind-private/groq-quota.sqlite'),clock=()=>new Date(),limits=()=>groqLimits()}={}){
 return {reserve({project,units}) {
  const today=clock().toISOString().slice(0,10), cap=limits();
  if(typeof project!=='string'||! /^[a-zA-Z0-9-]{1,80}$/.test(project)||!Number.isSafeInteger(units)||units<1)throw Error('Invalid writing quota reservation');
  if(!cap.requests||!cap.tokens||!cap.projectRequests)throw new GroqQuotaError('AI writing is disabled by the gateway usage limits.');
  let db;
  try{
   mkdirSync(dirname(path),{recursive:true,mode:0o700});
   db=new DatabaseSync(path);
   db.exec('PRAGMA busy_timeout=2500; CREATE TABLE IF NOT EXISTS writing_quota_v1 (day TEXT NOT NULL, bucket TEXT NOT NULL, requests INTEGER NOT NULL, units INTEGER NOT NULL, PRIMARY KEY(day,bucket)); BEGIN IMMEDIATE;');
   const get=db.prepare('SELECT requests,units FROM writing_quota_v1 WHERE day=? AND bucket=?');
   const total=get.get(today,'account')??{requests:0,units:0};
   const bucket='project:'+project;
   const draft=get.get(today,bucket)??{requests:0};
   if(total.requests>=cap.requests||total.units+units>cap.tokens)throw new GroqQuotaError('Daily AI writing limit reached. Try the local draft or return after midnight UTC.');
   if(draft.requests>=cap.projectRequests)throw new GroqQuotaError('This project has reached its daily AI writing limit.');
   const count=db.prepare('INSERT INTO writing_quota_v1(day,bucket,requests,units) VALUES (?,?,1,?) ON CONFLICT(day,bucket) DO UPDATE SET requests=requests+1,units=units+excluded.units');
   count.run(today,'account',units);count.run(today,bucket,units);
   db.prepare('DELETE FROM writing_quota_v1 WHERE day<?').run(today);
   db.exec('COMMIT;');
  }catch(e){
   try{db?.exec('ROLLBACK;')}catch{}
   if(e instanceof GroqQuotaError)throw e;
   throw Error('AI writing quota storage is unavailable. No request was sent.');
  }finally{db?.close();}
 }};
}
