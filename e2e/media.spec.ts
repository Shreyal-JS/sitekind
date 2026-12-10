import {test,expect} from '@playwright/test';
import type {Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';

async function mediaPage(page:Page) {
 await page.goto('/');
 await page.getByLabel('What are you building?').fill('Rice farm selling to wholesalers');
 await page.getByRole('button',{name:'Start planning'}).click();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Media/}).click();
}
const license='https://creativecommons.org/licenses/by/4.0/';
const stock={id:'image:rice',kind:'image',title:'Rice harvest',creator:'Example photographer',provider:'Openverse',url:'https://example.org/rice.jpg',sourceUrl:'https://example.org/source',thumbnail:'',license:'by',licenseVersion:'4.0',licenseUrl:license,attribution:'Credit line',retrievedAt:'2026-12-10T00:00:00Z'};
test('stock search, save with section, review, persist and export using provider fixture',async({page})=>{
 await page.route('**/api/media/search?**',route=>route.fulfill({json:{provider:'Openverse',unavailable:[],hasMore:false,assets:[stock]}}));
 await mediaPage(page);
 const section=await page.getByLabel('Search for section').locator('option').nth(1).innerText();
 await page.getByLabel('Search for section').selectOption(section);
 await page.getByRole('button',{name:'Suggest search for this section'}).click();
 await expect(page.getByLabel('Asset search terms')).not.toHaveValue('');
 await page.getByLabel('Asset search terms').fill('rice harvest');
 await page.getByRole('button',{name:'Search assets',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Rice harvest'})).toBeVisible();
 await page.getByRole('button',{name:'Save asset',exact:true}).click();
 await page.getByLabel('Alt text / image purpose').fill('Rice crop');
 await page.getByRole('checkbox',{name:/I reviewed/}).check();
 await page.reload();
 await expect(page.getByLabel('Alt text / image purpose')).toHaveValue('Rice crop');
 await expect(page.getByLabel('Intended section').locator('option:checked')).toHaveText(section);
 await expect(page.getByRole('checkbox',{name:/I reviewed/})).toBeChecked();
 const dl=page.waitForEvent('download');
 await page.getByRole('button',{name:'Export asset manifest'}).click();
 const file=await dl;
 expect(file.suggestedFilename()).toBe('sitekind-assets.json');
 expect(JSON.parse(await readFile((await file.path())!,'utf8')).assets[0]).toMatchObject({section,alt:'Rice crop',reviewed:true,licenseUrl:license});
});

test('key-free Commons fallback uses bitmap query and preserves license metadata',async({page})=>{
 await page.route('**/api/media/search?**',route=>route.fulfill({status:404,contentType:'text/html',body:'Static preview'}));
 await page.route('https://commons.wikimedia.org/w/api.php?**',route=>{
  expect(new URL(route.request().url()).searchParams.get('gsrsearch')).toBe('boat repair filetype:bitmap');
  return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{query:{pages:{'1':{pageid:1,title:'File:Repair.jpg',imageinfo:[{mime:'image/jpeg',url:'https://upload.wikimedia.org/example.jpg',descriptionurl:'https://commons.wikimedia.org/wiki/File:Repair.jpg',extmetadata:{LicenseShortName:{value:'CC BY-SA 4.0'},LicenseUrl:{value:'https://creativecommons.org/licenses/by-sa/4.0/'},Artist:{value:'<a>Example maker</a>'}}}]}}}}});
 });
 await mediaPage(page);
 await page.getByLabel('Asset search terms').fill('boat repair');
 await page.getByRole('button',{name:'Search assets',exact:true}).click();
 await expect(page.getByText(/Using Wikimedia Commons directly/)).toBeVisible();
 await expect(page.getByRole('heading',{name:'Repair.jpg'})).toBeVisible();
 await expect(page.getByRole('link',{name:/BY-SA/})).toHaveAttribute('href','https://creativecommons.org/licenses/by-sa/4.0/');
});
test('unavailable search or generation shows an actionable state and no unconfigured provider choice',async({page})=>{
 await page.route('**/api/providers',route=>route.fulfill({json:[{kind:'image',id:'auto',enabled:false}]}));
 await page.route('**/api/media/search?**',route=>route.fulfill({status:503,json:{error:'Stock search providers are temporarily unavailable. Try again later or open the source links.'}}));
 await mediaPage(page);
 await expect(page.getByRole('combobox',{name:'Search provider',exact:true})).toHaveCount(0);
 await page.getByLabel('Asset search terms').fill('boat repair');
 await page.getByRole('button',{name:'Search assets',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('Try again later or open the source links.');
 await expect(page.getByRole('button',{name:'Save asset',exact:true})).toHaveCount(0);
 await page.getByText('Optional image generation',{exact:true}).click();
 await expect(page.getByText('Image generation unavailable until configured.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Generate image'})).toHaveCount(0);
});
test('Unsplash shows a photographer link, retries a failed selection and never persists the tracking reference',async({page})=>{
 const a={...stock,id:'unsplash:rice',creatorUrl:'https://unsplash.com/@someone?utm_source=sitekind&utm_medium=referral',provider:'Unsplash',sourceUrl:'https://unsplash.com/photos/rice?utm_source=sitekind&utm_medium=referral',license:'unsplash',tracking:'sample-tracking'};
 await page.route('**/api/media/search?**',route=>route.fulfill({json:{provider:'Unsplash',unavailable:[],hasMore:false,assets:[a]}}));
 let calls=0,id='';
 await page.route('**/api/media/unsplash-use',route=>{
  const body=route.request().postDataJSON();
  expect(body.tracking).toBe('sample-tracking');
  calls++;
  if(calls===1){id=body.eventId;return route.fulfill({status:503,json:{error:'Try again.'}});}
  expect(body.eventId).toBe(id);
  return route.fulfill({json:{ok:true}});
 });
 await mediaPage(page);
 await page.getByLabel('Asset search terms').fill('rice');
 await page.getByRole('button',{name:'Search assets',exact:true}).click();
 await expect(page.getByRole('link',{name:'Example photographer'})).toHaveAttribute('href',a.creatorUrl);
 expect(calls).toBe(0);
 await page.getByRole('button',{name:'Save asset',exact:true}).click();
 await expect(page.getByText('Try again.',{exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Project asset library (0)'})).toBeVisible();
 await page.getByRole('button',{name:'Save asset',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Project asset library (1)'})).toBeVisible();
 expect(calls).toBe(2);
 expect(await page.evaluate(()=>localStorage.getItem('sitekind'))).not.toContain('sample-tracking');
});
test('generated image binary survives reload in IndexedDB and downloads with its true format',async({page})=>{
 const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aE4cAAAAASUVORK5CYII=';
 await page.route('**/api/providers',route=>route.fulfill({json:[{kind:'image',id:'auto',enabled:true}]}));
 await page.route('**/api/generate',route=>route.fulfill({json:{dataUrl:'data:image/png;base64,'+png}}));
 await mediaPage(page);
 await page.getByText('Optional image generation',{exact:true}).click();
 await page.getByRole('checkbox',{name:/I approve sending/}).check();
 await page.getByRole('button',{name:'Generate image'}).click();
 await page.getByRole('button',{name:'Save generated image'}).click();
 await expect(page.getByRole('heading',{name:'Generated images (1)'})).toBeVisible();
 await page.reload();
 await expect(page.getByRole('heading',{name:'Generated images (1)'})).toBeVisible();
 const dl=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download generated file'}).click();
 const file=await dl;
 expect(file.suggestedFilename()).toMatch(/^gen-.+\.png$/);
 expect((await readFile((await file.path())!)).toString('base64')).toBe(png);
});

test('combined fallback failure is actionable without a separate image generation alert',async({page})=>{
 await page.route('**/api/media/search?**',route=>route.abort('failed'));
 await page.route('https://commons.wikimedia.org/w/api.php?**',route=>route.abort('failed'));
 let labCalls=0;
 await page.route('**/api/providers',route=>{labCalls++;return route.abort('failed');});
 await mediaPage(page);
 await page.getByLabel('Asset search terms').fill('rice');
 await page.getByRole('button',{name:'Search assets',exact:true}).click();
 await expect(page.getByRole('alert')).toHaveText('Could not reach the media gateway or Wikimedia Commons. Try again or open Commons directly.');
 await expect(page.getByRole('link',{name:'Open Wikimedia Commons search'})).toBeVisible();
 expect(labCalls).toBe(0);
 await page.getByText('Optional image generation',{exact:true}).click();
 await expect(page.getByText(/Image generation is unavailable because the local gateway is offline/)).toBeVisible();
 expect(labCalls).toBe(1);
 await expect(page.getByRole('alert')).toHaveCount(1);
});
