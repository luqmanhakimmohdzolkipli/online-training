# Deploy: Vercel + Neon + Cloudflare R2

Personal demo stack. You create accounts and paste **your** values — nothing below is a real secret.

## Why this shape

| Piece | Choice | Note |
|---|---|---|
| Host | Vercel Hobby | Personal demo only |
| DB | Neon Postgres | SQLite cannot run on Vercel |
| Files | Cloudflare R2 | Mid PDFs; Hobby serverless body/response ~4.5MB so uploads/downloads use **presigned URLs** (not proxy through Vercel) |

## 1. Neon

1. Create project at https://console.neon.tech
2. Copy **pooled** connection string (Prisma + serverless)
3. Set as `DATABASE_URL` (local `.env` and Vercel env)

## 2. Cloudflare R2

**Prerequisite:** In Cloudflare Dashboard → R2, click **Enable R2** (often needs a payment method on file even for the free tier). Until enabled, API returns error `10042`.

Then:

1. R2 → create bucket (name is yours), e.g. `online-training-materials`
2. **Manage R2 API Tokens** → Object Read & Write on that bucket
3. Note:
   - Account ID
   - Access Key ID / Secret Access Key
   - Bucket name → `R2_BUCKET`
4. Endpoint: `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`
5. Set bucket CORS from [scripts/r2-cors.template.json](./scripts/r2-cors.template.json) (includes `https://online-training-nine.vercel.app`).

After keys are in `apps/api/.env` with `STORAGE_DRIVER=r2`:

```bash
node scripts/vercel-sync-env.mjs
pnpm dlx vercel --prod
pnpm db:seed   # sample PDF lands in R2
```

## 3. Local `.env` (apps/api/.env)

Copy from `apps/api/.env.example`. Fill only values you own.

- Local files without R2: `STORAGE_DRIVER=local` + `UPLOAD_DIR=./uploads`
- Deploy-like local: `STORAGE_DRIVER=r2` + all `R2_*`

Postgres: use Neon pooled URL from step 1 (local and Vercel).

```bash
pnpm install
pnpm db:push
pnpm db:seed
pnpm dev
```

## 4. Vercel project env

Set in Vercel → Project → Settings → Environment Variables (Production + Preview as needed):

| Name | Required when |
|---|---|
| `DATABASE_URL` | always (Neon pooled) |
| `JWT_SECRET` | always (long random) |
| `ALLOWED_ORIGINS` | your `https://….vercel.app` (comma-separated if several) |
| `STORAGE_DRIVER` | `r2` |
| `R2_ENDPOINT` | r2 |
| `R2_ACCESS_KEY_ID` | r2 |
| `R2_SECRET_ACCESS_KEY` | r2 |
| `R2_BUCKET` | r2 |
| `MAX_FILE_MB` | optional (default 50) |
| `FILE_COMPRESS_MODE` | optional (`screen` default; or `lossless` / `off`) |

Do **not** set `UPLOAD_DIR` on Vercel when using R2.

After first deploy URL is known: update `ALLOWED_ORIGINS` and R2 CORS origins.

## 5. Deploy

```bash
# from repo root — or connect the Git repo in Vercel UI
pnpm dlx vercel
```

Root `vercel.json` builds web → `apps/web/dist`, API → `api/index.js` (imports `apps/api/dist`).

## 6. Seed on Neon (once)

With `DATABASE_URL` pointing at Neon and `STORAGE_DRIVER=r2` (+ R2 keys) in local env:

```bash
pnpm db:push
pnpm db:seed
```

Seed writes sample PDF into whatever `STORAGE_DRIVER` is set to.

## Checklist before “it works”

- [ ] Neon `DATABASE_URL` set locally and on Vercel
- [ ] `pnpm db:push` succeeded against that DB
- [ ] R2 bucket + API token + CORS origins match your sites
- [ ] Vercel env has `STORAGE_DRIVER=r2` and all `R2_*`
- [ ] `ALLOWED_ORIGINS` includes the live site origin
- [ ] Upload a mid PDF as trainer — should presign → PUT R2 → complete

## Live demo (current)

Production URL: https://online-training-nine.vercel.app

Vercel project is linked from this repo (CLI). On Vercel, local disk uploads use `/tmp` (ephemeral). For durable mid-PDF storage set `STORAGE_DRIVER=r2` + R2 keys and redeploy (`node scripts/vercel-sync-env.mjs` then `pnpm dlx vercel --prod`).

## Sharp on Vercel

Upload compression uses `sharp` (native). Vercel Linux build should pull `@img/sharp-linux-x64` via optional deps during `pnpm install`.

If deploy logs show sharp/module load errors on `/api/modules/.../materials/complete`:

1. Confirm install did not skip optional dependencies.
2. Redeploy after a clean install on Vercel.
3. Temporary workaround: set `FILE_COMPRESS_MODE=off` on Vercel until sharp loads.

## Not done for you

- No Neon/R2/Vercel accounts created
- No real connection strings or API keys written into the repo
- Your existing local SQLite `dev.db` is **not** migrated automatically — fresh Postgres schema via `db:push`
