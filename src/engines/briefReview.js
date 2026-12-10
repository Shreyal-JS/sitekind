import {auditCopy, planPage} from './content.js';
import {contrast, designPlan} from './design.js';
import {structureReport} from './structure.js';
import {feasibility} from './features.js';
import {statedOffer} from './discovery.js';

const string = value => typeof value === 'string' ? value.trim() : '';
const normal = value => string(value).normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,' ');
const emails = value => [...new Set(String(value).match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [])];
const actionPhrases = /(?:^|\n)\s*(?:#{1,4}\s+)?(book now|shop now|buy now|request (?:a |an )?(?:quote|booking|estimate)|request a repair estimate|explore the resources|view our work)\b/gi;
const expectedActions = {
  'Generate enquiries': /request|quote|estimate/i,
  'Get bookings': /book/i,
  'Sell products': /buy|shop/i,
  'Build credibility': /view our work/i,
  'Educate visitors': /resources/i,
};
const voiceStyles = {
  'Formal and precise': ['Minimalism','Swiss design','Flat design'],
  'Friendly and casual': ['Organic','Flat design','Bento grid','Minimalism'],
  'Bold and confident': ['Neo-brutalism','Bento grid','Swiss design','Editorial'],
};

export function reviewBrief(data, drafts) {
  const visual = designPlan(data);
  const structural = structureReport(data);
  const technical = feasibility(data);
  const issues = [];
  const flag = (area, text, page = '', severity = 'Review') => issues.push({area,text,page,severity});
  const contact = new Set(emails(string(data.contact)).map(normal));
  if (!string(data.description))flag('Overview','Add a business or project description.','','Missing');
  if (!string(data.offer) && !statedOffer(data.description))flag('Overview','Describe the product or service to make the brief specific.');
  for (const page of data.pages) {
    const draft = string(drafts[page]);
    if (!draft) { flag('Content','This page has no draft.',page,'Missing'); continue; }
    for (const text of auditCopy(draft, data))flag('Content',text,page);
    for (const email of emails(draft)) if (!contact.has(normal(email)))flag('Content','Email not found in the confirmed public contact field: '+email,page);
    const expectation = expectedActions[data.goal];
    if (expectation && ['Home','Contact','Products / Services'].includes(page)) {
      for (const [,action] of draft.matchAll(actionPhrases)) {
        if (!expectation.test(action))flag('Content','Call to action may conflict with the project goal: '+action,page);
      }
    }
    const plan = planPage(data,page);
    if (!plan.seo.title)flag('Content','Add a title for search and sharing.',page);
  }
  if (string(data.name) && data.name!=='Untitled project') {
    const home = string(drafts.Home);
    if (home && !normal(home).includes(normal(data.name)))flag('Content','The home draft does not mention the project name. Verify your brand naming.','Home');
  }
  if (voiceStyles[data.tone] && !voiceStyles[data.tone].includes(visual.style))flag('Design','The selected visual style and brand voice may pull in different directions; confirm the pairing.');
  const pairs = [
    ['Body text on background',visual.palette[4],visual.palette[2]],
    ['Body text on surface',visual.palette[4],visual.palette[3]],
    ['Primary button text',visual.buttonText,visual.palette[0]],
    ['Accent used as text on background',visual.palette[1],visual.palette[2]],
  ].map(([label,a,b])=>({label,ratio:Number(contrast(a,b).toFixed(2)),meetsTarget:contrast(a,b)>=4.5}));
  for (const {label,meetsTarget} of pairs) if(!meetsTarget)flag('Design',label+' is below the 4.5:1 normal-text contrast target.');
  for (const warning of structural.warnings)flag('Structure',warning);
  for (const warning of technical.warnings)flag('Scope',warning);
  for (const media of data.savedAssets||[]) {
    if(!media.reviewed)flag('Media','Review the asset licence at its source: '+media.title,media.page);
    if(media.kind==='image'&&!string(media.alt))flag('Media','Add alt text, or designate the image decorative during implementation: '+media.title,media.page);
  }
  return {scope:'Local plan checks only. Findings need review; this is not a live website or accessibility audit.',issues,pairs,architecture:technical.architecture};
}
