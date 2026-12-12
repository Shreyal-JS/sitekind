import {test,expect} from '@playwright/test';
import type {Page} from '@playwright/test';

async function mediaPage(page:Page) {
 await page.goto('/');
 await page.getByLabel('What are you building?').fill('Rice farm selling to wholesalers');
 await page.getByRole('button',{name:'Start planning'}).click();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Media/}).click();
}
const license='https://creativecommons.org/licenses/by/4.0/';
const stock={id:'image:rice',kind:'image',title:'Rice harvest',creator:'Example photographer',provider:'Openverse',url:'https://example.org/rice.jpg',sourceUrl:'https://example.org/source',thumbnail:'',license:'by',licenseVersion:'4.0',licenseUrl:license,attribution:'Credit line',retrievedAt:'2026-12-10T00:00:00Z'};
test('stock search, save with section, review and persist using provider fixture',async({page})=>{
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
 await expect(page.getByRole('button',{name:'Export asset manifest'})).toHaveCount(0);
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
test('unavailable search shows an actionable state and no unconfigured provider choice',async({page})=>{
 await page.route('**/api/media/search?**',route=>route.fulfill({status:503,json:{error:'Stock search providers are temporarily unavailable. Try again later or open the source links.'}}));
 await mediaPage(page);
 await expect(page.getByRole('combobox',{name:'Search provider',exact:true})).toHaveCount(0);
 await page.getByLabel('Asset search terms').fill('boat repair');
 await page.getByRole('button',{name:'Search assets',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('Try again later or open the source links.');
 await expect(page.getByRole('button',{name:'Save asset',exact:true})).toHaveCount(0);
 await expect(page.getByText('Optional image generation',{exact:true})).toHaveCount(0);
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
 await expect(page.getByText('Optional image generation',{exact:true})).toHaveCount(0);
 await expect(page.getByRole('alert')).toHaveCount(1);
});

test('Illustrations follow Images, use a drawing search and save with license and attribution',async({page})=>{
 await page.route('**/api/media/search?**',route=>{
  expect(new URL(route.request().url()).searchParams.get('kind')).toBe('illustration');
  return route.fulfill({status:404,contentType:'text/html',body:'Static preview'});
 });
 await page.route('https://commons.wikimedia.org/w/api.php?**',route=>{
  expect(new URL(route.request().url()).searchParams.get('gsrsearch')).toBe('honeycomb filetype:drawing');
  return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{query:{pages:{'2':{pageid:2,title:'File:Honeycomb.svg',imageinfo:[{mime:'image/svg+xml',url:'https://upload.wikimedia.org/honeycomb.svg',descriptionurl:'https://commons.wikimedia.org/wiki/File:Honeycomb.svg',extmetadata:{LicenseShortName:{value:'CC BY-SA 4.0'},LicenseUrl:{value:'https://creativecommons.org/licenses/by-sa/4.0/'},Artist:{value:'Illustration maker'}}}]}}}}});
 });
 await mediaPage(page);
 const type=page.getByLabel('Media type');
 await expect(type.locator('option')).toHaveText(['Images','Illustrations','Video','Audio']);
 await type.selectOption('Illustrations');
 await page.getByLabel('Asset search terms').fill('honeycomb');
 await page.getByRole('button',{name:'Search assets',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Honeycomb.svg'})).toBeVisible();
 await expect(page.getByText('Illustration maker · Wikimedia Commons',{exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:/BY-SA/})).toHaveAttribute('href','https://creativecommons.org/licenses/by-sa/4.0/');
 await page.getByRole('button',{name:'Save asset',exact:true}).click();
 await page.reload();
 await expect(page.getByRole('heading',{name:'Honeycomb.svg'})).toBeVisible();
 await expect(page.getByLabel('Alt text / image purpose')).toBeVisible();
});
