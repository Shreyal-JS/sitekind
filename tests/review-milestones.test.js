import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
import {auditProject,contrastRatio} from '../src/engines/quality.js';
import {handoverBundle} from '../src/engines/bundle.js';
import {nextQuestion,explicitService} from '../src/engines/discovery.js';
import {generateDrafts} from '../src/engines/content.js';
import {listVersions,saveVersion,openVersion,removeVersion} from '../src/core/versions.js';
import {defaults} from '../src/core/storage.js';
const project=()=>({...defaults(),stage:3,data:{...defaults().data,pages:['Home','Contact'],description:'I repair boats and want customers to send repair requests',aiTarget:'GitHub Copilot'},kit:{Home:'Edited copy — नमस्ते',Contact:'Contact draft'}});
const memory=()=>{const m=new Map();return {setItem:(k,v)=>m.set(k,v),getItem:k=>m.get(k)}};
test('clear service is not asked again; custom draft has a usable action',()=>{
 const d=project().data;
 assert.equal(explicitService(d.description),'boat repair');
 assert.equal(nextQuestion(d).key,'access');
 const copy=generateDrafts(d).Home;
 assert.match(copy,/Boat repair/);assert.match(copy,/Request a repair estimate/);assert.doesNotMatch(copy,/undefined|24 hours|₹/);
});
test('an isolated rice input does not become a confirmed offer',()=>{
 const d={...project().data,description:'Rice',industry:'Agriculture'};
 assert.match(nextQuestion(d).title,/grow rice, sell it/);assert.equal(explicitService('Rice'),'');
});
test('audit reports scope, missing copy and unsupported claims for the right page',()=>{
 const d=project().data;
 const r=auditProject(d,{Home:'We have 120 clients and are award-winning.'});
 assert.match(r.scope,/not a live website/);
 assert.ok(r.issues.some(x=>x.page==='Home'&&x.message.includes('120 clients')));
 assert.ok(r.issues.some(x=>x.page==='Contact'&&x.severity==='missing'));
 assert.equal(contrastRatio('#000000','#ffffff'),21);
});
test('handover creates a readable ZIP with editable copy and correct target instructions',()=>{
 const {data,kit}=project();
 const entries=unzipSync(handoverBundle(data,kit));
 assert.match(strFromU8(entries['PAGE-CONTENT.md']),/Edited copy — नमस्ते/);
 assert.ok(entries['.github/copilot-instructions.md']);
 assert.ok(entries['START-HERE.md']);assert.ok(entries['SITEMAP.json']);
 assert.match(strFromU8(entries['PLAN-AUDIT.json']),/Checks the saved plan/);
});
test('saved copies do not overwrite current data and can independently reopen',()=>{
 const p=project(),store=memory();
 const saved=saveVersion(store,p,'Before redesign','version','first','2026-12-09');
 assert.ok(saved.ok);p.kit.Home='New draft';
 assert.equal(openVersion(listVersions(store)[0]).kit.Home,'Edited copy — नमस्ते');
 assert.ok(removeVersion(store,'first'));assert.equal(listVersions(store).length,0);
});
test('storage failures and caps are visible and no entries are silently discarded',()=>{
 const p=project(),store=memory();
 assert.equal(saveVersion({getItem:()=>null,setItem:()=>{throw Error('quota')}},p,'A').ok,false);
 for(let n=0;n<20;n++)assert.ok(saveVersion(store,p,'copy '+n,'version',String(n)).ok);
 assert.equal(saveVersion(store,p,'21').ok,false);assert.equal(listVersions(store).length,20);
});
