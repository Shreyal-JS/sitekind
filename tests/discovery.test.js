import test from 'node:test';import assert from 'node:assert/strict';import {analyzeIdea,suggestions,nextQuestion,initialContext} from '../src/engines/discovery.js';
test('evidence-linked proposals',()=>{const a=analyzeIdea('A rice farm selling to wholesalers');assert.equal(a.industry.value,'Agriculture');assert.equal(a.audience.value,'wholesalers');assert.equal(a.goal.value,'Generate enquiries')});
test('ambiguous descriptions do not force a sector',()=>{assert.equal(analyzeIdea('A software app for hospitals').industry,null);assert.equal(analyzeIdea('A custom idea').industry,null)});
test('explicit choices and dismissed proposals respected',()=>{assert.equal(suggestions({description:'rice farm',industry:'Retail'}).length,0);assert.equal(suggestions({description:'rice farm',industry:'Other',dismiss_industry:'Agriculture'}).length,0)});
test('questions skip answered and dismissed fields',()=>{const d={description:'A business',industry:'Other',goal:'Get bookings',offer:'Consulting',audience:'Businesses',skip_access:true,name:'Example'};assert.equal(nextQuestion(d),null);assert.equal(nextQuestion({...d,skip_access:false}).key,'access')});
test('no silent inferred facts',()=>{const d=initialContext({description:'rice farm',industry:'Other'});assert.equal(d.industry,'Other');assert.equal(d.name,'Untitled project');assert.equal(d.audience,undefined)});
test('explicit informal introduction supplies name, location, offer and quote channel without inventing a contact',()=>{
 const d=initialContext({description:'I run Little Fern Cakes in Vashi, selling custom birthday cakes. I want customers to request quotes on WhatsApp.',industry:'Other',goal:'Generate enquiries'});
 assert.equal(d.name,'Little Fern Cakes');assert.equal(d.location,'Vashi');assert.equal(d.offer,'custom birthday cakes');assert.equal(d.access,'Request a quote on WhatsApp');assert.equal(d.contact,undefined);
 assert.notEqual(nextQuestion(d)?.key,'access');
 const manual=initialContext({...d,name:'Different name',location:'Belapur',offer:'Workshop bookings',access:'Phone'});
 assert.equal(manual.name,'Different name');assert.equal(manual.location,'Belapur');assert.equal(manual.offer,'Workshop bookings');assert.equal(manual.access,'Phone');
});
test('named local extraction skips uncertain, negative and unspecified channels',()=>{
 const load=description=>initialContext({description,industry:'Other'});
 const hypothetical=load('I might run Little Fern Cakes in Vashi, selling custom birthday cakes. I am thinking about WhatsApp.');
 assert.equal(hypothetical.name,'Untitled project');assert.equal(hypothetical.offer,undefined);assert.equal(hypothetical.access,undefined);
 const negative=load("I run Little Fern Cakes in Vashi, not selling custom birthday cakes. I don't want customers to request quotes on WhatsApp.");
 assert.equal(negative.offer,undefined);assert.equal(negative.access,undefined);
 assert.equal(load('I run a bakery in Vashi, selling custom birthday cakes.').name,'Untitled project');
 assert.equal(load('I run Little Fern Cakes in Vashi for a friend.').name,'Untitled project');
 assert.equal(load('I want customers to request quotes on WhatsApp. I want customers to request quotes by phone.').access,undefined);
});
