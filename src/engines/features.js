import {featureOptions,estimate} from './scope.js';
const rules=[
['Booking / scheduling',/\b(?:appointments?|bookings?|reservations?)\b/i,'Let visitors reserve a time.','Confirm availability, cancellation and staff responsibilities.'],
['Notifications',/\b(?:reminders?|notifications?|email alerts?|sms alerts?)\b/i,'Notify users about events.','Confirm channels, consent and delivery failures.'],
['Payment integration',/\b(?:payments?|upi|pay online|payment gateway)\b/i,'Collect payments.','Confirm provider, refunds and reconciliation.'],
['Cart and checkout',/\b(?:online store|shopping cart|checkout|e-?commerce)\b/i,'Allow customers to place orders.','Confirm delivery and checkout policies.'],
['Inventory management',/\b(?:inventory|stock levels?)\b/i,'Track stock.','Define stock sources and adjustment permissions.'],
['Order tracking',/\b(?:order tracking|track orders?|delivery status)\b/i,'Show order progress.','Define order states and integrations.'],
['Authentication',/\b(?:login|sign[ -]?in|user accounts?)\b/i,'Provide secure account access.','Define recovery and session management.'],
['Customer dashboard',/\b(?:customer dashboard|client portal|customer portal)\b/i,'Give customers a private workspace.','Specify which records users may access.'],
['Role-based permissions',/\b(?:staff access|admin access|permissions|user roles)\b/i,'Restrict actions by responsibility.','Define server-enforced permission matrix.'],
['CMS / admin dashboard',/\b(?:update content|edit content|admin dashboard|content management)\b/i,'Allow staff to maintain content.','Define publishing and backup workflows.'],
['File uploads',/\b(?:uploads?|attachments?)\b/i,'Accept files.','Define limits, validation and retention.'],
['Search and filtering',/\b(?:filters?|filtering|searchable|search products?)\b/i,'Find relevant records.','Define searchable fields and categories.'],
['Multilingual interface',/\b(?:multilingual|multiple languages|translation)\b/i,'Support languages.','Confirm translation ownership.'],
['Reports / exports',/\b(?:reports?|csv|excel export|export data)\b/i,'Retrieve structured records.','Define reporting fields and permissions.'],
['API integration',/\b(?:api|external systems?|webhooks?)\b/i,'Connect external services.','Confirm access, quotas and errors.'],
['CRM integration',/\b(?:crm|lead management)\b/i,'Connect enquiries to sales.','Confirm provider and consent.'],
['PWA / offline support',/\b(?:offline|pwa|installable)\b/i,'Support offline workflows.','Define caching and synchronization.'],
['Advanced forms',/\b(?:enquir(?:y|ies)|inquir(?:y|ies)|rfq|quotations?|contact forms?|(?:repair|service|quote) requests?)\b/i,'Collect structured requests.','Define fields, destination and spam controls.'],
['Interactive calculator',/\b(?:calculator|calculate|instant estimate)\b/i,'Estimate quantities or costs.','Confirm formulas and input limits.'],
['Workflow automation',/\b(?:automate|automation|approval workflow|repetitive tasks)\b/i,'Reduce repetitive work.','Map triggers, exceptions and recovery.'],
['Subscriptions / memberships',/\b(?:subscriptions?|memberships?|recurring billing)\b/i,'Manage recurring access or billing.','Confirm billing and cancellation.']];
const goals={'Sell products':['Product catalogue','Cart and checkout'],'Get bookings':['Booking / scheduling'],'Generate enquiries':['Advanced forms'],'Build credibility':['Media gallery'],'Educate visitors':['Blog / CMS']};
const sectors={Agriculture:['Seasonal availability calendar','Crop catalogue and wholesale RFQ'],Construction:['Project portfolio filters','Quotation calculator'],Healthcare:['Specialist directory'],Retail:['Product catalogue'],Education:['Course directory'],Hospitality:['Availability calendar']};
const str=v=>typeof v==='string'?v.trim():'';
const negative=(s,m)=>/\b(?:no|not|without|avoid|do not need|don't need|do not want|don't want)\s+(?:an?\s+|any\s+|online\s+|user\s+|customer\s+){0,3}$/i.test(s.slice(Math.max(0,m.index-55),m.index));
export function recommendFeatures(d){
 const catalogue=new Map(featureOptions(d)),seen=new Map(),excluded=new Set(),selected=new Set(d.selectedFeatures||[]);
 function add(name,priority,reason,evidence,source,question){if(catalogue.has(name)&&!seen.has(name)&&!excluded.has(name))seen.set(name,{name,priority,reason,evidence,source,question,cost:catalogue.get(name),selected:selected.has(name)})}
 for(const [name,re,reason,question] of rules){const hits=['customNeed','requirements','workflow','description','access','integrationDetails'].flatMap(k=>{const s=str(d[k]),m=s.match(re);return m?[{k,s,m}]:[]});if(hits.some(h=>negative(h.s,h.m))){excluded.add(name);continue}const h=hits[0];if(h)add(name,'Requirement match',reason,h.m[0],h.k,question)}
 if(d.confirmed_goal||d.goal&&d.goal!=='Generate enquiries')for(const name of goals[d.goal]||[])add(name,'Goal suggestion','May support the stated objective.',d.goal,'goal','Is this required in the first release?');
 for(const name of sectors[d.industry]||[])add(name,'Optional industry idea','May be useful in this industry.',d.industry,'industry','Does this solve a real business need?');
 return [...seen.values()];
}
const server=new Set(['Authentication','Customer dashboard','Role-based permissions','CMS / admin dashboard','Booking / scheduling','Appointment booking','Booking workflow','Cart and checkout','Inventory management','Order tracking','Payment integration','Checkout and payment integration','File uploads','Reports / exports','Notifications','Workflow automation','Subscriptions / memberships','Enrollment workflow','API integration','CRM integration','Invoices / receipts','Advanced forms']);
export function feasibility(d){
 const scope=estimate(d),names=scope.chosen.map(x=>x[0]),backend=names.some(n=>server.has(n)),warnings=[],recurring=[];
 if(backend){warnings.push('Dynamic workflows need a backend or managed service, protected storage and server-side validation.');recurring.push({category:'Backend and database',basis:'Hosting, storage, bandwidth and backups depend on provider and usage.'})}
 if(names.some(n=>['Payment integration','Checkout and payment integration','Subscriptions / memberships'].includes(n))){warnings.push('Confirm payment provider, webhook validation, refunds and reconciliation.');recurring.push({category:'Payment processing',basis:'Transaction fees depend on provider and volume.'})}
 if(names.some(n=>['Notifications','CRM integration','Live chat integration'].includes(n)))recurring.push({category:'Messaging or CRM',basis:'Subscription or per-message charges may apply.'});
 if(names.includes('File uploads'))recurring.push({category:'File storage',basis:'Storage, bandwidth and scanning depend on file volume.'});
 if(names.includes('PWA / offline support'))warnings.push('Define caching and synchronization; avoid caching sensitive records by default.');
 if(d.industry==='Healthcare'&&backend)warnings.push('Review health-data privacy, minimum collection and access controls.');
 if(names.includes('Authentication'))warnings.push('Confirm authorization, recovery and account lifecycle.');
 if(backend&&/\b(?:static only|no backend|without backend)\b/i.test([d.existingStack,d.requirements,d.customNeed].map(str).join(' ')))warnings.push('Potential conflict: static-only requirement versus dynamic workflows.');
 const b=str(d.budgetTarget).replace(/[,₹\s]/g,''),budget=/^\d+$/.test(b)?Number(b):null;
 if(budget!==null&&budget<scope.subtotal)warnings.push('The sample development subtotal exceeds the stated budget.');
 if(scope.unpriced)warnings.push('Custom or detailed requirements need manual pricing.');
 if(scope.unknownFeatures.length)warnings.push('Selected features outside the catalogue require manual pricing.');
 return {architecture:backend?'Frontend + protected backend or managed service':'Static or client-rendered frontend; add services if required',warnings,recurring,assumptions:['Development rates are illustrative INR estimates.','Recurring costs are excluded and provider prices are not assumed.','Suggestions are not priced until selected.'],selected:names,unknown:scope.unknownFeatures,budget,scope};
}
export function featurePlan(d){return {recommendations:recommendFeatures(d),feasibility:feasibility(d),customRequirement:str(d.customNeed)}}
