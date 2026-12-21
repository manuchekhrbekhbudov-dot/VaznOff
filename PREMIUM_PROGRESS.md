# VaznOff — Premium: ҳолат ва checklist

Нуқтаи баргашт: коммити `8828982` (шохаи `claude/eloquent-darwin-v5q2lx`, пеш аз тарҳи Premium).
Ҳамаи кор дар ҳамин шоха меравад; ба `main` танҳо тавассути PR (соҳиби лоиҳа Merge мекунад).

Аломатҳо: ✅ тайёр · 🔄 дар кор · ⬜ ҳанӯз не · ❌ мушкил / иҷро нашуд

---

## 1. Таҳлили ҳолати ҳозира

### Stack
Next.js 16.5 (App Router, React 19), Tailwind CSS 4, Supabase (база, auth, аксҳо), zod 4. PWA (service worker, manifest).
Китобхонаи аниматсия, i18n ва иконка — нест.

### Саҳифаҳо ва роутҳо

| Роут | Кӣ мебинад | Тавсиф |
|---|---|---|
| `/` | ҳама | саҳифаи асосӣ (landing) |
| `/login` | меҳмон | воридшавӣ (телефон + парол) |
| `/signup` | меҳмон | интихоби навъ: мизоҷ / тренер |
| `/signup/client` | меҳмон | wizard-и 6 қадам |
| `/signup/trainer` | меҳмон | формаи тренер |
| `/forgot-password` | меҳмон | рамз аз Telegram |
| `/app` | корбар | равонакунӣ ба саҳифаи нақш |
| `/home` | мизоҷ | dashboard-и мизоҷ |
| `/workout` | мизоҷ | тренировкаи имрӯза |
| `/exercises`, `/exercises/[slug]` | корбар | китобхонаи машқҳо |
| `/profile` | корбар | профил ва танзимот |
| `/onboarding/telegram` | корбар | пайваст кардани Telegram |
| `/trainer` | тренер | кабинети тренер |
| `/admin` | админ | панели админ |
| `/admin/exercises`, `/admin/exercises/[id]` | админ | таҳрири машқҳо |
| `/blocked` | корбари басташуда | огоҳӣ |
| 404 | ҳама | ҳоло саҳифаи стандартии Next.js (бояд сохта шавад) |
| `error` | ҳама | ҳоло нест (бояд сохта шавад) |
| `/api/telegram/webhook`, `/api/cron/tick` | сервер | Telegram-бот ва ҷадвал |

**Функсияҳое, ки ҳоло дар лоиҳа нестанд** (дар супориш номбар шудаанд, вале ҳанӯз сохта нашудаанд — дизайн онҳоро намесозад):
қайди хӯрок бо акс (Марҳилаи 3), вазни ҳафтаина ва графикҳо (Марҳилаи 4), кабинети пурраи тренер (Марҳилаи 5), саволҳо ба AI (охир).

### Компонентҳо
- `src/components/ui.tsx`: Field, Input, PhoneInput, Select, Textarea, Button, Card, Alert, Choice.
- `AppHeader` (navbar), `Logo` / `LogoMark` (SVG), `ConsentBox`, `TelegramConnect`, `RegisterServiceWorker`.
- `client-form/`: AccountSection, BodySection, PlaceSection, ScheduleSection, HealthSection.
- Формаҳои саҳифаҳо: LoginForm, ForgotForm, ClientSignupWizard, TrainerSignupForm, profile/forms (6 форма), ExerciseForm, AdminTools, HomeActions, WorkoutView, StartButton.
- Modal, Dropdown, Toast, Skeleton, Progress, Empty State, Bottom Nav, Sidebar, Language Switcher, Theme Toggle — **нестанд**.

### Рангҳои бренд (айнан нигоҳ дошта мешаванд)
| Ранг | Hex | Куҷо |
|---|---|---|
| Сабзи бренд | `#16A34A` (green-600) | логотип, тугмаҳо, theme-color |
| Сафед (дар логотип) | `#FFFFFF` | тамғаи логотип |
| Сабзи торик (hover) | `#15803D` (green-700) | hover, матни ссылкаҳо |
| Сабзи равшан | `#F0FDF4` (green-50), `#BBF7D0` (green-200) | фони огоҳиҳо |
| Ҳолатҳо | сурх `#DC2626`, зард `#B45309`, кабуд `#0369A1` | хато / огоҳӣ / маълумот |
| Нейтралӣ | slate-50 … slate-900 | фон, матн, сарҳад |

Шрифт: **Inter** (next/font, subsets cyrillic + cyrillic-ext + latin, `display: swap`) — ҳарфҳои ғ ӣ қ ӯ ҳ ҷ дар cyrillic-ext ҳастанд.

### Матнҳо
- Матнҳои тоҷикӣ мустақиман дар код: ~1000 сатр дар 60 файл (бештар: `lib/training/plan.ts`, `client-form/sections.tsx`, `home/page.tsx`, `WorkoutView.tsx`, `lib/labels.ts`, `profile/forms.tsx`, `ExerciseForm.tsx`, `lib/validation.ts`, `actions/*`).
- Хатогиҳои сервер: server action-ҳо матни тайёри тоҷикӣ бармегардонанд (`actions/*.ts`, `lib/validation.ts`).
- Аз база: машқҳо (51 адад: `name_tj`, `name_alt`, тавсиф ва дастурҳо), шаҳрҳо (20), залҳо (аз корбарон), хабарҳо (`notifications.title/body` — аз функсияҳои база), паёмҳои Telegram-бот.

