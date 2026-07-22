# Locked recommended decisions

Used when user said “implement all using the recommended.”

1. Single-org (not multi-tenant SaaS)
2. EN UI, MY IC validation (12-digit NRIC)
3. Roles: EMPLOYEE + TRAINER self-register; ADMIN seeded only
4. Pass mark default 80%; max attempts 3; shuffle each attempt
5. Quiz types: all seven listed in research
6. Complete flow: open material → Mark complete → quiz
7. PDF inline; PPT download (browser PPTX unreliable)
8. Stack: Vue3 + Pinia + Tailwind4 + Express + Prisma + Postgres (Neon hosted)
9. Brand: Online Training (UI still uses Nexa design tokens/skill)
10. Certificates: deferred (dashboard pass status first)
11. Host: Vercel Hobby for personal demo; files via Cloudflare R2 (presigned) when deployed
12. Local storage: `STORAGE_DRIVER=local` disk; production demo: `STORAGE_DRIVER=r2`
13. Auth session: JWT with no expiry; ends only on logout (clears local token)
14. Upload compress: `FILE_COMPRESS_MODE=screen|lossless|off` (default screen); PDF JPEG streams + PPTX media via sharp; legacy .ppt unchanged
