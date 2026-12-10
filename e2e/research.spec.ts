import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
test('research compares source evidence and exports both reports',async({page})=>{
 await page.route('**/api/research*',route=>{
  const url=new URL(route.request().url()).searchParams.get('url');
  if(!url)return route.fulfill({json:{hosts:['example.com']}});
  return route.fulfill({json:{source:url,checkedAt:'2026-12-10T05:00:00Z',title:url.endsWith('/first')?'Existing sample':'Competitor sample',description:'Sample page',headings:[{level:1,text:'Sample title'}],navigation:[{label:'Services',path:'/services'}],observations:[],limits:'Static page only.'}});
 });
 await page.goto('/');await page.getByLabel('What are you building?').fill('A boat repair service');await page.getByRole('button',{name:'Start planning'}).click();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Research/}).click();
 await page.getByLabel('Existing website public URL').fill('https://example.com/first');
 await page.getByRole('button',{name:'Analyze existing page'}).click();
 await expect(page.getByRole('heading',{name:'Existing website: Existing sample'})).toBeVisible();
 await page.getByLabel('Competitor public URL').fill('https://example.com/second');
 await page.getByRole('button',{name:'Analyze competitor page'}).click();
 await expect(page.getByRole('heading',{name:'Competitor: Competitor sample'})).toBeVisible();
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Export research brief'}).click();
 const file=await download;const result=JSON.parse(await readFile((await file.path())!,'utf8'));
 expect(result.evidence.existing.source).toBe('https://example.com/first');
 expect(result.evidence.competitor.source).toBe('https://example.com/second');
});
