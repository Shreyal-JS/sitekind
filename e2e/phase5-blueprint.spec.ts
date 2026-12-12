import {expect,test} from '@playwright/test';

test('an example turns into a visible plan without visiting every workspace',async({page})=>{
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
 await expect(page.getByRole('heading',{name:'Your website blueprint'})).toBeVisible();
 await expect(page.getByRole('button',{name:/Download planning brief|Prepare AI handover/})).toHaveCount(0);
});

test('retired links fall back to the blueprint and cannot expose old project tools',async({page})=>{
 await page.goto('/');
 await page.getByLabel('What are you building?').fill('A pottery workshop teaching beginners');
 await page.getByRole('button',{name:'Start planning'}).click();
 const nav=page.getByRole('navigation',{name:'Workspace sections'});
 await expect(nav.getByRole('button')).toHaveCount(6);
 for(const hash of ['handover','research','studio']){
   await page.goto('/#/'+hash);
   await expect(page.getByRole('heading',{name:'Your website blueprint'})).toBeVisible();
   await expect(page.getByRole('button',{name:/^(Export|Download)|Hire for|Prepare AI/})).toHaveCount(0);
 }
});
