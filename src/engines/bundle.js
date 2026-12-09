import {strToU8, zipSync} from 'fflate';
import {aiFiles} from './handover.js';
import {auditProject} from './quality.js';

export function handoverBundle(data, kit) {
  const files = aiFiles(data, kit);
  if (files['.github-copilot-instructions.md']) {
    files['.github/copilot-instructions.md'] = files['.github-copilot-instructions.md'];
    delete files['.github-copilot-instructions.md'];
  }
  files['PLAN-AUDIT.json'] = JSON.stringify(auditProject(data, kit), null, 2);
  files['START-HERE.md'] = '# Start here\n\n1. Review these files for private details, unsupported facts and media permissions.\n2. Open MASTER-PROMPT.md in your chosen AI tool, together with the files it needs.\n3. Approve the architecture and scope before asking for implementation.\n4. Use TESTING-CHECKLIST.md to verify the resulting site.\n\nThis archive is a planning brief, not a generated website. It includes asset references rather than third-party media files.\n';
  return zipSync(Object.fromEntries(Object.entries(files).map(([name, value]) => [name, strToU8(value)])));
}
