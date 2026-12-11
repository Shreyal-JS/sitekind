import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {strFromU8,unzipSync} from 'fflate';

test('an example turns into a visible, exportable plan without visiting every workspace',async({page})=>{
 await page.goto('/');
 await page.getByText('Try an example idea',{exact:true}).click();
 await page.getByRole('button',{name:'Use Boat repair business example'}).click();
 await expect(page.getByLabel('What are you building?')).toHaveValue(/repair boats/);
 await page.getByRole('button',{name:'Start planning'}).click();
 await expect(page.getByRole('heading',{name:'Your website blueprint'})).toBeVisible();
 await page.getByRole('link',{name:'Preview the design'}).click();
 const heading=page.getByRole('heading',{name:'Website direction preview'});
 await expect(heading).toBeFocused();
 await expect(heading).toBeInViewport();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Overview/}).click();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Research/}).click();
 await page.getByText('Content and project review',{exact:true}).click();
 await expect(page.getByText('Confirm who the website should reach',{exact:false})).toBeVisible();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Overview/}).click();
 const pending=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download planning brief'}).click();
 const brief=await pending;
 expect(await readFile((await brief.path())!,'utf8')).toMatch(/repair boats in Mumbai/i);
 await page.getByRole('button',{name:'Prepare AI handover'}).click();
 const downloading=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download handover ZIP'}).click();
 const files=unzipSync(await readFile((await (await downloading).path())!));
 const blueprint=JSON.parse(strFromU8(files['WEBSITE-BLUEPRINT.json']));
 expect(blueprint.pages.some((p:{draft:string})=>p.draft.includes('repair estimate'))).toBeTruthy();
 expect(files['PAGE-CONTENT.md']).toBeTruthy();
});

test('an optional conversion path preselects feature help with no online submission promised',async({page})=>{
 await page.route('**/api/studio/capabilities',route=>route.fulfill({json:{enabled:false}}));
 await page.goto('/');
 await page.getByLabel('What are you building?').fill('I repair boats and want customers to send repair requests');
 await page.getByRole('button',{name:'Start planning'}).click();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Studio/}).click();
 await page.getByLabel('Hiring scope').selectOption('Selected features only');
 await expect(page.getByLabel('Hiring scope')).toHaveValue('Selected features only');
 await expect(page.getByText(/nothing is sent/)).toBeVisible();
 await expect(page.getByRole('link',{name:'Owner sign-in'})).toHaveCount(0);
});

test('the private sign-in link is discoverable only when Studio is enabled',async({page})=>{
 await page.route('**/api/studio/capabilities',route=>route.fulfill({json:{enabled:true}}));
 await page.route('**/api/studio/session',route=>route.fulfill({status:401,json:{error:'Sign in required'}}));
 await page.goto('/');
 await page.getByLabel('What are you building?').fill('A pottery workshop to offer classes to beginners');
 await page.getByRole('button',{name:'Start planning'}).click();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Studio/}).click();
 await page.getByRole('link',{name:'Owner sign-in'}).click();
 await expect(page).toHaveURL(/#\/admin$/);
 await expect(page.getByLabel(/password/i)).toBeVisible();
});
