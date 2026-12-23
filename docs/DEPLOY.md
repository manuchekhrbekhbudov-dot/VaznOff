# VaznOff — ба интернет баровардан (production)

Сайт дар **Vercel** кор мекунад, база ва аксҳо дар **Supabase**. Ҳарду дар Лондон ҷойгиранд, то ба якдигар наздик бошанд.

> **Қоидаи асосӣ:** ҳеҷ калид, парол ё токен дар код, дар чат ё дар паём навишта намешавад.
> Онҳо танҳо дар се ҷо гузошта мешаванд: **Supabase**, **Vercel → Environment Variables** ва **GitHub → Secrets**.

Тартиб: 1) Supabase → 2) GitHub Secrets → 3) миграцияҳо → 4) Vercel → 5) танзимоти вуруд → 6) админ → 7) санҷиш.

---

## 1. Лоиҳаи Supabase

1. Ба <https://supabase.com> ворид шавед → **New project**.
2. **Name:** `vaznoff`. **Region:** `West Europe (London)` — `eu-west-2` (лоиҳаи VaznOff дар ҳамин ҷост; агар минтақаро иваз кунед, `regions`-ро дар `vercel.json` низ иваз кунед).
3. **Database password:** тугмаи **Generate a password**-ро пахш кунед. Парол бояд **танҳо ҳарфҳои лотинӣ ва рақамҳо** дошта бошад (бе `@ : / ? #`), вагарна сатри пайвастшавӣ кор намекунад. Онро дар ҷои бехатар (менеҷери паролҳо) нигоҳ доред.
4. Пас аз сохта шудан ин чор чизро ёбед (ҳоло ҳеҷ ҷо нанависед, танҳо дар қадамҳои 2 ва 4 мегузоред):

| Чӣ | Аз куҷо |
|---|---|
| **Project URL** (`https://xxxx.supabase.co`) | Project Settings → Data API |
| **Publishable key** (`sb_publishable_…`) | Project Settings → API Keys |
| **Secret key** (`sb_secret_…`) | Project Settings → API Keys → **Create secret key**, агар набошад |
| **Сатри пайвастшавӣ** | Тугмаи **Connect** (боло) → **Session pooler** → URI. Ба ҷои `[YOUR-PASSWORD]` пароли қадами 3-ро гузоред |

> Ба ҷои калидҳои нав калидҳои кӯҳна (`anon` ва `service_role`, ки бо `eyJ…` сар мешаванд) низ кор мекунанд.
> Мо **Session pooler**-ро интихоб мекунем, чунки GitHub Actions ба пайвасти мустақим (IPv6) намерасад.

## 2. Калидҳо дар GitHub

GitHub → репозиторийи `VaznOff` → **Settings → Secrets and variables → Actions → New repository secret**:

| Номи secret | Қимат |
|---|---|
| `SUPABASE_DB_PASSWORD` | танҳо пароли база (суроғаи лоиҳа ва сервер аллакай дар workflow-ҳо навишта шудаанд). Ба ҷояш метавонед сатри пурраро бо номи `SUPABASE_DB_URL` гузоред |
| `BACKUP_PASSPHRASE` | пароли нав барои рамзгузории нусхаи эҳтиётӣ, **ақаллан 16 аломат**. Онро гум накунед: бе он нусхаро кушодан ғайриимкон аст |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key (барои нусхаи аксҳо ҳам лозим аст, онро нест накунед) |
| `BACKUP_REPO_TOKEN` | калид ба репозиторийи пӯшидаи нусхаҳо, ниг. «Нусхаи эҳтиётӣ» дар поён |
| `ADMIN_PHONE` | рақами телефони админ, `+992XXXXXXXXX` |
| `ADMIN_NAME` | ном ва насаби админ |
| `ADMIN_PASSWORD` | пароли админ, ақаллан 10 аломат |

> Secret-ҳо дар логҳо бо `***` пинҳон мешаванд. Онҳоро ҳатто соҳиби репозиторий баъдтар дида наметавонад, танҳо иваз карда метавонад.

## 3. Миграцияҳо (сохтани ҷадвалҳо дар база)

Workflow-ҳо дар шохаи **main** кор мекунанд (ниг. «Шохаҳо» дар поён).

1. GitHub → **Actions** → **«База: миграцияҳо»** → **Run workflow**.
2. Қадами «Кадом миграцияҳо меравад» 6 файлро нишон медиҳад, қадами «Фиристодан» онҳоро иҷро мекунад.
3. Минбаъд ҳар миграцияи нав дар `main` худкор фиристода мешавад.

