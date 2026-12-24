# VaznOff

Платформаи веб (PWA) барои кам кардани вазн бо машқ ва таоми дуруст — барои мардон ва занони Тоҷикистон.
Забон: тоҷикӣ. Минтақаи вақт: Asia/Dushanbe (UTC+5).

**Технология:** Next.js 16 · Supabase (база, аккаунтҳо, захираи аксҳо) · Telegram Bot API · pg_cron · Vercel.

**Ба интернет баровардан:** [docs/DEPLOY.md](docs/DEPLOY.md) — Supabase, Vercel, админ, нусхаи эҳтиётӣ.

## Ҳолати сохтан

| Марҳила | Мундариҷа | Ҳолат |
|---|---|---|
| 0 | Лоиҳа, база, ҷадвалҳо, ҳуқуқҳо (RLS), 51 машқ, 77 хӯрок, аккаунтҳои санҷишӣ | ✅ тайёр |
| 1 | Аккаунтҳо: сабти ном, вуруд, профил, саломатӣ, парол, нест кардан, PWA | ✅ тайёр |
| 2 | Тренировка: нақшаи рӯз, марҳилаҳо, вазни гантел, хона, гузаронидашуда, китобхона | ✅ тайёр, интизори тасдиқ |
| 3 | Таом | ⏳ |
| 4 | Пешрафт | ⏳ |
| 5 | Тренер | ⏳ |
| 6 | Telegram-бот | ⏳ |
| 7 | Ҳисоботҳо ва панели админ | ⏳ |
| 8 | Ёрдамчии AI ва таҳлили акси хӯрок (дар охир) | ⏳ |

Қарорҳо ва фарзияҳо: [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Сохтор

```
supabase/migrations/   — схемаи база, RLS, маълумоти аввалия (машқҳо, хӯрокҳо, шаҳрҳо)
src/app/               — саҳифаҳои Next.js
src/components/        — Logo, AppHeader ва ғ.
src/lib/               — функсияҳои умумӣ (масалан телефон → логин)
scripts/               — сохтани админ, аккаунтҳои санҷишӣ, иконкаҳо, ҳисоботи китобхона
tests/db/              — санҷишҳои ҳуқуқи дастрасӣ дар сатҳи база
docs/                  — қарорҳо, скриншотҳо, ҳисоботи китобхона
```

## Дар компютери худ иҷро кардан

Лозим: Node.js 22+, Docker.

```bash
npm install
```

```bash
npm run db:start
```

`.env.local`-ро аз рӯи `.env.example` созед. Калидҳои базаи маҳаллиро ин фармон нишон медиҳад:

```bash
npx supabase status -o env
```

(`API_URL` → `NEXT_PUBLIC_SUPABASE_URL`, `ANON_KEY` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SERVICE_ROLE_KEY` → `SUPABASE_SERVICE_ROLE_KEY`.)

```bash
npm run accounts:test
```

```bash
npm test
```

```bash
npm run dev
```

Санҷиши браузерӣ (Playwright, бо базаи маҳаллӣ; аккаунтҳои навро худаш нест мекунад). Дар компютер `playwright` ва Chromium бояд насб бошанд (`npx playwright install chromium`):

```bash
npm run build && npm start
```

```bash
npm run test:e2e
```

Аккаунтҳои санҷишӣ (танҳо маҳаллӣ, парол `VaznOff-Test-2026`):

| Нақш | Телефон |
|---|---|
| Мизоҷ | +992 90 000 00 01 |
| Тренер | +992 90 000 00 02 |
| Админ | +992 90 000 00 03 |

## Ҷойгиркунӣ (баъдтар)

1. Дар supabase.com лоиҳа созед (минтақа: Frankfurt — ба Тоҷикистон наздиктар).
2. `npx supabase link --project-ref <REF>` ва `npx supabase db push` — ҳамаи миграцияҳо ва маълумоти аввалия.
3. Админи аввал: `ADMIN_PHONE=+992… ADMIN_NAME="…" ADMIN_PASSWORD='…' npm run accounts:admin`.
4. Дар Vercel лоиҳаро аз ҳамин репозиторий созед ва ҳамаи калидҳоро аз `.env.example` дар Environment Variables гузоред.

Ҳеҷ калид ё токен дар код нигоҳ дошта намешавад.
