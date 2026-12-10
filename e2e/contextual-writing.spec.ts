import {expect,test} from '@playwright/test';

test('Groq draft requires consent, previews evidence and applies only to this page',async({page})=>{
 const input='I repair boats and want customers to send repair requests';
 let requestCount=0;
 await page.route('**/api/providers',p=>p.fulfill({json:[{id:'groq',kind:'text',enabled:true}]}));
 await page.route('**/api/generate',async p=>{
  requestCount++;
  const body=p.request().postDataJSON();
  expect(body).toMatchObject({kind:'text',provider:'groq',task:'contextual',context:{page:'Home',fields:{description:input}}});
  expect(body.context.fields).not.toHaveProperty('contact');
  await p.fulfill({json:{draft:{
   businessSummary:'The repair service wants boat owners to send repair enquiries.',
   page:{headline:'Get your boat ready for the water',intro:'Tell us what needs attention aboard your boat so we can discuss the next step.',
    sections:[{heading:'Tell us what is wrong',text:'Describe the problem and how it affects your boat so we can discuss your repair request.'}],
    primaryAction:'Request a boat repair estimate',seo:{title:'Boat Repair Enquiries',description:'Describe what needs attention aboard your boat and request a repair estimate.',keywords:['boat repairs']}},
   followUp:'Which types of boats can you repair?',evidence:[{field:'description',quote:'I repair boats'}]
  }}});
 });
 await page.goto('/');
 await page.getByLabel('What are you building?').fill(input);
 await page.getByRole('button',{name:'Start planning'}).click();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Content/}).click();
 const editor=page.getByLabel('Page draft');
 await page.getByRole('button',{name:'About',exact:true}).click();
 await editor.fill('Existing About draft stays intact');
 await page.getByRole('button',{name:'Home',exact:true}).click();
 await editor.fill('Current home draft');
 await page.getByRole('group').filter({hasText:'Ask Groq for a draft of'}).locator('summary').first().click();
 const generate=page.getByRole('button',{name:'Generate with Groq'});
 await expect(generate).toBeDisabled();
 expect(requestCount).toBe(0);
 await page.getByLabel('Send the displayed project details to Groq for this page.').check();
 await generate.click();
 await expect(page.getByRole('heading',{name:'Proposed AI draft'})).toBeVisible();
 await expect(editor).toHaveValue('Current home draft');
 await page.getByText('Facts cited by the draft').click();
 await expect(page.getByText('Business idea: “I repair boats”')).toBeVisible();
 await page.getByRole('button',{name:'Apply AI draft to this page'}).click();
 await expect(editor).toHaveValue(/Get your boat ready for the water/);
 await expect(page.getByText('Boat Repair Enquiries',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'About',exact:true}).click();
 await expect(editor).toHaveValue('Existing About draft stays intact');
 await page.reload();
 await page.getByRole('button',{name:'Home',exact:true}).click();
 await expect(editor).toHaveValue(/Get your boat ready for the water/);
 await expect(page.getByText('Boat Repair Enquiries',{exact:true})).toBeVisible();
});

test('exhausted configured Groq leaves the local copy unchanged and available',async({page})=>{
 await page.route('**/api/providers',p=>p.fulfill({json:[{id:'groq',kind:'text',enabled:true}]}));
 await page.route('**/api/generate',p=>p.fulfill({status:429,json:{error:'Daily AI writing limit reached.'}}));
 await page.goto('/');
 await page.getByLabel('What are you building?').fill('I repair boats and want customers to send repair requests');
 await page.getByRole('button',{name:'Start planning'}).click();
 await page.getByRole('navigation',{name:'Workspace sections'}).getByRole('button',{name:/Content/}).click();
 const editor=page.getByLabel('Page draft');
 await editor.fill('Visitor’s unchanged copy');
 await page.getByRole('group').filter({hasText:'Ask Groq for a draft of'}).locator('summary').first().click();
 await page.getByLabel('Send the displayed project details to Groq for this page.').check();
 await page.getByRole('button',{name:'Generate with Groq'}).click();
 await expect(page.getByRole('alert')).toContainText('at its request limit');
 await expect(editor).toHaveValue('Visitor’s unchanged copy');
 await page.getByRole('button',{name:'Preview fresh draft'}).click();
 await expect(page.getByRole('heading',{name:'Proposed replacement'})).toBeVisible();
});
