import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test('brand preview uses edited page copy, responsive themes, and exports accessible role tokens',async({page})=>{
 await page.goto('/');
 await page.getByLabel('What are you building?').fill('I repair boats and want to receive repair requests');
 await page.getByRole('button',{name:'Start planning'}).click();
 const nav=page.getByRole('navigation',{name:'Workspace sections'});
 await nav.getByRole('button',{name:/Content/}).click();
 await page.getByLabel('Page draft').fill('Workshop on the waterfront\n\nBook a hull inspection.');
 await nav.getByRole('button',{name:/Design/}).click();
 const preview=page.getByRole('region',{name:'Home visual preview'});
 await expect(preview.getByRole('heading',{name:'Workshop on the waterfront'})).toBeVisible();
 await expect(preview.getByText('Book a hull inspection.')).toBeVisible();
 const light=await preview.evaluate(el=>getComputedStyle(el).backgroundColor);
 await page.getByRole('button',{name:'Dark theme'}).click();
 const dark=await preview.evaluate(el=>getComputedStyle(el).backgroundColor);
 expect(dark).not.toBe(light);
 await page.getByRole('button',{name:'Phone',exact:true}).click();
 expect((await preview.boundingBox())!.width).toBeLessThanOrEqual(375);
 expect(await preview.evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(await preview.evaluate(el=>el.clientWidth));
 await page.getByRole('combobox',{name:'Preview page',exact:true}).selectOption('About');
 await expect(page.getByRole('region',{name:'About visual preview'}).getByRole('heading',{name:'Workshop on the waterfront'})).toHaveCount(0);
 const download=page.waitForEvent('download');
 await page.getByRole('button',{name:'Export design brief'}).click();
 const saved=await download;
 const text=await readFile((await saved.path())!,'utf8');
 expect(text).toContain('"dark":');
 expect(text).toContain('"onPrimary":');
});

test('logo color extraction from a rendered synthetic image and wireframe contrast work through the UI',async({page})=>{
 await page.goto('/');
 await page.getByLabel('What are you building?').fill('We grow honey for neighbourhood shops');
 await page.getByRole('button',{name:'Start planning'}).click();
 const nav=page.getByRole('navigation',{name:'Workspace sections'});
 await nav.getByRole('button',{name:/Design/}).click();
 const png=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=60;c.height=48;
  const g=c.getContext('2d')!;g.fillStyle='#ebd3b4';g.fillRect(0,0,60,48);
  g.fillStyle='#184188';g.fillRect(12,8,18,32);g.fillStyle='#af4c23';g.fillRect(30,8,18,32);
  return c.toDataURL('image/png').split(',')[1];
 });
 await page.getByLabel('Optional logo (processed locally)').setInputFiles({name:'local-logo.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await expect(page.getByRole('status').filter({hasText:'Found 2 brand colors.'})).toBeVisible();
 await expect(page.locator('.bp-source-colors').getByText('#184188',{exact:true})).toBeVisible();
 await page.reload();
 await expect(page.locator('.bp-source-colors')).toContainText('#af4c23');
 await nav.getByRole('button',{name:/Structure/}).click();
 const wire=page.getByRole('region',{name:'Desktop wireframe'});
 const number=wire.locator('.preview-copy small').first();
 await expect(number).toHaveCSS('color','rgb(79, 101, 77)');
 await expect(number).toHaveCSS('font-size','11px');
});

test('reviewed media follows its selected section and missing previews degrade cleanly',async({page})=>{
 const img={kind:'image',title:'Honey on frames',creator:'Test Photographer',provider:'Unsplash',creatorUrl:'https://unsplash.com/@preview-test',url:'https://images.unsplash.com/test-approved-image',sourceUrl:'https://unsplash.com/photos/preview-test',thumbnail:'https://images.unsplash.com/test-approved-image',license:'unsplash',licenseUrl:'https://unsplash.com/license',reviewed:true,page:'Home',section:'Gallery',alt:'Comb honey on wooden frames'};
 await page.route('https://images.unsplash.com/test-approved-image',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="#ce8825"/></svg>'}));
 await page.route('https://images.unsplash.com/test-broken-image',r=>r.fulfill({status:404,body:'Missing'}));
 await page.addInitScript(project=>localStorage.setItem('sitekind',JSON.stringify(project)),{stage:3,active:'Home',kit:{Home:'Comb Honey for Shops\n\nBrowse the grower’s catalogue.'},data:{name:'Golden Comb',industry:'Agriculture',description:'A honey supplier',goal:'Generate enquiries',tone:'Warm',pages:['Home','Contact'],wireEdits:{Home:[['Hero','A short introduction','split'],['Gallery','See examples','grid']]},savedAssets:[{id:'approved',...img},{id:'unapproved',...img,alt:'Unreviewed honey reference',reviewed:false,section:'Hero'},{id:'broken',...img,url:'https://images.unsplash.com/test-broken-image',thumbnail:'https://images.unsplash.com/test-broken-image',page:'Contact',section:''}]}});
 await page.goto('/#/design');
 const preview=page.getByRole('region',{name:'Home visual preview'});
 await expect(preview.getByText('Hero image not assigned')).toBeVisible();
 const gallery=preview.locator('.bp-section').filter({has:page.getByRole('heading',{name:'Gallery'})});
 await expect(gallery.getByRole('img',{name:'Comb honey on wooden frames'})).toBeVisible();
 expect(await gallery.getByRole('img').evaluate((node:HTMLImageElement)=>node.naturalWidth)).toBeGreaterThan(0);
 await expect(gallery.getByRole('link',{name:'Test Photographer'})).toHaveAttribute('href',img.creatorUrl);
 await expect(gallery.getByRole('link',{name:'Unsplash',exact:true})).toHaveAttribute('href',img.sourceUrl);
 await expect(preview.getByRole('img',{name:'Unreviewed honey reference'})).toHaveCount(0);
 await page.getByRole('combobox',{name:'Preview page',exact:true}).selectOption('Contact');
 await expect(page.getByRole('region',{name:'Contact visual preview'}).getByText('Image preview unavailable. Check the saved source in Media.')).toBeVisible();
});
