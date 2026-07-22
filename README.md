# Online Training

Corporate online training system. Trainers upload PDF/PPT modules + quizzes. Employees register, learn, pass/fail quizzes, review dashboards.

## Recommended defaults (locked)

| Area | Choice |
|---|---|
| Stack | Vue 3 + Pinia + Tailwind 4 + Express + Prisma + **Postgres** (Neon for hosted) |
| Files | Local disk (`STORAGE_DRIVER=local`) or **Cloudflare R2** (`STORAGE_DRIVER=r2`) |
| Deploy | Vercel + Neon + R2 — see [DEPLOY.md](./DEPLOY.md) |
| Design | Nexa tokens (see `.cursor/skills/nexa-frontend`) |
| Auth | Register: name, work ID, IC, department, password, role (Employee/Trainer) · Login: work ID + password |
| IC | Malaysian NRIC 12 digits |
| Roles | EMPLOYEE + TRAINER self-register; ADMIN seeded only |
| Pass mark | 80% default, per-module |
| Attempts | 3 default, shuffled questions each attempt |
| Quiz types | Single, multi, T/F, short answer, matching, ordering, scenario |
| Complete gate | View material → Mark complete → quiz unlock |
| PPT | Download (inline PPTX unreliable); PDF inline viewer |

## Setup (local)

1. Copy `apps/api/.env.example` → `apps/api/.env`
2. Set `DATABASE_URL` to **your** Neon Postgres pooled URL (see [DEPLOY.md](./DEPLOY.md))
3. Keep `STORAGE_DRIVER=local` for disk uploads until R2 is configured

```bash
pnpm install
pnpm db:push
pnpm db:seed
pnpm dev
```

- Web: http://localhost:5173 (or next free port)
- API: http://localhost:3001

SQLite `file:./dev.db` is no longer supported. Old local DB is not auto-migrated.

Uploads compress by default (`FILE_COMPRESS_MODE=screen`). See `.env.example` for `lossless` / `off`.

## Demo accounts

| Role | Work ID | Password |
|---|---|---|
| Employee | EMP001 | Password123! |
| Trainer | TRN001 | Password123! |
| Admin | ADMIN001 | Password123! |

Seed includes published module **Workplace Safety Essentials** with sample PDF + 7 quiz types.

## Deploy

Follow [DEPLOY.md](./DEPLOY.md). You create Neon + R2 + Vercel env yourself — repo has placeholders only.

## Brand gap

`logo-mark.png` / `app-icon-tiles.png` missing from Nexa skill assets. Drop into `.cursor/skills/nexa-frontend/assets/` when available.
