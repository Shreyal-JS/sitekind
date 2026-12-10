import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeHtml,approvedAddresses,researchPage,researchURL,configuredHosts} from '../server/research.mjs';
const host='example.com', url='https://example.com/about';
const records=[{address:'93.184.216.34',family:4}];
test('public HTML inspection extracts evidence and never executes scripts',()=>{
 const out=analyzeHtml('<html lang=en><head><title>Oak &amp; Field</title><meta name=description content="A sample business"></head><body><nav><a href="/services?ref=1">Services</a><a href="https://other.example/t">Offsite</a></nav><script>throw new Error()</script><h1>Oak Studio</h1><h2>Portfolio</h2></body>',url,'2026-12-10');
 assert.equal(out.title,'Oak & Field');assert.equal(out.checkedAt,'2026-12-10');assert.equal(out.description,'A sample business');assert.equal(out.language,'en');
 assert.deepEqual(out.headings.map(h=>h.text),['Oak Studio','Portfolio']);assert.deepEqual(out.navigation,[{label:'Services',path:'/services'}]);
});
test('allowlist and public address rules reject unverifiable address sets',async()=>{
 assert.deepEqual(configuredHosts('EXAMPLE.com, localhost, example.com'),[host]);
 assert.equal(researchURL(url,[host]).href,url);
 assert.throws(()=>researchURL('https://example.com/about?ref=1',[host]));
 assert.throws(()=>researchURL('https://unapproved.example/',[host]));
 await assert.rejects(approvedAddresses(host,async()=>[{address:'10.0.0.10',family:4}]));
 assert.deepEqual(await approvedAddresses(host,async()=>records),records);
});
test('robots policy and no redirects; request uses just one approved address set',async()=>{
 let calls=0;const result=await researchPage(url,[host],{resolve:async()=>records,request:async(u,addrs,max)=>{assert.equal(addrs,records);assert.ok(max<=512000);calls++;return u.pathname==='/robots.txt'?{code:404}:{code:200,type:'text/html',body:'<title>Public title</title>'};}});
 assert.equal(result.title,'Public title');assert.equal(calls,2);
 await assert.rejects(researchPage(url,[host],{resolve:async()=>records,request:async()=>({code:200,type:'text/plain',body:'User-agent: *\nDisallow: /about'})}),/disallows/);
 await assert.rejects(researchPage(url,[host],{resolve:async()=>records,request:async(u)=>({code:u.pathname==='/robots.txt'?404:301})}),/Redirects/);
});
