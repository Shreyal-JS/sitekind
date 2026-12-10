import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
import {nextQuestion,statedOffer} from '../src/engines/discovery.js';
import {generateDrafts} from '../src/engines/content.js';
import {reviewBrief} from '../src/engines/briefReview.js';
import {handoverZIP} from '../src/engines/bundle.js';
import {createCopy,deleteCopy,getCopies,parseBackup} from '../src/core/projectLibrary.js';
import {defaults} from '../src/core/storage.js';

const make=()=>{const data={...defaults().data,description:'I repair boats and want customers to send repair requests',pages:['Home','Contact'],name:'West Wharf',tone:'Formal and precise',visual:'Playful and creative',contact:'owner@example.test',goal:'Generate enquiries',aiTarget:'GitHub Copilot'};return {data,stage:3,kit:generateDrafts(data),active:'Home'};};
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}};
test('explicit service skips the repeated offer question and supplies a specific draft',()=>{
 const {data,kit}=make();
 assert.equal(statedOffer(data.description),'boat repair');
 assert.equal(statedOffer('We do not repair boats'),'');
 assert.equal(statedOffer('Rice'),'');
 assert.match(nextQuestion({...data,description:'Rice',industry:'Agriculture'}).title,/grow rice, sell it/);
 assert.equal(nextQuestion(data).key,'access');
 assert.match(kit.Home,/Looking for boat repair\?/i);
 assert.match(kit.Home,/Request a repair estimate/);
 assert.doesNotMatch(kit.Home,/20 years|₹/);
});
test('review reports brand voice, unsupported claims, CTA and contact mismatch, and multiple color pairs',()=>{
 const {data}=make(); const kit={Home:'We are award-winning and serve 200 clients. Contact shop@invalid.test.\n\nShop now',Contact:''};
 const r=reviewBrief(data,kit);
 assert.ok(r.issues.some(x=>x.text.includes('Shop now')));
 assert.ok(r.issues.some(x=>x.text.includes('shop@invalid.test')));
 assert.ok(r.issues.some(x=>x.text.includes('unsupported')&&x.page==='Home'));
 assert.ok(r.issues.some(x=>x.text.includes('visual style and brand voice')));
 assert.equal(r.pairs.length,4);
 assert.match(r.scope,/not a live website/);
});
test('handover opens as ZIP and preserves editable copy, contextual paths and instructions',()=>{
 const p=make();p.kit.Home='Boat repair · नमस्ते';
 const files=unzipSync(handoverZIP(p.data,p.kit));
 assert.match(strFromU8(files['PAGE-CONTENT.md']),/Boat repair · नमस्ते/);
 assert.ok(files['.github/copilot-instructions.md']);
 assert.ok(files['BRIEF-REVIEW.json']);
 assert.match(strFromU8(files['IMPLEMENTATION-PLAN.md']),/\/contact/);
});
test('stored versions stay independent, and malformed imports do not open',()=>{
 const p=make(),storage=memory(),previous=p.kit.Home;
 assert.equal(parseBackup('{"stage":3,"data":{}}'),null);
 assert.equal(parseBackup('malformed'),null);
 assert.ok(createCopy(storage,{project:p,label:'First version',id:'v1'}).ok);
 p.kit.Home='unsaved latest';
 assert.equal(getCopies(storage)[0].project.kit.Home,previous);
 assert.ok(deleteCopy(storage,'v1'));
 assert.equal(getCopies(storage).length,0);
});
