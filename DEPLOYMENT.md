# AFTERHOURS — deployment & go-live

## What this build is
A complete, runnable foundation: premium dark storefront, 18+ entry gate, browse/search/categories, in-page player interface, accounts (local demo auth), favourites/history/reports, full admin dashboard incl. **Video Provider Settings**, provider-adapter layer (`provider-adapter.mjs`), PostgreSQL schema (`schema.sql`), and this documentation.

**Honest status:** AdultEmbed is **not connected**. There is no API key or official documentation in the workspace, and endpoints are never invented. The catalogue therefore shows clearly-labelled **DEMO DATA** (placeholder titles/gradient art, no real third-party video). The same UI renders real permitted results once the adapter below is wired.

## Connect AdultEmbed (static build — no backend needed)
AdultEmbed's public API is open + CORS-enabled, so `adultembed.js` calls it straight from the browser. In the app: Admin → Video Provider Settings → tick the embedding-permission box → **Test connection** → tick **Enable** → Save. A key is optional (usage stats only) and is not sent by this build. Confirm the AdultEmbed terms (adultembed.com/terms) allow your use, and test playback on the live HTTPS origin since players are domain-bound.

## Connect a private provider later (server-side route, original plan)
1. Owner supplies: API key + official AdultEmbed documentation (auth scheme, search/metadata endpoints, embed terms, attribution rules, rate limits, usage reporting).
2. Confirm in writing that embedding on a commercial website is permitted. If not, listings show "unavailable" — never bypass.
3. On the server (never in frontend code): set `ADULTEMBED_API_KEY`, `ADULTEMBED_BASE_URL`, `ADULTEMBED_ENABLED=1` via your host's secret manager.
4. Wire the documented calls into `provider-adapter.mjs` (search/getVideo/testConnection), mapping responses into the common schema; keep raw payloads in `raw_source`.
5. Admin → VIDEO PROVIDER SETTINGS → Test connection → enable. Verify a real search + one permitted embed end-to-end (Phase 8/9).

## Production backend
The static front-end runs anywhere. For production you need the Node API the schema/adapter assume:
- Node.js + TypeScript API routes (or Next.js per spec §16) calling `provider-adapter.mjs` server-side only.
- PostgreSQL: apply `schema.sql`; scheduled encrypted backups; migrations on deploy.
- Auth: argon2id/bcrypt password hashing, server-side httpOnly sessions, rate limiting, RBAC (never trust client roles), admin MFA (TOTP/WebAuthn).
- Age assurance: connect an accredited privacy-preserving verification provider before launch in jurisdictions requiring it; store only the verification result/reference, expose `POST /api/age/verify` returning a signed expiring adult token. The built-in gate is an interim deterrent only.
- Hosting: infrastructure that expressly permits lawful adult-content services; HTTPS everywhere; secrets in env/secret-manager only.

## Demo accounts (this build only)
- Member: `member@afterhours.demo` / `DemoPass18!`
- Admin: `owner@afterhours.demo` / `OwnerPass18!` (Admin button appears for staff)

## Explicitly excluded (per spec §18)
No paid minutes, tokens, wallets, payment screenshots/verification, packages, R50/R100 checkout, subscriptions or manual extensions. Viewing is free.

## Testing checklist (Phase 9)
Age gate (<18 blocked) · register/login/logout/reset · search/filter/sort/paginate · dedupe · favourite/history · report → moderation queue · provider test/enable/disable · real embed playback + fullscreen · unavailable handling · analytics labelled demo vs real · backup restore drill.
