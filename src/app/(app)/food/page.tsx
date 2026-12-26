import type { CSSProperties } from "react";
import Link from "@/components/AppLink";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientProfile, type ClientProfile } from "@/lib/data/client";
import { getWeekMenu, preloadPicks } from "@/lib/data/foods";
import { KCAL_FLOOR } from "@/lib/energy";
import { hourNow, todayISO } from "@/lib/health";
import { addDays, isoDow } from "@/lib/training/plan";
import { WEEKDAYS } from "@/lib/labels";
import {
  MEALS, MEAL_LABEL, PRODUCE_MIN_G, SALT_MAX_G, SWAP_MAX, eatingAdvice, isNewDish, mondayOf, swapOptions, type DayMenu, type FoodRow, type Meal, type MenuMeal,
} from "@/lib/nutrition";
import { Alert, buttonClass } from "@/components/ui";
import { DishArt, LiveDish } from "@/components/DishArt";
import { DishZoom } from "@/components/DishPhoto";
import { DoctorFirst } from "@/components/DoctorFirst";
import { HealthQuestions } from "@/components/HealthQuestions";
import { MealIcon } from "@/components/MealIcon";
import { CountUp } from "@/components/Party";
import { Photo } from "@/components/Photo";
import { IconChat, IconChevron, IconClock, IconPlus } from "@/components/icons";
import { AddFood, DishActions, LogActions, type PickFood } from "./FoodForms";

export const metadata = { title: "Хӯрок" };

const num = (x: number) => String(x).replace(".", ",");

function Ring({ eaten, target }: { eaten: number; target: number }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32 shrink-0 -rotate-90" aria-hidden="true">
      <defs><linearGradient id="ring-g" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffe08a" /><stop offset="1" stopColor="#ffa62b" /></linearGradient></defs>
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--energy-soft)" strokeWidth="13" />
      {eaten > 0 && (
        <circle cx="60" cy="60" r={r} fill="none" stroke="url(#ring-g)" strokeWidth="13" strokeLinecap="round" className="ring-fill"
          strokeDasharray={`${c * Math.min(1, eaten / target)} ${c}`} />
      )}
    </svg>
  );
}

/** Дар дохили ҳалқа: моеъ то андозаи хӯрдашуда боло меравад ва мавҷ мезанад */
function Liquid({ part }: { part: number }) {
  return (
    <span aria-hidden="true" className="liquid" style={{ "--lvl": `${Math.round((1 - part) * 100)}%` } as CSSProperties}>
      <svg viewBox="0 0 200 110" preserveAspectRatio="none"><path d="M0 8Q25 0 50 8T100 8 150 8 200 8V110H0Z" /></svg>
      <svg viewBox="0 0 200 110" preserveAspectRatio="none"><path d="M0 8Q25 0 50 8T100 8 150 8 200 8V110H0Z" /></svg>
    </span>
  );
}

function Meter({ label, value, unit, goal, ok }: { label: string; value: string; unit: string; goal: string; ok: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="text-lg font-bold leading-tight">{value} <span className="text-sm font-semibold">{unit}</span></dd>
      <dd className={`text-xs ${ok ? "text-brand-ink" : "text-fg-subtle"}`}>{goal}</dd>
    </div>
  );
}

