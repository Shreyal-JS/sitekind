import {test,expect} from '@playwright/test';
test('media search, save, review, persist and export using provider fixture',async({page})=>{await page.route('https://api.openverse.org/v1/images/**',route=>route.fulfill({headers:{'access-control-allow-origin':'*'},json:{page_count:1,results:[{id:'rice',title:'Rice harvest',creator:'Example photographer',url:'https://example.org/rice.jpg',foreign_landing_url:'https://example.org/source',thumbnail:'',license:'by',license_version:'4.0',license_url:'https://creativecommons.org/licenses/by/4.0/'}]}}));await page.goto('/');await page.getByLabel('What are you building?').fill('Rice farm');await page.getByRole('button',{name:'Start planning'}).click();await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Media/}).click();await page.getByLabel('Asset search terms').fill('rice harvest');await page.getByRole('button',{name:'Search assets',exact:true}).click();await page.getByRole('button',{name:'Save asset',exact:true}).click();await page.getByLabel('Alt text / image purpose').fill('Rice crop');await page.getByRole('checkbox',{name:/I reviewed/}).check();await page.reload();await expect(page.getByLabel('Alt text / image purpose')).toHaveValue('Rice crop');await expect(page.getByRole('checkbox',{name:/I reviewed/})).toBeChecked();const dl=page.waitForEvent('download');await page.getByRole('button',{name:'Export asset manifest'}).click();expect((await dl).suggestedFilename()).toBe('sitekind-assets.json')});

test('Commons results use the bitmap query and preserve license metadata',async({page})=>{
 await page.route('https://commons.wikimedia.org/w/api.php?**',route=>{
  expect(new URL(route.request().url()).searchParams.get('gsrsearch')).toBe('boat repair filetype:bitmap');
  return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{query:{pages:{'1':{pageid:1,title:'File:Repair.jpg',imageinfo:[{mime:'image/jpeg',url:'https://upload.wikimedia.org/example.jpg',descriptionurl:'https://commons.wikimedia.org/wiki/File:Repair.jpg',extmetadata:{LicenseShortName:{value:'CC BY-SA 4.0'},LicenseUrl:{value:'https://creativecommons.org/licenses/by-sa/4.0/'},Artist:{value:'<a>Example maker</a>'}}}]}}}}});
 });
 await page.goto('/');await page.getByLabel('What are you building?').fill('Boat repair');await page.getByRole('button',{name:'Start planning'}).click();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Media/}).click();
 await page.getByRole('combobox',{name:'Search provider',exact:true}).selectOption('Wikimedia Commons');
 await page.getByLabel('Asset search terms').fill('boat repair');
 await page.getByRole('button',{name:'Search assets',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Repair.jpg'})).toBeVisible();
 await expect(page.getByRole('link',{name:/BY-SA/})).toHaveAttribute('href','https://creativecommons.org/licenses/by-sa/4.0/');
});
test('missing Pexels configuration shows an actionable message without false results',async({page})=>{
 await page.route('**/api/stock?**',route=>route.fulfill({status:400,json:{error:'Pexels key is not configured.'}}));
 await page.goto('/');await page.getByLabel('What are you building?').fill('Boat repair');await page.getByRole('button',{name:'Start planning'}).click();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Media/}).click();
 await page.getByRole('combobox',{name:'Search provider',exact:true}).selectOption('Pexels');
 await page.getByLabel('Asset search terms').fill('boat repair');
 await page.getByRole('button',{name:'Search assets',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('Pexels key is not configured.');
 await expect(page.getByRole('button',{name:'Save asset',exact:true})).toHaveCount(0);
});
