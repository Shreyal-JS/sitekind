import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
export function chooseProvider(candidates,usage){return candidates.filter(p=>p.limit>0&&(usage[p.id]||0)<p.limit).sort((a,b)=>(usage[a.id]||0)/a.limit-(usage[b.id]||0)/b.limit||(usage[a.id]||0)-(usage[b.id]||0)||a.id.localeCompare(b.id))[0]?.id||null}
export function createImageBudget({path=resolve('.sitekind-private/image-budget.json'),clock=()=>new Date()}={}){
 let tail=Promise.resolve();
 const reserve=candidates=>{const task=tail.then(async()=>{
 const day=clock().toISOString().slice(0,10);let state;
 try{state=JSON.parse(await readFile(path,'utf8'))}catch(e){if(e.code!=='ENOENT')throw Error('Image quota ledger unavailable; generation stopped');state={day,usage:{}}}
 if(!state||typeof state.day!=='string'||!state.usage||typeof state.usage!=='object'||Object.values(state.usage).some(n=>!Number.isSafeInteger(n)||n<0))throw Error('Invalid image quota ledger; generation stopped');
 if(state.day!==day)state={day,usage:{}};
 const id=chooseProvider(candidates,state.usage);if(!id)throw Error('Image generation capacity exhausted or not configured');
 state.usage[id]=(state.usage[id]||0)+1;
 await mkdir(dirname(path),{recursive:true,mode:0o700});await writeFile(path+'.tmp',JSON.stringify(state),{mode:0o600});await rename(path+'.tmp',path);
 return id;
 });tail=task.catch(()=>{});return task};
 return {reserve};
}
