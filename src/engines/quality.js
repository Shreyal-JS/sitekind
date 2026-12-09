export function readiness(data,kit){return [['Business identity',!!data.name?.trim()],['Business description',!!data.description?.trim()],['Audience',!!data.audience?.trim()],['Offerings',!!data.offer?.trim()],['Delivery or access',!!data.access?.trim()],['Public contact',!!data.contact?.trim()],['Pages selected',!!data.pages?.length],['Verified credentials / proof',!!data.proof?.trim()],['Drafts for selected pages',data.pages.every(p=>!!kit[p]?.trim())]]}
import {auditCopy, planPage} from './content.js';
import {structureReport} from './structure.js';
import {designPlan} from './design.js';

const luminance = (hex) => {
  if (!/^#[\da-f]{6}$/i.test(hex)) return NaN;
  const channels = hex.slice(1).match(/../g).map((value) => {
    const c = parseInt(value, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
};
export const contrastRatio = (a, b) => {
  const values = [luminance(a), luminance(b)];
  return (Math.max(...values) + .05) / (Math.min(...values) + .05);
};

export function auditProject(data, kit) {
  const issues = [];
  const add = (view, message, page = '', severity = 'review') => issues.push({view, message, page, severity});
  for (const page of data.pages) {
    const copy = kit[page] ?? '';
    if (!copy.trim()) add('Content', 'Add a draft for this page.', page, 'missing');
    for (const message of auditCopy(copy, data)) add('Content', message, page);
    for (const {label} of planPage(data, page).missing) add('Content', 'Confirm: ' + label, page);
  }
  for (const warning of structureReport(data).warnings) add('Structure', warning);
  const {palette, buttonText} = designPlan(data);
  const ratio = contrastRatio(palette[0], buttonText);
  if (Number.isFinite(ratio) && ratio < 4.5) add('Design', 'Primary button text is below 4.5:1 contrast.');
  for (const asset of data.savedAssets ?? []) {
    if (!asset.reviewed) add('Media', 'Review rights at the source: ' + asset.title, asset.page);
    if (asset.kind === 'image' && !asset.alt?.trim()) add('Media', 'Add alt text or document decorative intent: ' + asset.title, asset.page);
  }
  return {scope:'Checks the saved plan only, not a live website or accessibility compliance.', issues};
}
