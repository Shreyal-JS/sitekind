# Phase 5 media review

## Local setup

- Start the Vite frontend and the Node gateway. Search needs no credential for Openverse or Wikimedia Commons.
- Optionally set `UNSPLASH_ACCESS_KEY` in the gateway's local `.env`; use only the Access Key, not the Secret Key. Restart the gateway. Do not expose keys to the browser or commit them. [Unsplash API guidelines](https://help.unsplash.com/en/articles/2511245-unsplash-api-guidelines).
- Pexels is never required. It is only an automatic fallback if the operator already has a key. Stock video retrieval is separate from video generation, which remains disabled.
- With no gateway, Sitekind tries the key-free Commons endpoint in the browser. This may still fail when the network or Commons is unavailable; the search error links to the original source.

## Scope and behavior

- Stock sources are selected automatically per media type and license filter. Configured Unsplash is tried for photos, Openverse for photos/audio, and Wikimedia Commons as fallback (first for video). Unsplash and Pexels are excluded from the public-domain filter. Result cards show attribution, license and original source. Short response caching and coalescing reduce repeated requests; fast, bounded retries for transient Openverse errors and provider cooldowns protect the interactive path.
- Unsplash previews use the returned hotlinked image URL. Photo and photographer links include referral tags. Explicit **Save asset** sends a gateway request to the provider's signed, validated download-tracking reference before adding the photo. Search/display do not count as selection events. Selection references expire after 30 minutes or gateway restart (search again); they are not saved to project data.
- Selecting a page and section can suggest a simple contextual query; results from the active source get a small lexical title relevance adjustment. This is not image recognition or semantic ranking. Saved assets carry page, section, author, license/link, accessibility notes, and review status.
- Metered and self-hosted image generation stay opt-in and independent. If configured, generated JPEG/PNG/WebP images can be saved as browser-local blobs, associated with pages/sections, and downloaded. The browser store holds up to 24 files or 60 MB; per project there are up to 12 generated references and a per-image 10 MB limit. Removing a project reference does not delete shared bytes used by saved copies. Clear all local data to free browser storage. A project JSON import restores references, not binary files; download anything needed before switching devices.
- Review the original asset license and third-party rights before publishing. Local generation availability does not establish usage rights, actual provider billing or production readiness.

## Verification

Run `node --test tests/assets.test.js tests/media-gateway.test.js` and `npm run test:e2e -- e2e/media.spec.ts`. Provider fixtures test failure, retry, attribution, tracking and actual local download bytes; they do not establish a live provider result. Smoke-test Unsplash photo search and saving with your own server-side key separately. Then check a key-free Commons video query and inspect the license link.