### Lighthouse (mobile) — ПЕШ аз тағйир
Сохти production дар компютери санҷишӣ (`next start`), Lighthouse 12.8:

| Саҳифа | Performance | Accessibility | Best Practices | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| `/` | 95 | 95 | 100 | 100 | 2.7 s | 0 |
| `/login` | 93 | 96 | 100 | 100 | 2.7 s | 0 |
| `/signup` | 95 | 95 | 100 | 100 | 2.8 s | 0 |
| `/signup/client` | 92 | 96 | 100 | 100 | 3.0 s | 0 |

---

## 2. Тартиби кор (checklist)

### Марҳилаи А — Пояи дизайн
- ✅ Design tokens (CSS variables): ранг, радиус (10/16/24), соя (3 сатҳ), easing; ҳамаи рангҳои «хом»-и Tailwind дар компонентҳо ба tokens иваз шуданд
- ✅ Dark / Light: скрипт дар `<head>` (бе дурахш), `color-scheme`, тугмаи офтоб/моҳ, доираи View Transitions / fade 250ms, localStorage + prefers-color-scheme
- ✅ Системаи 3 забон: `src/i18n` (tg.json / ru.json / en.json), cookie + localStorage, иваз бе reload (санҷида шуд: форма ва ҳолати саҳифа мемонанд), `<html lang>`, `npm run i18n:check`
- ✅ Navbar (шишагӣ, sticky, ҳангоми scroll хурд мешавад), Bottom Nav дар телефон, Language Switcher (SVG байрақҳо, ✓, клавиатура), Theme Toggle
- ✅ Логотип: рангҳо айнан; дар режими торик зераш заминаи сафед

### Марҳилаи Б — Компонентҳои умумӣ
- ✅ Navbar · ✅ Bottom Nav · ✅ Language Switcher · ✅ Theme Toggle · ✅ Dropdown (дар switcher)
- ✅ Button: градиенти бренд, сояи сабз, hover — баланд шудан ва дурахш, пахш — хурд шудан, `loading` бо чархак; вариантҳо primary / secondary / danger / ghost / white / glass; `buttonClass()` барои Link-ҳо
- ✅ Input / PhoneInput: гӯшаҳои 16px, нури сабз ҳангоми focus · ✅ Card (соя + сарҳади нозук) · ✅ Alert бо иконка · ✅ Choice бо нишони ✓ · ✅ Progress (градиент) · ✅ Skeleton
- ✅ Саҳифаи асосӣ: картаи «қаҳрамон» бо одамчаи ҳаракаткунанда, «Чӣ тавр кор мекунад» · ✅ /home: картаи тренировкаи имрӯз · ✅ Китобхона: расми ҳар машқ · ✅ Менюи поён: ҷузъи фаъол бо градиент
- ⬜ Sidebar · Modal · Toast · Empty State

### Марҳилаи В — Саҳифаҳо (3 забон · 2 режим · responsive)
| Саҳифа | tg/ru/en | light/dark | responsive | Ҳолат |
|---|---|---|---|---|
| `/` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/login` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/signup` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/signup/client` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/signup/trainer` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/forgot-password` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/home` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/workout` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/exercises`, `/exercises/[slug]` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/profile` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/onboarding/telegram` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/trainer` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/admin`, `/admin/exercises/*` | ⬜ | ⬜ | ⬜ | ⬜ |
| `/blocked` | ⬜ | ⬜ | ⬜ | ⬜ |
| 404 / error (нав) | ⬜ | ⬜ | ⬜ | ⬜ |

### Марҳилаи Г — Аниматсияҳо · Д — Responsive · Е — QA ва ҳисобот
- ⬜ Г · ⬜ Д · ⬜ Е

---

## 3. Саволҳо ба соҳиби лоиҳа
1. **Тарҷумаи машқҳо дар база** (51 машқ): барои ru/en ба ҷадвали `exercises` майдонҳои нав илова кардан лозим аст (migration-и танҳо иловагӣ; маълумоти ҳозира тоҷикӣ мемонад). Иҷозат ҳаст? То ҷавоб номи машқҳо дар ҳар 3 забон тоҷикӣ нишон дода мешаванд.

## 4. Қарорҳо
- i18n бе китобхонаи нав: луғатҳои JSON + `t()` бо `Intl.PluralRules` (ru: 1 тренировка / 2 тренировки / 5 тренировок). Забон дар cookie (барои сервер, то дурахш набошад) ва localStorage.
- Агар калид дар ru/en набошад — матни тоҷикӣ нишон дода мешавад, ҳеҷ гоҳ калиди хом.
- Тугмаи «Сабти ном» дар сарлавҳа аз 420px, «Ворид» аз 640px нишон дода мешаванд (дар телефонҳои хурд ҷо намерасад; дар саҳифаҳо тугмаҳои калон ҳастанд).
- Баландии navbar бо transform (scale-и логотип) хурд мешавад, на бо height — қоидаи «танҳо transform/opacity».
- Шохаи `premium-redesign` сохта нашуд: ин сессия танҳо ба шохаи `claude/eloquent-darwin-v5q2lx` push карда метавонад (tag ҳам рад шуд). Нуқтаи баргашт — коммити `8828982`.
