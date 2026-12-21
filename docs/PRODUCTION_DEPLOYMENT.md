# wallMax — Production Deployment, Migration & Recovery Guide

This runbook covers PostgreSQL provisioning, environment variables, backups, safe Prisma migrations, builds, and post-deployment verification for **wallMax**.

> **Safety Rule:** Never run `prisma migrate reset` or `prisma db push --force-reset` against a staging or production database containing customer, order, or catalog records.

---

## 1. Environment Variables

Configure all required variables in your hosting platform (e.g. Vercel Project Settings or server `.env`) before starting the production server. Never commit real `.env` files or secrets to Git.

### Required in Production
| Variable | Purpose | Notes |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string (Neon, Supabase, RDS, etc.) | Use `?sslmode=require`. Production fails closed with HTTP `503` if missing or unreachable (zero silent JSON fallback). |
| `AUTH_SECRET` | Auth.js / NextAuth JWT signing secret | Minimum 16 chars (generate 32 random bytes: `openssl rand -base64 32`). Admin login/middleware fail closed if missing. |
| `NEXTAUTH_URL` | Canonical auth callback origin | Set to your `https://` production domain. |
| `ADMIN_EMAIL` | Primary admin login email (for `prisma db seed`) | Required by `prisma/seed.ts` in production. |
| `ADMIN_PASSWORD` | Primary admin login password (for `prisma db seed`) | Required by `prisma/seed.ts` in production; placeholder defaults are rejected. |
| `ADMIN_NAME` | Admin display name | Example: `wallMax Admin`. |
| `NEXT_PUBLIC_SITE_URL` | Public site origin | Used for canonical URLs, OpenGraph, `robots.txt`, and `sitemap.xml`. |

### Public Business Profile (Set Verified Showroom Details)
| Variable | Purpose |
| :--- | :--- |
| `NEXT_PUBLIC_BUSINESS_NAME` | Public brand name (`wallMax`) |
| `NEXT_PUBLIC_BUSINESS_PHONE` | Live showroom phone number |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Live WhatsApp number without `+` |
| `NEXT_PUBLIC_BUSINESS_EMAIL` | Customer support / privacy email |
| `NEXT_PUBLIC_BUSINESS_ADDRESS` | Verified Biratnagar showroom address |
| `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL` | Showroom map embed URL |
| `NEXT_PUBLIC_GOOGLE_MAPS_DIRECTIONS_URL` | Showroom directions URL |

### Optional Integrations & Degraded Behavior When Unset
| Variable(s) | Purpose | Behavior if Omitted |
| :--- | :--- | :--- |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_FOLDER` | Admin product & room image uploads | Existing seeded local images render normally, but **new admin uploads in `/api/upload/cloudinary` fail with an explicit configuration error in production**. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Distributed serverless rate limiting | Falls back to per-instance in-memory rate limiting (`rate-limit.ts`). Recommended for multi-instance serverless deployments. |
| `GEMINI_API_KEY` | Cloud AI layout/lighting analysis in `/api/ai/analyze-room` | Falls back cleanly to built-in deterministic local CV guidance (`vision-cv-local`); client-side wall preview compositing remains active. |

---

## 2. PostgreSQL Setup & Pre-Migration Backup

Before applying any migration to an existing PostgreSQL database, take a full logical backup:

```bash
# Full schema + data custom-format dump (recommended)
pg_dump "$DATABASE_URL" -Fc --no-owner --no-acl -f "wallmax_backup_$(date +%Y%m%d_%H%M%S).dump"

# Plain SQL readable backup (optional extra copy)
pg_dump "$DATABASE_URL" --no-owner --no-acl -f "wallmax_backup_$(date +%Y%m%d_%H%M%S).sql"
```

Inspect current schema & migration state:

```bash
npx prisma migrate status
```

---

## 3. Safe Prisma Migration Strategy (`prisma/migrations/`)

Current migrations in `prisma/migrations/`:
1. `20261220000000_init` — Base tables (`User`, `Wallpaper`, `WallpaperImage`, `Order`, `OrderItem`, `ContactMessage`), enums, indexes, and foreign keys.
2. `20261220000001_order_receipt_privacy` — Non-destructive `ALTER TABLE "Order"` adding nullable `receiptTokenHash` and nullable `userId` (`ON DELETE SET NULL`), plus `Order_userId_idx`.
3. `20261220000002_order_idempotency` — Non-destructive `ALTER TABLE "Order"` adding nullable `idempotencyKey` (`Order_idempotencyKey_key` unique index) and nullable `idempotencyRequestHash`.
4. `20261220000003_admin_operations_fields` — Non-destructive `ALTER TABLE` adding `Wallpaper.isAvailable` (`DEFAULT true`) and `ContactMessage.isRead` / `ContactMessage.isResolved` (`DEFAULT false`) with indexes.

### Case A — Brand-New Empty PostgreSQL Database
```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
```

### Case B — Existing Pre-Phase-1.1 Database (Created Previously Without `prisma/migrations/`)
If the tables from `20261220000000_init` already exist, **do not re-run `20261220000000_init`** and never reset. Adopt it cleanly first:

```bash
# 1. Mark the baseline migration as already applied without altering existing tables/rows
npx prisma migrate resolve --applied 20261220000000_init

