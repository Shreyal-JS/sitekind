import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults} from '../src/core/storage.js';
import {createBlueprint,blueprintMarkdown} from '../src/engines/blueprint.js';
import {bundleFiles} from '../src/engines/bundle.js';

test('blueprint uses the exact edited content, preserves real routes, and exports unresolved items',()=>{
 const data={...defaults().data,name:'Thane Boatworks',description:'Repair boats in Thane',pages:['Home','Repair estimates'],visitorRole:'Web developer',selectedFeatures:[]};
 const drafts={'Home':'Owner-approved homepage copy','Repair estimates':'Ask about repairs'};
 const b=createBlueprint(data,drafts);
 assert.equal(b.name,'Thane Boatworks');
 assert.equal(b.route.label,'For builders');
 assert.equal(b.pages.find(p=>p.name==='Repair estimates').path,'/repair-estimates');
 assert.equal(b.pages[0].draft,'Owner-approved homepage copy');
 assert.equal(b.content[0].body,'Owner-approved homepage copy');
 assert.ok(b.decisions.some(x=>x.view==='Scope'));
 assert.ok(b.decisions.some(x=>x.label==='Confirm who the website should reach'));
 const files=bundleFiles(data,drafts);
 assert.deepEqual(JSON.parse(files['WEBSITE-BLUEPRINT.json']),b);
 assert.match(blueprintMarkdown(b),/not a finished website/);
});

test('role choices stay optional and different roles produce different next steps',()=>{
 const base=defaults().data;
 const owner=createBlueprint({...base,visitorRole:'Business owner'},{});
 const creator=createBlueprint({...base,visitorRole:'First-time website planner'},{});
 assert.notDeepEqual(owner.route.steps,creator.route.steps);
 assert.ok(creator.route.steps.some(s=>s.includes('Structure')));
 for(const route of [owner.route,creator.route])assert.ok(route.steps.every(([view])=>['Overview','Content','Design','Structure','Media','Scope'].includes(view)));
});
