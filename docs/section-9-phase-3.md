# Sitekind pre-launch checklist: Phase 3 review

This branch is for local review, not a production deployment. The gateway stays
on loopback. No account, mail provider, or domain is created for you.

## Start the private Studio

Use Node 22.13+ or newer. Install packages with `npm ci`, copy `.env.example` to
`.env`, and generate a unique strong admin password. Run
`node server/studio-password.mjs` and provide that password on standard input in
a **private terminal**. Keep the password in a password manager and paste only
the resulting hash into the local `SITEKIND_STUDIO_ADMIN_HASH` value in `.env`.
Do not commit the file or place credentials in client builds.

For loopback review, set `SITEKIND_STUDIO_ENABLED=yes`,
`SITEKIND_STUDIO_LOCAL_HTTP=yes` and
`SITEKIND_STUDIO_ORIGIN=http://127.0.0.1:5173`. Start `npm run gateway` in one
terminal and `npm run dev` in another. Use `http://127.0.0.1:5173` consistently
rather than switching between that and localhost. Open `/#/admin` to sign in.
The workspace Studio can save either a full-site or selected-features enquiry
after consent. If the gateway is disabled, it only offers a local download.

The local SQLite file stores leads and private session records. Keep it outside
any public directory. Include it in a protected backup and set a retention
policy before launch. Opening the dashboard does not expose leads without an
authenticated session. When the dashboard is enabled, a single owner password
is required and no visitor accounts are created.

## Email notifications

Email is disabled by default. After you approve and configure a sender and
recipient you control, set `SITEKIND_EMAIL_ENABLED=yes`, `RESEND_API_KEY`,
`SITEKIND_NOTIFY_FROM` and `SITEKIND_NOTIFY_TO` privately. By design an accepted
enquiry is persisted before an email is attempted; the owner dashboard shows
notification status. An email contains only the enquiry scope and reference,
not the contact details or optional brief. The review tests use a fake transport;
an actual inbox receipt is a separate test.

## Website and competitor research

Optionally set `SITEKIND_RESEARCH_HOSTS` to exact, comma-separated hostnames
you have approved for public research. The Research view can compare the title,
description, headings and navigation of two public HTTPS pages and export the
sources and timestamps to JSON. The server checks automated access rules,
uses public DNS addresses, refuses redirects, limits response sizes and does
not execute site scripts. Pages that require JavaScript, login, or a redirect
may not be analyzable. It is not a crawler, a vulnerability scanner, or a
performance/accessibility audit.

## Media

Openverse and Wikimedia Commons do not use a Sitekind key. Pexels requires a
local `PEXELS_API_KEY`. Production availability, quotas and asset rights are
separate from fixture tests. No provider's real billing ceiling can be inferred
from the local image request ledger. Keep public video generation disabled.

Before releasing, wire same-origin HTTPS and deployment secrets, a backup and
retention policy, and production abuse limits; verify real providers and mail,
physical-device behavior and the public deployment. The local gateway should
not be publicly exposed unchanged.