Он чӣ ба база меравад: ҳамаи ҷадвалҳо, қоидаҳои дастрасӣ (RLS), сабадҳои аксҳо, 20 шаҳр, 51 машқ, хӯрокҳо ва рецептҳо, вазифаи шабонаи `pg_cron`.
Аккаунтҳои санҷишӣ ба сайти зинда **намераванд**.

Санҷиш: Supabase → **Table Editor** → ҷадвали `exercises` бояд 51 сатр дошта бошад. **Integrations → Cron** → вазифаи `vaznoff-missed-workouts`.

## 4. Сайт дар Vercel

1. Ба <https://vercel.com> бо ҳамон аккаунти GitHub ворид шавед → **Add New → Project** → репозиторийи `VaznOff` → **Import**.
2. **Framework:** Next.js (худкор). Дигар танзимотро дигар накунед.
3. **Environment Variables** (барои Production ва Preview):

| Ном | Қимат |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key — **ҳатман** тамғаи **Sensitive**-ро гузоред |
| `NEXT_PUBLIC_SITE_URL` | суроғаи сайт, масалан `https://vaznoff.vercel.app` |

4. **Deploy**. Пас аз 2–3 дақиқа суроға пайдо мешавад.
5. Минтақаи серверҳо аз `vercel.json` гирифта мешавад: `lhr1` (Лондон), дар назди база.

> Калидҳои Telegram, AI ва `CRON_SECRET` ҳоло лозим нестанд — дар марҳилаҳои худ илова мешаванд.

## 5. Танзимоти вуруд дар Supabase (ҳатман)

Supabase → **Authentication**:

1. **Sign In / Providers → User Signups → Allow new users to sign up: хомӯш.**
   Сабти номи VaznOff аз сервери сайт мегузарад (санҷиши рақам, синну сол, розигӣ). Агар ин хомӯш нашавад, касе метавонад бо калиди оммавӣ бевосита аккаунт созад ва ин санҷишҳоро гузарад.
2. **URL Configuration → Site URL:** суроғаи сайт аз Vercel.

## 6. Админи аввал

GitHub → **Actions** → **«Сохтани админ»** → **Run workflow**.
Дар лог «Админ сохта шуд: +992•••••XX» пайдо мешавад. Баъд secret-ҳои `ADMIN_PASSWORD`, `ADMIN_PHONE` ва `ADMIN_NAME`-ро **нест кунед**. Паролро пас аз вуруд дар профил иваз кардан мумкин аст.

## 7. Санҷиш

1. Сайтро дар телефон кушоед → **Сабти ном → Мизоҷ** → аккаунт созед → онбординг → «Тренировкаи имрӯза».
2. Бо админ ворид шавед → `/admin` → «Машқҳо».
3. Дар Chrome/Safari: **Add to Home Screen** — иконаи VaznOff бояд пайдо шавад.

---

## Нусхаи эҳтиётӣ (backup)

- Workflow **«База: нусхаи эҳтиётӣ»** ҳар шаб соати **02:17 (Душанбе)** кор мекунад. Онро аз Actions дастӣ ҳам сар кардан мумкин аст.
- Дар нусха: нақшҳо, сохтори база, ҳамаи маълумот, аккаунтҳо ва паролҳои ҳашшуда (hash).
- Нусха бо `BACKUP_PASSPHRASE` (AES-256) рамзгузорӣ мешавад ва **30 рӯз** меистад.
- **Аксҳо** (`vaznoff-photos-….tar.gpg`): то 100 МБ ҳар шаб, аз он зиёд танҳо шаби якшанбе.
- **Ҷои нусха** репозиторийи пӯшидаи `vaznoff-backup` аст (Releases). Пеш аз ҳар фиристодан workflow месанҷад, ки он воқеан Private аст. То `BACKUP_REPO_TOKEN` гузошта нашавад, танҳо база ба Artifacts-и ҳамин репозиторийи кушода меравад ва аксҳо нусха надоранд.
- Агар нусха хато шавад, GitHub ба почтаи соҳиби репозиторий хабар мефиристад.

**Кушодани нусха** (дар компютер, бо `gpg`):

```bash
gpg -d vaznoff-db-2026-12-21_0217.tar.gz.gpg | tar -xz
```

**Аксҳо:** кушодан ва баргардондан (танҳо файлҳое, ки дар Storage нестанд; мавҷудаҳо иваз намешаванд):

```bash
gpg -d vaznoff-photos-2026-12-24_0217.tar.gpg | tar -x
```

```bash
node --env-file=.env.local scripts/backup/photos.mjs restore vaznoff-photos
```

**Танзими ҷои пӯшида (як бор):**