function DayTabs({ week, day, today }: { week: DayMenu[]; day: string; today: string }) {
  return (
    <nav aria-label="Рӯзҳои ҳафта" className="cascade grid grid-cols-7 gap-0.5 min-[400px]:gap-1">
      {week.map((d) => {
        const active = d.date === day;
        return (
          <Link key={d.date} href={d.date === today ? "/food" : `/food?day=${d.date}`} scroll={false} aria-current={active ? "date" : undefined}
            className={`grid min-h-13 place-items-center rounded-xl text-xs font-semibold transition-colors ${active ? "day-on" : d.date === today ? "ring-2 ring-brand" : "hover:bg-muted"}`}>
            <span className={active ? "" : "text-fg-muted"}>{WEEKDAYS[isoDow(d.date) - 1].short}</span>
            <span className="text-base font-bold leading-none">{Number(d.date.slice(8))}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Таркиб бо грамм ва қадамҳои пухтан */
function Recipe({ m }: { m: MenuMeal }) {
  if (!m.dish) return null;
  return (
    <details className="group border-t border-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 font-semibold">
        Таркиб ва тарзи пухтан <IconChevron size={18} className="text-fg-subtle transition-transform group-open:rotate-90" />
      </summary>
      <div className="space-y-4 pb-2 text-sm">
        <ul className="divide-y divide-line">
          {[...m.dish.ingredients, ...m.sides.map((s) => ({ slug: s.slug, name: `${s.name} (дар паҳлӯ)`, grams: s.grams, hint: null }))].map((i) => (
            <li key={i.name} className="flex items-baseline justify-between gap-3 py-2">
              <span>{i.name}{i.hint && <span className="block text-xs text-fg-subtle">{i.hint}</span>}</span>
              <b className="shrink-0">{num(i.grams)} г</b>
            </li>
          ))}
        </ul>
        {m.dish.steps.length > 0 && (
          <ol className="space-y-2">
            {m.dish.steps.map((s, i) => (
              <li key={i} className="flex gap-3"><b className="w-4 shrink-0 text-brand-ink">{i + 1}</b><span translate="no">{s}</span></li>
            ))}
          </ol>
        )}
      </div>
    </details>
  );
}

type Log = {
  id: number; meal: string; custom_name: string | null; grams: number | null; kcal: number; from_menu: boolean;
  photo_path: string | null; trainer_comment: string | null; food: { name_tj: string } | null;
};

function LogList({ logs, userId }: { logs: Log[]; userId: string }) {
  return (
    <ul className="divide-y divide-line border-t border-line">
      {logs.map((l) => (
        <li key={l.id} className="py-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Photo bucket="food-photos" path={l.photo_path} alt="Акси табақ" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-snug [overflow-wrap:anywhere]">{l.food?.name_tj ?? l.custom_name ?? "Хӯрок"}</p>
                <p className="text-xs text-fg-subtle">{l.from_menu ? "аз меню · " : ""}{l.grams ? `${Math.round(Number(l.grams))} г · ` : ""}{Math.round(Number(l.kcal))} ккал</p>
              </div>
            </div>
            <LogActions id={l.id} userId={userId} hasPhoto={!!l.photo_path} />
          </div>
          {l.trainer_comment && (
            <p className="mt-1 flex gap-2 rounded-lg bg-info-soft px-3 py-2 text-sm text-info-ink"><IconChat size={18} className="mt-0.5 shrink-0" /><span>Тренер: {l.trainer_comment}</span></p>
          )}
        </li>
      ))}
    </ul>
  );
}

export default async function FoodPage({ searchParams }: PageProps<"/food">) {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const today = todayISO();
  preloadPicks(user.id, today);
  const [sp, p, { data }] = await Promise.all([
    searchParams,
    getClientProfile(user.id),
    supabase.from("food_logs").select("id, meal, custom_name, grams, kcal, protein, from_menu, photo_path, trainer_comment, food:foods(name_tj)")
      .eq("client_id", user.id).eq("eaten_on", today).order("created_at").throwOnError(),
  ]);
  if (!p) redirect("/profile");
  if (p.askHealth) return <div className="space-y-4"><h1 className="page-title">Хӯрок</h1><HealthQuestions /></div>;
  const monday = mondayOf(today);
  const dayParam = typeof sp.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.day) ? sp.day : today;
  const viewDay = !p.medical.length && dayParam >= monday && dayParam <= addDays(monday, 6) ? dayParam : today;

  const { foods, week } = await getWeekMenu(user.id, p, today);
  const logs = data;
  const pick: PickFood[] = foods.filter((f) => f.slug !== "water" && f.category !== "other").map((f) => ({
    id: f.id, name: f.name_tj, alt: f.name_alt ?? null, label: f.portion_label, portion_g: Number(f.portion_g),
    kcal_100: f.kcal_100 == null ? null : Number(f.kcal_100), verify: f.needs_verification,
  }));
  const eaten = Math.round(logs.reduce((s, l) => s + Number(l.kcal), 0));
  const protein = Math.round(logs.reduce((s, l) => s + Number(l.protein ?? 0), 0));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">Хӯрок</h1>
        <Link href="/chat" className={buttonClass("ghost", "w-auto", { small: true })}><IconChat size={18} /> Савол диҳед</Link>
      </div>
      {p.medical.length > 0
        ? <DoctorFirst flags={p.medical} what="food" />
        : <Summary p={p} day={week.find((d) => d.date === viewDay) ?? week[0]} isToday={viewDay === today} eaten={eaten} protein={protein} dinnerLogged={logs.some((l) => l.meal === "dinner")} />}
      {!p.medical.length && <DayTabs week={week} day={viewDay} today={today} />}

      {MEALS.map((meal) => (
        <MealSection key={meal} meal={meal} date={viewDay} today={today} p={p} week={week} foods={foods} seed={user.id}
          logs={logs.filter((l) => l.meal === meal)} pick={pick} userId={user.id} />
      ))}

      {!p.medical.length && <HowCounted p={p} />}
    </div>
  );
}

function Summary({ p, day, isToday, eaten, protein, dinnerLogged }: {
  p: ClientProfile; day: DayMenu; isToday: boolean; eaten: number; protein: number; dinnerLogged: boolean;
}) {
  const t = p.targets;
  const left = t.kcal - eaten;
  // хӯроки тренер, ки дар рӯйхат нест: танҳо грамм ва ккал маълум аст
  const unknown = day.meals.find((m) => m.custom)?.custom?.name;
  return (
    <>
      <section aria-label="Калорияи рӯз" className="hero-green on-green p-5">
        <div className="flex items-center gap-5">
          <div className="relative">
            <Ring eaten={isToday ? eaten : 0} target={t.kcal} />
            {isToday && eaten > 0 && <Liquid part={Math.min(1, eaten / t.kcal)} />}
            <div className="absolute inset-0 grid place-content-center text-center">
              <p className="num text-3xl leading-none">{isToday ? <CountUp value={Math.abs(left)} from={t.kcal} /> : day.kcal}</p>
              <p className="mt-1 text-xs text-fg-muted">{!isToday ? "ккал дар меню" : left >= 0 ? "ккал монд" : "ккал зиёд"}</p>
            </div>
          </div>
          <dl className="grid min-w-0 flex-1 gap-2.5">
            <div><dt className="text-xs text-fg-muted">Норми рӯз:</dt><dd className="num text-2xl leading-tight">{t.kcal} <span className="text-sm">ккал</span></dd></div>
            <div><dt className="text-xs text-fg-muted">Хӯрдед:</dt><dd className="font-bold leading-tight"><span className="whitespace-nowrap">{eaten} ккал</span>, <span className="whitespace-nowrap">сафеда {protein} г</span></dd></div>
            <div><dt className="text-xs text-fg-muted">Об:</dt><dd className="font-bold leading-tight">{num(t.water.min)}–{num(t.water.max)} л</dd></div>
          </dl>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-4">
          <Meter label="Сафеда" value={String(day.protein)} unit="г" goal={`норм ${t.proteinMin}–${t.proteinMax} г`} ok={day.protein >= t.proteinMin} />
          <Meter label="Сабзавот, мева" value={String(day.produce)} unit="г" goal={`аз ${PRODUCE_MIN_G} г`} ok={day.produce >= PRODUCE_MIN_G} />
          <Meter label="Намак" value={`≈ ${num(day.salt)}`} unit="г" goal={`то ${SALT_MAX_G} г`} ok={day.salt <= SALT_MAX_G} />
        </dl>
        <p className="mt-2 text-xs text-fg-subtle">Ин се рақам дар менюи рӯз аст.{unknown && ` Хӯроки «${unknown}» ба ҳисоб нест: таркибаш маълум нест.`}</p>
      </section>
      {p.pace.bonus > 0 && t.bonus > 0 && (
        <Alert tone="info" title={`Норм ${t.bonus} ккал зиёд шуд`}>Ду ҳафта пай дар пай вазн зиёда аз 1 кг кам шуд. Барои саломатӣ калорияро зиёд кардем.</Alert>
      )}
      {t.floored && (
        <Alert tone="info" title={`Норм ${KCAL_FLOOR[p.sex]} ккал аст`}>Барои саломатӣ калория аз ин кам карда намешавад, бинобар ин вазн каме сусттар кам мешавад. Ин муқаррарӣ аст.</Alert>
      )}
      {t.maintenance && (
        <Alert tone="success" title="Режими нигоҳ доштани вазн">Шумо ба мақсад расидед. Норм барои нигоҳ доштани вазн ҳисоб шудааст.</Alert>
      )}
      {isToday && eatingAdvice({ eaten, target: t.kcal, dinnerLogged, hour: hourNow(), sex: p.sex }).map((x) => <Alert key={x.title} tone={x.tone} title={x.title}>{x.text}</Alert>)}
    </>
  );
}

function MealSection({ meal, date, today, p, week, foods, seed, logs, pick, userId }: {
  meal: Meal; date: string; today: string; p: ClientProfile; week: DayMenu[]; foods: FoodRow[]; seed: string;
  logs: Log[]; pick: PickFood[]; userId: string;
}) {
  const isToday = date === today;
  const m = p.medical.length ? null : week.find((d) => d.date === date)?.meals.find((x) => x.meal === meal) ?? null;
  const name = m?.custom?.name ?? m?.dish?.name;
  const art = { slug: m?.dish?.slug ?? null, name: name ?? "", image: m?.dish?.image, parts: m?.dish?.ingredients, label: m?.dish?.label };
  const options = m && date >= today
    ? swapOptions({ foods, week, date, meal, targets: p.targets, basis: p.weekTargets, seed, max: SWAP_MAX }).map((o) => ({
      food_id: o.food_id, name: o.name, total: o.total, grams: o.totalGrams, diff: o.total - m.kcal, minutes: o.minutes,
      fresh: isNewDish(foods.find((f) => f.id === o.food_id)!, today),
      art: <DishArt slug={o.slug} name={o.name} image={o.image} parts={o.ingredients} label={o.label} className="h-16 w-16" />,
    }))
    : [];
  return (
    <section id={meal} aria-labelledby={`meal-${meal}`} className="still card scroll-mt-20 space-y-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 id={`meal-${meal}`} className="flex items-center gap-2 text-lg font-bold"><MealIcon meal={meal} size={22} className="text-energy-ink" /> {MEAL_LABEL[meal]}</h2>
        {m && m.kcal > 0 && <p className="text-sm"><b className="num text-lg">{m.kcal}</b> ккал</p>}
      </div>

      {m && name && (
        <>
          <div className="flex items-center gap-4">
            <DishZoom name={name} className="h-28 w-28 shrink-0 min-[400px]:h-32 min-[400px]:w-32"
              facts={[...(m.kcal > 0 ? [[m.kcal, "ккал"] as const] : []), ...(m.protein > 0 ? [[`${Math.round(m.protein)} г`, "сафеда"] as const] : []), ...(m.dish?.minutes != null ? [[m.dish.minutes, "дақиқа"] as const] : [])]}
              parts={(m.dish?.ingredients ?? []).map((i) => ({ name: i.name, grams: num(i.grams) }))}
              big={<LiveDish {...art} eager className="h-full w-full" />}>
              <LiveDish {...art} className="h-full w-full" />
            </DishZoom>
            <div className="min-w-0 space-y-1">
              <h3 className="text-lg font-bold leading-snug">{name}</h3>
              <p className="text-sm text-fg-muted">{m.dish?.label ?? `${m.grams} г`}</p>
              {m.sides.map((s) => <p key={s.slug} className="text-sm text-fg-muted">+ {s.name}: {s.label}</p>)}
              <p className="flex flex-wrap items-center gap-x-3 text-sm">
                {m.protein > 0 && <span><b>{Math.round(m.protein)} г</b> сафеда</span>}
                {m.dish?.minutes != null && <span className="inline-flex items-center gap-1 text-fg-muted"><IconClock size={16} />{m.dish.minutes} дақиқа</span>}
              </p>
            </div>
          </div>
          {m.source === "trainer" && (
            <p className="flex gap-2 rounded-lg bg-info-soft px-3 py-2 text-sm text-info-ink"><IconChat size={18} className="mt-0.5 shrink-0" /><span>Инро тренер пешниҳод кард{m.note ? `: ${m.note}` : "."}</span></p>
          )}
          <DishActions key={date} date={date} meal={meal} canLog={isToday} logged={logs.some((l) => l.from_menu)} canReset={m.source !== "auto" && date >= today} options={options} />
          <Recipe m={m} />
        </>
      )}
      {m && !name && <p className="text-sm text-fg-muted">Барои ин вақт хӯроки кофӣ дар база нест. Админ бояд хӯрок илова кунад.</p>}

      {isToday && (
        <>
          {logs.length > 0 && <LogList logs={logs} userId={userId} />}
          <details className="group border-t border-line">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 font-semibold">
              <IconPlus size={18} className="text-brand-ink transition-transform group-open:rotate-45" /> {m ? "Чизи дигар хӯрдам" : "Хӯрокро навиштан"}
            </summary>
            <div className="pb-2"><AddFood meal={meal} foods={pick} /></div>
          </details>
        </>
      )}
    </section>
  );
}

function HowCounted({ p }: { p: ClientProfile }) {
  const t = p.targets;
  return (
    <details className="text-sm text-fg-muted">
      <summary className="tap cursor-pointer font-semibold">Норм чӣ тавр ҳисоб шуд?</summary>
      <div className="mt-2 space-y-2">
        <p>Сарфи рӯзона ≈ {t.tdee} ккал (формулаи Mifflin–St Jeor ва фаъолияти шумо). {t.maintenance ? "Камбуд нест: шумо вазнро нигоҳ медоред." : `Норм ≈ ${t.deficit} ккал камтар аз он аст.`} {`Ҳеҷ гоҳ аз ${KCAL_FLOOR[p.sex]} ккал кам намешавад.`}</p>
        <p>Сафеда: 1,2–1,6 г барои ҳар кг вазни мақсад. Намак то {SALT_MAX_G} г ва сабзавоту мева аз {PRODUCE_MIN_G} г дар рӯз: тавсияи WHO.</p>
        <p>Дар менюи мо хӯроки вазнин нест: ош, самбӯса, фастфуд, хӯроки дар равған бирён. Рақамҳои хӯрок аз базаи USDA мебошанд.</p>
        <Link href="/sources" className="tap font-semibold text-brand-ink underline">Манбаъҳои ҳамаи рақамҳо</Link>
      </div>
    </details>
  );
}
