import {expect,test} from '@playwright/test';

test('workspace appearance follows preference, toggles by keyboard and persists',async({page})=>{
 await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
 await page.goto('/');
 const root=page.locator('html');
 const toggle=page.getByRole('button',{name:'Dark mode'});
 await expect(root).toHaveAttribute('data-site-theme','dark');
 await expect(toggle).toHaveAttribute('aria-pressed','true');
 await toggle.focus();
 await page.keyboard.press('Space');
 await expect(root).toHaveAttribute('data-site-theme','light');
 await expect(toggle).toHaveAttribute('aria-pressed','false');
 expect(await root.getAttribute('data-theme-animating')).toBeNull();
 await page.reload();
 await expect(root).toHaveAttribute('data-site-theme','light');
 await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content','#f5f4fc');
});

test('generated project colours are isolated from app appearance and persist in preview',async({page})=>{
 await page.goto('/');
 await page.getByLabel('What are you building?').fill('Build a portfolio for a freelance photographer');
 await page.getByRole('button',{name:'Start planning'}).click();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Design/}).click();
 const main=page.getByRole('region',{name:'Home visual preview'});
 const before=await main.evaluate(el=>getComputedStyle(el).backgroundColor);
 await page.getByLabel('Starting colour').fill('#007f91');
 await page.getByLabel('Colour harmony').selectOption('Three-color');
 await page.getByRole('button',{name:'Generate project colours'}).click();
 await expect(page.getByRole('status').filter({hasText:'Project palette generated.'})).toBeVisible();
 const after=await main.evaluate(el=>getComputedStyle(el).backgroundColor);
 expect(after).not.toBe(before);
 await page.getByRole('button',{name:'Dark mode'}).click();
 await expect(page.locator('html')).toHaveAttribute('data-site-theme','dark');
 expect(await main.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe(after);
 await page.reload();
 expect(await main.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe(after);
 await page.getByRole('button',{name:'Restore previous palette'}).click();
 expect(await main.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe(before);
});
