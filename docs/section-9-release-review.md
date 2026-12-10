# Section 9 · Remaining Phase 4 · Review only

The Phase 4A showcase stays intact. This branch adds legal-review pages, local privacy controls, consented feedback, local-only metrics, security baseline checks, SEO preparation and cross-browser smoke tests. It does not deploy anything.

## Review checklist
- Run npm ci, npm run build, npm test, npm run test:e2e and npx playwright test --config playwright.cross.config.ts (install Chromium, Firefox and WebKit).
- Review privacy and terms at /#/privacy and /#/terms. Final operator identity, contact, jurisdiction, actual provider data practices and retention policy must be confirmed before launch. No legal compliance certification.
- Feedback defaults off. With the private Studio configured, set SITEKIND_FEEDBACK_ENABLED=yes to submit synthetic feedback and review/delete it at /#/admin. Owner can also delete individual enquiries; backups and already sent email are not deleted by that action. No real customer data during review.
- Local metrics are opt-in. Separately enable SITEKIND_ANALYTICS_ENABLED=yes (Studio required) and explicitly opt in as a visitor to share future event names. Owner sees 30-day UTC daily aggregate counts and can export them. Server prunes days older than 90 days on writes; disable collection and apply an approved retention policy before launch. No stored visitor ID, raw prompts or IP addresses; rate limits use network addresses temporarily in memory. Counts are not unique visits or reliable conversion attribution.
- Preview headers include noindex, no-referrer, frame blocking, restricted permissions and CSP. Gateway validates loopback host, origin and cross-site requests; unexpected provider errors are redacted. Production TLS, authenticated public proxy, transactional quota limits, backups, monitoring and abuse controls remain release gates.
- Run npm audit --omit=dev and inspect findings; perform independent security/accessibility review, screen-reader testing, actual mobile device tests and provider/mail smoke tests. Automated tests are not a professional audit.
- The review build has a robots.txt disallow-all and noindex. Set the final HTTPS origin only after choosing a domain; npm run seo:preview -- https://your-final-domain.example creates draft public sitemap/robots/canonical map in .sitekind-private/seo-preview, not public or dist. The build generates seven public static showcase summary pages (gallery, five demos and ANSCONS) using the same demo catalog as the interactive workspace. The prepared sitemap includes the root and these seven paths, not hashes or private routes. Public summaries link to interactive demos and remain noindex during review. Do not expose private projects/admin. Review metadata before changing indexing.
- Never expose the loopback gateway unchanged. No public domain, DNS, deployment, external analytics account, billing or real credentials are configured.

## Acceptance boundaries
All code changes remain review-only. CI and live tests have separate statuses. A successful CI run does not prove provider availability, physical-device compatibility, full WCAG conformance, or security/legal readiness.
