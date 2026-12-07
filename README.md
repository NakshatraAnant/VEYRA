# VEYRA

A global gemstone & fine jewellery house: storefront, commerce, bespoke/sourcing/trade workflows and an admin control centre.
Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Prisma + PostgreSQL · React Three Fiber / GSAP / Framer Motion.

> All catalogue, supplier and order data created by the seed script is **demonstration data** and is labelled as such.
> Policy pages are templates flagged for legal review. Nothing here is production-approved.

## Local setup

```bash
npm install
cp .env.example .env          # then fill in SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD / SEED_STAFF_PASSWORD
npm run db:start              # embedded PostgreSQL on port 5433 (keep running)
npm run db:deploy             # apply migrations
npm run db:seed               # demonstration data (refuses to run when APP_ENV=production)
npm run build && npm start    # http://localhost:3000   (or: npm run dev)
```

Admin: `http://localhost:3000/admin/login` with the seeded admin account from `.env`. One staff account for each of the other seven roles (e.g. `product.manager@veyra.local`) and a demo customer (`customer@veyra.local`) are seeded with `SEED_STAFF_PASSWORD`.

## Checks

| Command | What it runs |
| --- | --- |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit + integration tests (integration uses a separate `veyra_test` database, migrated automatically) |
| `npm run test:e2e` | Playwright journeys A–F, extras, and mobile/tablet responsive checks against `http://localhost:3000` |

End-to-end notes:
- If Playwright's bundled Chromium is not installed, point it at system Chrome: `PW_CHROMIUM_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe"`.
- Run against a **freshly started** server and freshly seeded data. Sign-up and sign-in are rate-limited per IP (in memory), so back-to-back suite runs on one server process will hit the limits by design.

## Environments

- `APP_ENV` decides production behaviour (`local`, `test`, `production`). With `APP_ENV=production`: demo payments are disabled, the seed refuses to run, `robots.txt` allows indexing, HSTS is sent.
- Security headers (CSP, HSTS) are computed at **build time** — build with the production environment for the production policy.
- See `.env.production.example` for every production variable. Secrets are read from the environment only; never commit `.env`.

## Integrations (environment-driven, safe local fallbacks)

| Area | Local behaviour | Production configuration |
| --- | --- | --- |
| Payments | Labelled demo mode (no money moves) | `PAYMENT_MODE=razorpay`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`; webhook → `/api/webhooks/razorpay` |
| Email | Logged to the admin message outbox | `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM` |
| WhatsApp | Logged to the outbox | `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_DISPLAY_NUMBER` |
| Storage | `.data/uploads` (private folders served only to owners/staff) | `STORAGE_DRIVER=r2` + `R2_*` |
| Shipping | Manual carrier/tracking entry in admin | `SHIPPING_PROVIDER` + provider credentials |
| CRM | Logged | `CRM_WEBHOOK_URL` |
| Analytics | Consent-gated event bus, no vendor | `NEXT_PUBLIC_ANALYTICS_ID` |
| Product feed | `/api/feeds/products` (real products only; `?demo=1` outside production) | Submit the feed URL to Google Merchant Center |

## Useful routes

`/api/health` · `/sitemap.xml` · `/robots.txt` · `/api/feeds/products` · `/passport/<SKU>` · `/admin`