1. GitHub → **New repository** → ном `vaznoff-backup` → **Private** → «Add a README file» → **Create**.
2. GitHub → Settings (профил) → **Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**. **Repository access:** Only select repositories → `vaznoff-backup`. **Permissions → Contents: Read and write**. Мӯҳлатро дар ёд доред: баъди он калиди нав лозим мешавад (workflow сурх мешавад ва GitHub хабар медиҳад).
3. Репозиторийи `VaznOff` → Settings → Secrets and variables → Actions → **New repository secret** → `BACKUP_REPO_TOKEN`.
4. Actions → «База: нусхаи эҳтиётӣ» → **Run workflow**. Дар `vaznoff-backup` → Releases бояд ду файл пайдо шавад.
5. Баъд artifact-ҳои кӯҳнаро дар Actions нест кардан мумкин аст (худашон ҳам баъди 30 рӯз мераванд).

**Барқарор кардан** ба лоиҳаи *нав*-и Supabase (`NEW_DB_URL` — сатри пайвасти лоиҳаи нав; фармони расмии Supabase, дар ин ҷо ҳанӯз санҷида нашудааст):

```bash
psql --single-transaction --variable ON_ERROR_STOP=1 --file vaznoff-backup/roles.sql --file vaznoff-backup/schema.sql --command 'SET session_replication_role = replica' --file vaznoff-backup/data.sql --dbname "$NEW_DB_URL"
```

## Агар сайт хато диҳад

- Ҳар хатои сервер ва хатои саҳифа дар браузери корбар ба Telegram-и админ меояд (`TELEGRAM_ADMIN_CHAT_ID`): ҷой, вақт, сабаб. Ҳамон хато дар 30 дақиқа як бор, дар як соат на зиёда аз 10 хабар. Рақам, ном ва id-и корбар дар хабар нест.
- Агар худи сайт пурра хомӯш бошад, ба Telegram навишта наметавонад. Барои ин workflow-и **«Оё сайт кор мекунад?»** аз берун месанҷад, ва GitHub ба почта хабар медиҳад. GitHub онро рӯзе танҳо чанд бор иҷро мекунад, пас хабар дер омаданаш мумкин аст.

## Шохаҳо

- Корҳо дар шохаи `claude/…` сохта мешаванд. Сайти зинда ва workflow-ҳо аз шохаи **main** кор мекунанд: вазифаи ҳаррӯза (`schedule`) ва тугмаи **Run workflow** дар GitHub танҳо барои шохаи асосӣ (main) кор мекунанд.
- Пас аз тасдиқи ҳар марҳила тағйиротро бо Pull Request ба `main` мебарем. Vercel ҳар бор худкор нав мекунад; миграцияҳои нав худкор ба база мераванд.
- Барои шохаҳои дигар Vercel суроғаи пешнамоиш (Preview) месозад. Он ба ҳамон базаи зинда пайваст мешавад, бинобар ин дар Preview бо маълумоти воқеӣ эҳтиёт шавед.

## Маҳдудиятҳои тарифи ройгон

- **Supabase Free:** база 500 MB, аксҳо 1 GB, 2 лоиҳа. Агар 7 рӯз ягон дархост набошад, лоиҳа «таваққуф» мешавад ва онро дар саҳифаи Supabase бояд дастӣ бедор кард. Нусхаи эҳтиётии худкор нест — барои ҳамин workflow-и мо лозим аст.
- **Supabase Pro** (~25$/моҳ): таваққуф намешавад, нусхаи ҳаррӯзаи худи Supabase, 8 GB база, 100 GB аксҳо. Вақте ки корбарони воқеӣ пайдо мешаванд, тавсия дода мешавад.
- **Vercel Hobby:** ройгон, аммо танҳо барои истифодаи ғайритиҷоратӣ. Агар VaznOff пулӣ шавад, **Vercel Pro** лозим аст.

## Амният

- Репозиторий ҳоло **оммавӣ (public)** аст: коди сайт ба ҳама намоён аст, калидҳо дар код нестанд. Онро бе санҷиш **Private накунед**: дар тарифи Hobby Vercel барои репозиторийи пӯшида ҳамкориро дастгирӣ намекунад ва deploy-ҳое, ки муаллифи commit-ашон соҳиби аккаунт нест, баста шуда метавонанд ([Vercel](https://vercel.com/docs/deployments/troubleshoot-project-collaboration)). Дақиқаҳои ройгони Actions ҳам дар репозиторийи пӯшида маҳдуданд.
- `SUPABASE_SERVICE_ROLE_KEY` ҳамаи қоидаҳои дастрасиро мегузарад: танҳо дар Vercel (Sensitive) ва GitHub Secrets. Агар ба ягон ҷо рафта бошад, дар Supabase калиди навро созед ва кӯҳнаро нест кунед.
