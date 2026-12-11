import test from 'node:test';
import assert from 'node:assert/strict';
import {livePreview} from '../src/engines/livePreview.js';
const base={industry:'Other',goal:'Generate enquiries',tone:'Warm and professional',pages:['Home']};
test('live concept adapts layout and palette without mutating project',()=>{const a=livePreview({...base,description:'A dental clinic with appointment booking'});const b=livePreview({...base,description:'An online clothing store with checkout'});assert.equal(a.mode,'booking');assert.ok(a.pages.includes('Booking'));assert.equal(b.mode,'shop');assert.ok(b.pages.includes('Collection'));assert.notDeepEqual(a.design.palette,b.design.palette);assert.equal(base.industry,'Other')});
test('clearing and replacing idea removes inferred previous context',()=>{const a=livePreview({...base,description:'I sell honey'});const b=livePreview({...base,description:''});assert.equal(a.offer,'honey');assert.equal(b.offer,'');assert.equal(b.hasIdea,false);assert.equal(b.mode,'service')});
test('explicit personalization takes precedence',()=>{const p=livePreview({...base,description:'A portfolio',name:'My studio',industry:'Education',confirmed_industry:true,goal:'Get bookings',confirmed_goal:true});assert.equal(p.name,'My studio');assert.equal(p.industry,'Education');assert.equal(p.mode,'booking')});

test('adding and removing feature words changes suggested navigation and sections',()=>{const a=livePreview({...base,description:'A local bakery with a menu and gallery'});assert.ok(a.pages.includes('Menu'));assert.ok(a.additions.includes('Gallery'));const b=livePreview({...base,description:'A local bakery with a menu, no gallery'});assert.ok(!b.pages.includes('Gallery'));assert.ok(b.pages.includes('Menu'))});
