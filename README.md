# Sitekind

Sitekind is a local-first workspace for website copy, design, page structure,
stock media and scope planning. It does not build or publish a finished website.

## Run the current Phase 5 review build

Use Node.js 22.13+ and run:

```sh
npm ci
npm run dev
```

For the built app, run `npm run build` and `npm run preview`. No deployment
has been made. Privacy, terms and optional feedback are available in the footer.
This review build is marked noindex.

- **Design:** generate project palettes or extract colors from a logo on-device.
  The site's light/dark toggle is separate from your project's palette.
- **Media:** choose Illustrations just after Images. The search uses licensed
  external catalogues; review the license and attribution before publishing.
- **Planning:** the blueprint, local saved projects, drafts, scope estimates and
  wireframes remain. The AI build handover, planning file exports, public hiring
  and enquiries, and Research workspace are retired.
- The optional Groq page-writing tool is separate from the retired build handover.
  The gateway still supports it and retains authorized access to existing
  private Studio records. No previously saved project or enquiry is deleted.

## Historical notes


The sections below describe earlier prototypes and decisions. Ignore older
launch commands and integration status when reviewing the current build.

## Design studio (v0.2)
After generating a content kit, open Design studio for industry/goal/personality-based style suggestions, alternative design direction, color roles, optional local logo color extraction, contrast estimates, typography and motion guidance, and page-specific desktop/mobile placeholder wireframes. Export the design brief separately or with the content kit. No finished site is generated. Recommendations use local heuristics, not AI; logo extraction is approximate and only derived hex colors are stored. Wireframes are schematic, not style-specific finished layouts.


## Optional developer handover
The content kit includes a Work with a developer tab with contact, budget, timeline, notes, explicit consent and optional brief inclusion. By default it downloads a JSON request locally; no lead is transmitted. Set INTAKE_ENDPOINT to a private HTTPS endpoint that validates requests, rate limits, stores leads securely and returns a successful HTTP status only after persistence. Publish a privacy notice before enabling online intake. Never store customer leads in this public repository.

## v0.4 planning and estimates
Adds local readiness checklist, research notes, sitemap summary, localization and technical notes, industry-specific feature selection, illustrative INR estimate, custom workflow intake and two hiring scopes. Competitor crawling, actual translation, advanced AI, paid credits, cloud storage and admin dashboard are not implemented. No payment is collected. Prices are placeholders. Online enquiry intake requires a configured private endpoint.


## v0.5 — Free-first launch
All planning tools remain free; no AI API calls, subscriptions, payments, or model credits are provided. New role-based onboarding, expanded scope builder with dependency estimates, custom requirements, editable wireframes, and external-AI handover exports. AI handover generates local Markdown/JSON files; users independently open their selected AI and submit files using their own accounts. Estimates are illustrative; custom work is unpriced. Browser storage is not secure storage for secrets. Review exported data before sharing. Online lead intake still requires a private endpoint; competitor research, translation, advanced audits, authentication, cloud storage and integrations are not automated.


## v0.6 — Showcase and flexible inputs
Ten original CSS design studies are accessible before project completion. They are illustrative concepts, not AI-generated websites or client portfolio work. Selecting a study saves a preferred style. Open-ended select fields provide an Other text input, saved locally and exported in the AI and scope briefs; custom answers use general heuristic recommendations. Optional support: set SUPPORT_URL in index.html to your own verified HTTPS creator support page. The support link remains hidden until configured. No payment or AI execution occurs in Sitekind. JavaScript syntax checked; full browser testing remains pending.


## Phase 1 refactor (review branch)
Native ES modules separate the existing UI, content/design/scope/handover engines, media link adapter, storage, configuration and catalog. No build dependencies. Serve from repository root with `python -m http.server 8000` and open http://localhost:8000 (do not use file://). Run `npm test` using Node.js 20+. Current UI and heuristic engines are transitional; no React migration, real asset retrieval, AI generation or production backend in this refactor. Existing local storage key is retained. Main remains unchanged pending review.


## Phase 1B — React/TypeScript review build
Run `npm install`, `npm run dev`, `npm run build`, and `npm test`. The new entry is a React application with typed wrappers around the existing JavaScript engines. Original DOM prototype remains in src/app.js for reference. The interface is rewritten, not feature-parity complete: logo extraction, showcase, detailed scope fields and some advanced planning controls are not yet migrated. Media remains search links, not live retrieval; content remains template-based. No model calls or payment integration. Browser/build validation is required before merging. Keep main unchanged.


## Phase 1C — Workspace modules and routing
The workspace views are separate React modules, with hash-based navigation supporting refresh and browser history. Restored local logo extraction, wireframe editing and exports, optional detailed scope, research notes, readiness, combined AI export and consent-based local enquiry preparation. No automatic lead delivery, live OSINT, media fetching, or real AI content generation. Showcase is intentionally not restored as the previous design studies failed the quality bar. Build and browser tests still require execution; do not merge until verified.