# 2. Verify status shows 20261220000001_order_receipt_privacy and 20261220000002_order_idempotency pending
npx prisma migrate status

# 3. Apply the additive ALTER TABLE migrations safely
npx prisma migrate deploy
```

### Case C — Existing Post-Phase-1.1 Database (`userId` and `receiptTokenHash` Already Present)
Verify the columns exist first (`\d "Order"` in `psql`), then mark the prior two migrations resolved before deploying Phase 4 idempotency:

```bash
npx prisma migrate resolve --applied 20261220000000_init
npx prisma migrate resolve --applied 20261220000001_order_receipt_privacy
npx prisma migrate status
npx prisma migrate deploy
```

---

## 4. Admin Account Provisioning

After migrations succeed:
1. Ensure `ADMIN_EMAIL`, `ADMIN_PASSWORD` (strong unique password), and `ADMIN_NAME` are set in environment variables.
2. Run `npx prisma db seed` (upserts the admin account with `bcrypt` cost `12` and seeds any missing catalog items).
3. Note: Re-running `db:seed` also refreshes `WallpaperImage` records for demo catalog slugs; avoid running it over heavily customized production catalog images unless intended. Instead, manage catalog items through `/admin/wallpapers` or update the admin password via a targeted one-off script.

---

## 5. Build & Start Commands

Recommended Node.js runtime: **Node 20 LTS or Node 22 LTS** in production.

```bash
npx prisma generate
npm run typecheck
npm run lint
npm run build
npm run start
```

> **Windows Node v26 Local Note:** If building locally on Windows with Node `v26.13.x`, pass `--no-maglev --no-sparkplug --no-concurrent-recompilation` with `UV_THREADPOOL_SIZE=1`, `RAYON_NUM_THREADS=1`, and `TOKIO_WORKER_THREADS=1` to avoid V8 JIT worker access violations (`3221225477`).

---

## 6. Rollback & Recovery Procedure

1. **Application Rollback:** Re-deploy the previous application release tag/commit (Vercel instant rollback). Because `20261220000001_order_receipt_privacy` only adds nullable columns, existing rows remain readable.
2. **Database Recovery:** Restore from the pre-migration `.dump` file into a staging/recovery database first, verify counts, then swap connection string or restore:
   ```bash
   pg_restore --clean --if-exists --no-owner --no-acl -d "$DATABASE_URL" wallmax_backup_YYYYMMDD_HHMMSS.dump
   ```
3. **Database Outage Behavior:** If PostgreSQL becomes unreachable in production, API routes return HTTP `503` and SSR routes render the controlled error boundary—production never silently falls back to `.local-data/store.json`.

---

## 7. Post-Deployment Verification Checklist

- [ ] `/` and `/wallpapers` return HTTP `200` with live PostgreSQL products.
- [ ] `/privacy`, `/terms`, `/contact`, `/robots.txt`, and `/sitemap.xml` return HTTP `200`.
- [ ] Unauthenticated `GET /admin` redirects (`307`) to `/admin/login`.
- [ ] Signing in as verified `ADMIN` at `/admin/login` opens `/admin` with `X-Robots-Tag: noindex, nofollow`.
- [ ] Authenticated `CUSTOMER` session requesting `/admin` receives `403`.
- [ ] Guest checkout creates an order (`201`), decrements roll stock inside `$transaction`, and authorizes `/order-success/<id>` via `HttpOnly` receipt cookie while denying unauthorized access without revealing order existence.
- [ ] Verify showroom phone, WhatsApp, email, and Biratnagar address displayed in footer and legal pages reflect real store values.
