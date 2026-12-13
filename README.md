# AFTERHOURS — Discover. Enter. Watch.

Free, **adult-only (18+)** video discovery platform. Premium dark interface,
accounts, favourites, history, reporting, admin dashboard — and a proper
**installable PWA** with an Android-style bottom navigation.

> ⚠️ **Development build — read this first.** No video provider is connected
> yet, so the catalogue shows clearly-labelled **DEMO DATA** (placeholder
> titles/gradient artwork, no real third-party video). Nothing pretends a
> provider is live. Connect AdultEmbed in Admin → Video Provider Settings (tick the
> embedding checkbox → Test connection → Enable). AdultEmbed's API is open, so no key is
> required; see [DEPLOYMENT.md](DEPLOYMENT.md). Provider keys
> are **server-side only** (`provider-adapter.mjs`), never in frontend code.

## Run it

Static site — no build step, no dependencies:

```sh
# any static server, e.g.
python3 -m http.server 8000
# then open http://localhost:8000
```

For installable-PWA behaviour (service worker + install prompt) serve over
**HTTPS** (or `localhost`) — browsers require a secure context.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Member | `member@afterhours.demo` | `DemoPass18!` |
| Admin | `owner@afterhours.demo` | `OwnerPass18!` |

## Install on Android (PWA)

1. Open the hosted HTTPS URL in Chrome on Android.
2. Tap **Install** in the prompt bar (or ⋮ → *Install app*).
3. AFTERHOURS appears on the home screen with its own icon, opens full-screen
   (no browser chrome), and works offline from the cached app shell.

Deep links: `?route=browse` · `?route=categories` · `?route=favourites`
(also registered as manifest shortcuts).

## Files (flat repo layout)

| File | Purpose |
|---|---|
| `index.html` | App shell: age gate, header, bottom nav, modals |
| `app.js` | UI + demo data + accounts/favourites/history/reports + admin |
| `styles.css` | Premium dark theme, Android/Material polish, safe-area support |
| `manifest.webmanifest` | PWA manifest (name, icons, shortcuts, theme) |
| `sw.js` | Service worker — offline app shell, cache-first assets |
| `icons/` | 192/512 (+ maskable) PNG icons, apple-touch, favicon |
| `adultembed.js` | Browser client for the open AdultEmbed API (browse + get-embed) |
| `provider-adapter.mjs` | Server-side AdultEmbed adapter (wire real docs here) |
| `schema.sql` | PostgreSQL schema for production |
| `DEPLOYMENT.md` | Go-live steps, secrets, testing checklist |
| `AGE-ASSURANCE.md` | Age-verification requirements before launch |
| `MODERATION.md` | Consent/takedown/moderation procedure |
| `DATABASE.md` | Database overview |

## Explicitly excluded

No paid minutes, tokens, wallets, payments, subscriptions or checkouts.
Viewing permitted provider embeds is free. Initial market: South Africa;
international access is subject to legal clearance per jurisdiction.
