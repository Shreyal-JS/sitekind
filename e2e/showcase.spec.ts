import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test('public gallery, five preview routes and real portfolio work before onboarding',async({page})=>{
 await page.goto('/');
 await page.getByRole('link',{name:'Explore design showcase'}).click();
 await expect(page.locator('main')).toBeFocused();
 for(const name of ['Monsoon Pantry','Datum Works','Overprint','Vesper Objects','Waymark Atlas']){
  await page.getByRole('link',{name:new RegExp(name)}).click();
  await expect(page.getByText('Fictional concept · Hand-built demo')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth));
  await page.getByRole('link',{name:'All examples'}).click();
 }
 await page.getByRole('link',{name:'Read the case study'}).click();
 await expect(page.getByRole('heading',{name:'ANSCONS.'})).toBeVisible();
 await expect(page.getByRole('link',{name:'View source on GitHub'})).toHaveAttribute('href','https://github.com/Shreyal-JS/ANSCONS');
 await expect(page.getByRole('heading',{name:'Parametric estimator'})).toBeVisible();
 await page.goBack();
 await expect(page.getByRole('heading',{name:'Good design does something.'})).toBeVisible();
});

test('harvest and itinerary filters apply and handle an empty result',async({page})=>{
 await page.goto('/#/showcase/monsoon-pantry');
 await page.getByLabel('Harvest season').selectOption('Dry season');
 await expect(page.getByRole('heading',{name:'Red rice'})).toHaveCount(0);
 await page.getByRole('button',{name:'Shortlist Pearl millet'}).click();
 await expect(page.getByRole('status')).toContainText('Pearl millet');
 await page.getByRole('button',{name:'Remove Pearl millet'}).click();
 await expect(page.getByRole('status')).toContainText('shortlist: empty');
 await page.goto('/#/showcase/waymark');
 await page.getByLabel('Time available').selectOption('2');
 await page.getByLabel('Difficulty').selectOption('Moderate');
 await expect(page.getByRole('status')).toContainText('No routes match');
 await page.getByLabel('Time available').selectOption('4');
 await page.getByText('View Slate Ridge itinerary').click();
 await expect(page.getByText(/Valley shelter → slate steps/)).toBeVisible();
});

test('architecture draws a new section and the press exports the selected artwork',async({page})=>{
 await page.goto('/#/showcase/datum-works');
 await page.getByLabel('Project').selectOption('2');
 await page.getByRole('button',{name:'Section',exact:true}).click();
 await expect(page.getByRole('img',{name:'East Workshop conceptual section'})).toBeVisible();
 await expect(page.getByText(/north-facing clerestory/)).toBeVisible();
 await page.goto('/#/showcase/overprint');
 await page.getByLabel('Spot colour').selectOption('Orchid');
 await page.getByLabel('Press passes').press('End');
 await expect(page.getByRole('img',{name:'Poster proof in Orchid with 16 passes'})).toBeVisible();
 const pending=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download poster SVG'}).click();
 const file=await pending;
 expect(file.suggestedFilename()).toBe('overprint-poster.svg');
 const svg=await readFile((await file.path())!,'utf8');
 expect(svg).toContain('fill="#faabdf"');
 expect(svg.match(/<ellipse /g)).toHaveLength(16);
});

test('the discovery set caps at two and supports removal',async({page})=>{
 await page.goto('/#/showcase/vesper');
 await page.getByText('Read scent notes for Rain on Stone').click();
 await expect(page.getByText(/After an hour: Vetiver/)).toBeVisible();
 await page.getByRole('button',{name:'Add Rain on Stone'}).click();
 await page.getByRole('button',{name:'Add Late Fig'}).click();
 await expect(page.getByRole('button',{name:'Add Amber Lamp'})).toBeDisabled();
 await expect(page.getByRole('status')).toContainText('Discovery set (2/2): Rain on Stone, Late Fig');
 await page.getByRole('button',{name:'Remove Rain on Stone'}).click();
 await page.getByRole('button',{name:'Add Amber Lamp'}).click();
 await expect(page.getByRole('status')).toContainText('Late Fig, Amber Lamp');
});

test('applying a direction changes only the style and survives reload',async({page})=>{
 await page.goto('/');
 await page.getByLabel('What are you building?').fill('I repair boats and want customers to send repair requests');
 await page.getByRole('link',{name:'Explore design showcase'}).click();
 await page.getByRole('link',{name:/Monsoon Pantry/}).click();
 await page.getByRole('button',{name:'Use this design direction'}).click();
 await expect(page.getByRole('status')).toHaveText('Design direction selected: Organic.');
 await expect(page.getByLabel('What are you building?')).toHaveValue(/I repair boats/);
 await page.getByRole('button',{name:'Start planning'}).click();
 const nav=page.getByRole('navigation',{name:'Workspace sections'});
 await nav.getByRole('button',{name:/Design/}).click();
 await expect(page.getByRole('heading',{name:'Organic',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'Design showcase',exact:true}).click();
 await page.getByRole('link',{name:/Datum Works/}).click();
 await page.getByRole('button',{name:'Use this design direction'}).click();
 await expect(page.getByRole('heading',{name:'Swiss design',exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByRole('heading',{name:'Swiss design',exact:true})).toBeVisible();
 await nav.getByRole('button',{name:/Content/}).click();
 await expect(page.getByLabel('Page draft')).toHaveValue(/Request a repair estimate/);
});