## Phase 1D/E — Responsive refinement and regression gates
Run `npm install`, `npm run build`, `npm test`, `npx playwright install chromium`, then `npm run test:e2e`. Browser tests exercise the production preview in desktop and mobile Chromium profiles, including all nine routes, persistence, scope dependencies, file downloads, consent and keyboard navigation. The review branch is not release-ready until these commands pass. Local storage is sanitized on load, the initial industry is no longer Agriculture, page edits preserve existing drafts, and contrast/focus/navigation have been refined. No live media or OSINT service is connected. The prior showcase remains excluded. No AI charges or paid access.


## Phase 2A — Progressive discovery
Evidence-linked local industry, objective and audience suggestions require confirmation; one optional question at a time follows. No LLM or remote research. Existing content generation remains template-based; refresh drafts after editing facts. Phase 1 tests retained; discovery tests added. Review branch only.


## Phase 2B — Content composition and review
Local rule-based page composition separates editable website copy, proposed SEO metadata, missing business facts, topic ideas and media direction. Content Studio previews individual page replacements before applying them; other drafts remain unchanged. Existing projects retain their previous text until regenerated. AI handover includes a content plan JSON. Claim review is pattern-based, not fact verification. The composer is limited to English and known scenarios; it is not semantic AI generation. No AI API calls. New engine and browser tests are included.


## Phase 2C — Feature intelligence
Local rule-based suggestions show evidence and approval controls. Technical feasibility and recurring-cost categories use selected features. Unknown features and custom work remain unpriced. Rates are illustrative. Feature analysis is included in AI handover. No AI inference or paid provider calls.


## Phase 2D — Multimedia discovery (initial)
Openverse image/audio search uses anonymous public access on explicit user action. Filters, pagination, error handling, previews, saved references, license review, attribution and JSON export are implemented. Verify original licenses and other rights. Video/GIF/animation remain external links. Provider tests use fixtures; live network availability and browser CORS remain to be verified. No keys or paid inference. See https://api.openverse.org/v1/.


## Optional provider gateway (local development only)
Copy `.env.example` to `.env`, configure only the providers you intend to use, then run `npm run gateway` in one terminal and `npm run dev` in another (Node 22). The gateway is loopback-only, limits concurrency and requests, and rejects unknown providers. Do not expose it publicly: production requires authentication, per-user quotas, abuse controls and provider-specific hard spending caps. Groq, OpenRouter free router and Ollama text adapters; Pollinations and Cloudflare image adapters disabled unless ALLOW_METERED=yes; ComfyUI image and Wan/LTX/Cog video workflow slots require actual local workflow files and installed model weights. Three video slots share ONE API, not three independent providers. Hosted free quota is not unlimited and configuration is not a billing guarantee. Image batches are sequential with fixed seed (not guaranteed consistency). Generated output is not verified. No live generation tested; no credentials supplied. Existing local tools remain available without gateway.

Stock search: Openverse and Wikimedia Commons require no key; Pexels images/videos use the loopback gateway and PEXELS_API_KEY. Pexels is not CC-licensed; use its own license and attribution. Commons licensing fields are conservatively filtered. Video generation remains ComfyUI workflow slots, not three distinct API engines. Verify live provider access and terms before release.


## Automatic image routing and video generation disabled
Image generation has no visitor provider selector. The gateway selects the lowest fraction of its configured daily request ceiling used, reserves a request before dispatch, persists counters in `.sitekind-private/image-budget.json`, and stops when all configured ceilings are exhausted. UTC day reset, single gateway process only; failed attempts count conservatively and no automatic retry or paid fallback occurs. Set positive `POLLINATIONS_DAILY_IMAGES`, `CF_DAILY_IMAGES`, `COMFY_DAILY_IMAGES` only after determining conservative budgets from actual provider costs, shared account usage and reset rules. Request ceilings do not guarantee neuron/credit limits. Hosted metered routes still require explicit opt-in. Video generation is removed from the UI and rejected by the gateway; stock video search remains. Production requires shared transactional quotas and provider billing caps.


## Phase 2E — Structure intelligence
Custom pages (up to 60), contextual page suggestions, nested sitemap routes, navigation placement, purpose, duplicate route checks and cycle prevention. Existing projects migrate locally without losing selected page copy and wireframes. Page removal requires confirmation; children reattach to the root and saved assets remain available for reassignment. Wireframe sections have desktop/mobile previews, drag handles and keyboard-accessible reorder buttons. Sitemap and wireframe JSON are included in AI handover. Low-fidelity planning only: routes and application behavior are not deployed. No new API credentials required. CI includes structure tests.
