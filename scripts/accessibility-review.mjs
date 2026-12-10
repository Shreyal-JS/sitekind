// Runs a pinned optional axe-core audit tool against the local built workspace.
// Reports actual findings without representing a full accessibility certification.
import {chromium} from '@playwright/test';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
const require=createRequire(resolve('.sitekind-private/audit/package.json'));
const axe=require.resolve('axe-core/axe.min.js');
const output=resolve('test-results/accessibility-review.json');
const base='http://127.0.0.1:4179';
const child=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4179','--strictPort'],{stdio:'ignore'});
let browser;
const report=[],scanErrors=[];
try{
 let ready=false;for(let i=0;i<60;i++){try{if((await fetch(base)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,250))}if(!ready)throw Error('Local preview did not start');
 browser=await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{});
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const context=await browser.newContext({viewport,bypassCSP:true}),page=await context.newPage();
  const inspect=async(label)=>{
   await page.addScriptTag({path:axe});
   const results=await page.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,helpUrl:v.helpUrl,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),incomplete:r.incomplete.map(v=>({id:v.id,nodes:v.nodes.length,targets:v.nodes.map(n=>({target:n.target,reason:n.failureSummary}))})),passes:r.passes.length}});
   report.push({viewport,label,...results});
  };
  try{
   await page.goto(base);await page.getByLabel('What are you building?').waitFor();await inspect('start');
   await page.getByLabel('What are you building?').fill('A local portfolio');await page.getByRole('button',{name:'Start planning'}).click();
   for(const name of ['Overview','Content','Design','Structure','Media','Scope','Handover','Studio','Research']){
    await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:new RegExp(name)}).click();await page.locator('main h1').waitFor();await inspect(name);
   }
   for(const [path,label] of [['/#/privacy','privacy'],['/#/terms','terms'],['/#/feedback','feedback'],['/#/showcase','showcase'],['/showcase/','static showcase'],['/#/showcase/monsoon-pantry','Monsoon Pantry'],['/#/showcase/datum-works','Datum Works'],['/#/showcase/overprint','Overprint'],['/#/showcase/vesper','Vesper Objects'],['/#/showcase/waymark','Waymark Atlas'],['/#/showcase/anscons','ANSCONS showcase']]){
    try{await page.goto(base+path);await page.locator('main h1').waitFor({timeout:10000});await inspect(label);}
    catch{scanErrors.push({viewport,label,path,observed:(await page.locator('body').innerText({timeout:2000}).catch(()=>'' )).slice(0,240)});}
   }
  }finally{await context.close()}
 }
}finally{await browser?.close();child.kill();await mkdir(resolve('test-results'),{recursive:true});await writeFile(output,JSON.stringify(report,null,2))}
const findings=report.flatMap(r=>r.violations.map(v=>({view:r.label,width:r.viewport.width,id:v.id,impact:v.impact,nodes:v.nodes.length})));
console.log(JSON.stringify({scans:report.length,findings,scanErrors},null,2));
if(findings.length)console.warn('Accessibility findings require review. Inspect test-results/accessibility-review.json. No conformance claim.');

if(scanErrors.length)process.exitCode=1;
