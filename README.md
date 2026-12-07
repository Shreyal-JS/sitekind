# Sitekind
A dependency-free website content planning prototype. Open index.html or serve with `python -m http.server 8000`. Deploy on any static host, including GitHub Pages.

Features: industry-dependent questionnaire, editable page drafts, SEO metadata, media search links, local persistence, Markdown and JSON exports. No API credentials needed. Drafts are deterministic templates, not AI-generated prose. Media links lead to external searches; no assets are fetched or license-verified. The motion sample is inline SVG. No backend, authentication, or cloud sync. Review all content before publishing.

## Design studio (v0.2)
After generating a content kit, open Design studio for industry/goal/personality-based style suggestions, alternative design direction, color roles, optional local logo color extraction, contrast estimates, typography and motion guidance, and page-specific desktop/mobile placeholder wireframes. Export the design brief separately or with the content kit. No finished site is generated. Recommendations use local heuristics, not AI; logo extraction is approximate and only derived hex colors are stored. Wireframes are schematic, not style-specific finished layouts.


## Optional developer handover
The content kit includes a Work with a developer tab with contact, budget, timeline, notes, explicit consent and optional brief inclusion. By default it downloads a JSON request locally; no lead is transmitted. Set INTAKE_ENDPOINT to a private HTTPS endpoint that validates requests, rate limits, stores leads securely and returns a successful HTTP status only after persistence. Publish a privacy notice before enabling online intake. Never store customer leads in this public repository.

## v0.4 planning and estimates
Adds local readiness checklist, research notes, sitemap summary, localization and technical notes, industry-specific feature selection, illustrative INR estimate, custom workflow intake and two hiring scopes. Competitor crawling, actual translation, advanced AI, paid credits, cloud storage and admin dashboard are not implemented. No payment is collected. Prices are placeholders. Online enquiry intake requires a configured private endpoint.
