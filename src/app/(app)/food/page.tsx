import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientProfile } from "@/lib/data/client";
import { TIMEZONE, todayISO } from "@/lib/health";
import { addDays, isoDow } from "@/lib/training/plan";
import { WEEKDAYS } from "@/lib/labels";
import {
  MEALS, MEAL_ICON, MEAL_LABEL, alternatives, buildWeekMenu, dailyTargets, eatingAdvice, type FoodRow, type Meal,
} from "@/lib/nutrition";
import { Alert } from "@/components/ui";
import { AddFood, LogActions, MenuMeal, type PickFood } from "./FoodForms";

export const metadata = { title: "Хӯрок" };

function Ring({ eaten, target }: { eaten: number; target: number }) {
  const pct = Math.min(1, eaten / target);
  const over = eaten > target;
  const r = 52, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(255 255 255 / 0.22)" strokeWidth="12" />
      <circle cx="60" cy="60" r={r} fill="none" stroke={over ? "#fde68a" : "#fff"} strokeWidth="12" strokeLinecap="round"
        strokeDasharray={`${c * pct} ${c}`} className="transition-[stroke-dasharray] duration-700" />
    </svg>
  );
}

function Macro({ label, eaten, target }: { label: string; eaten: number; target: number }) {
  const pct = Math.min(100, Math.round((eaten / Math.max(1, target)) * 100));
  return (
    <div>
      <div className="flex justify-between text-xs"><span className="font-semibold">{label}</span><span className="text-fg-muted">{Math.round(eaten)} / {target} г</span></div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted"><div className="progress-fill h-full rounded-full [background:var(--brand-grad)]" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export default async function FoodPage({ searchParams }: PageProps<"/food">) {
  const user = await requireUser(["client"]);
  const p = await getClientProfile(user.id);
  if (!p) redirect("/profile");
  const supabase = await createClient();
  const today = todayISO();
  const sp = await searchParams;
  const monday = addDays(today, 1 - isoDow(today));
  const dayParam = typeof sp.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.day) ? sp.day : today;
  const viewDay = dayParam >= monday && dayParam <= addDays(monday, 6) ? dayParam : today;

  const targets = dailyTargets({
    weightKg: p.currentWeight, heightCm: Number(p.height_cm), age: p.age,
    trainingDays: p.training_days.length, weeklyPct: p.weeklyPct, goalKg: Number(p.goal_weight),
    maintenance: p.mode === "maintenance",
  });

  const [{ data: foodsRaw }, { data: logs }] = await Promise.all([
    supabase.from("foods").select("id, slug, name_tj, name_alt, category, meal_tags, kcal_100, protein_100, fat_100, carb_100, portion_g, portion_label, variant, variant_group, needs_verification")
      .eq("active", true).order("name_tj"),
    supabase.from("food_logs").select("id, meal, food_id, custom_name, grams, kcal, protein, fat, carb, from_menu, photo_path, trainer_comment, food:foods(name_tj)")
      .eq("client_id", user.id).eq("eaten_on", today).order("created_at"),
  ]);
  const foods = (foodsRaw ?? []) as (FoodRow & { name_alt: string | null; needs_verification: boolean })[];
  const week = buildWeekMenu(foods, today, targets, user.id);
  const day = week.find((d) => d.date === viewDay) ?? week[0];
  const pick: PickFood[] = foods.filter((f) => !["water"].includes(f.slug)).map((f) => ({
    id: f.id, name: f.name_tj, alt: f.name_alt, label: f.portion_label, portion_g: Number(f.portion_g),
    kcal_100: f.kcal_100 == null ? null : Number(f.kcal_100), verify: f.needs_verification,
  }));

  const byMeal = Object.fromEntries(MEALS.map((m) => [m, 0])) as Record<Meal, number>;
  const sum = { kcal: 0, protein: 0, fat: 0, carb: 0 };
  for (const l of logs ?? []) {
    byMeal[l.meal as Meal] += Number(l.kcal);
    sum.kcal += Number(l.kcal); sum.protein += Number(l.protein ?? 0); sum.fat += Number(l.fat ?? 0); sum.carb += Number(l.carb ?? 0);
  }
  const left = targets.kcal - sum.kcal;
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TIMEZONE, hour: "2-digit", hour12: false }).format(new Date()));
  const advice = eatingAdvice({
    eaten: sum.kcal, target: targets.kcal, byMeal, mealTargets: targets.meals,
    dinnerLogged: (logs ?? []).some((l) => l.meal === "dinner"), hour,
  });

  const photoPaths = (logs ?? []).map((l) => l.photo_path).filter((x): x is string => !!x);
  const signed = photoPaths.length ? (await supabase.storage.from("food-photos").createSignedUrls(photoPaths, 3600)).data ?? [] : [];
  const photoUrl = (path: string | null) => (path ? signed.find((s) => s.path === path)?.signedUrl ?? null : null);

  return (
    <div className="space-y-5">
      <section className="hero-brand rise-in rounded-3xl p-5">
        <h1 className="sr-only">Хӯроки имрӯз</h1>
        <span className="chip-on-brand" aria-hidden="true">🍽️ Хӯроки имрӯз</span>
        <div className="mt-3 flex items-center gap-4">
          <div className="relative">
            <Ring eaten={sum.kcal} target={targets.kcal} />
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <p className="text-2xl font-extrabold leading-none">{Math.abs(Math.round(left))}</p>
                <p className="muted-on-brand text-xs">{left >= 0 ? "ккал монд" : "ккал зиёд"}</p>
              </div>
            </div>
          </div>
          <div className="min-w-0 space-y-1 text-sm">
            <p><span className="muted-on-brand">Норми рӯз:</span> <b className="text-lg">{targets.kcal}</b> ккал</p>
            <p><span className="muted-on-brand">Хӯрдед:</span> <b>{Math.round(sum.kcal)}</b> ккал</p>
            <p><span className="muted-on-brand">Об:</span> <b>{targets.water.min}–{targets.water.max} л</b> 💧</p>
          </div>
        </div>
      </section>

      {targets.floored && (
        <Alert tone="info" title="Норм 1500 ккал аст">Барои саломатӣ калория аз 1500 кам карда намешавад, бинобар ин вазн каме сусттар кам мешавад — ин муқаррарӣ аст.</Alert>
      )}
      {targets.maintenance && (
        <Alert tone="success" title="Режими нигоҳ доштани вазн">Шумо ба мақсад расидед — норм барои нигоҳ доштани вазн ҳисоб шудааст.</Alert>
      )}
      {advice.map((x) => <Alert key={x.title} tone={x.tone} title={x.title}>{x.text}</Alert>)}

      <section aria-label="Сафеда, чарб, карбогидрат" className="card grid gap-3 p-5 sm:grid-cols-3">
        <Macro label="Сафеда" eaten={sum.protein} target={targets.protein} />
        <Macro label="Чарб" eaten={sum.fat} target={targets.fat} />
        <Macro label="Карбогидрат" eaten={sum.carb} target={targets.carb} />
      </section>

      <nav aria-label="Рӯзҳои ҳафта" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {week.map((d) => {
          const active = d.date === day.date;
          return (
            <Link key={d.date} href={d.date === today ? "/food" : `/food?day=${d.date}`} scroll={false} aria-current={active ? "date" : undefined}
              className={`grid min-h-14 min-w-12 shrink-0 place-items-center rounded-2xl px-2 text-xs font-bold ring-1 transition ${active ? "text-white ring-transparent [background:var(--brand-grad)] shadow-[var(--brand-glow)]" : "bg-surface ring-line hover:ring-brand-line"}`}>
              <span>{WEEKDAYS.find((w) => w.n === isoDow(d.date))?.short}</span>
              <span className={active ? "" : "text-fg-subtle"}>{d.date === today ? "имрӯз" : d.date.slice(8)}</span>
            </Link>
          );
        })}
      </nav>

      {MEALS.map((meal) => {
        const m = day.meals.find((x) => x.meal === meal)!;
        const mine = (logs ?? []).filter((l) => l.meal === meal);
        const isToday = day.date === today;
        return (
          <section key={meal} aria-labelledby={`meal-${meal}`} className="card space-y-4 p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id={`meal-${meal}`} className="text-xl font-extrabold"><span aria-hidden="true">{MEAL_ICON[meal]}</span> {MEAL_LABEL[meal]}</h2>
              <p className="text-sm text-fg-muted">норм ≈ {targets.meals[meal]} ккал</p>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-subtle">Менюи пешниҳодӣ</p>
              {m.items.length
                ? <MenuMeal date={day.date} meal={meal} items={m.items} alts={m.items.map((it) => alternatives(foods, it, meal))} canLog={isToday} logged={mine.some((l) => l.from_menu)} />
                : <p className="text-sm text-fg-muted">Барои ин вақт хӯроки кофӣ дар база нест — админ бояд хӯрок илова кунад.</p>}
            </div>
            {isToday && (
              <>
                {mine.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs font-bold uppercase tracking-wide text-fg-subtle">Хӯрдед · {Math.round(byMeal[meal])} ккал</p>
                    <ul className="divide-y divide-line">
                      {mine.map((l) => {
                        const url = photoUrl(l.photo_path);
                        const food = l.food as { name_tj: string } | null;
                        return (
                          <li key={l.id} className="py-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                {url && <img src={url} alt="Акси табақ" className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-line" />}
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold">{food?.name_tj ?? l.custom_name}{l.from_menu && <span className="ml-1 text-xs text-brand-ink">· меню</span>}</p>
                                  <p className="text-xs text-fg-subtle">{l.grams ? `${Math.round(Number(l.grams))} г · ` : ""}{Math.round(Number(l.kcal))} ккал</p>
                                </div>
                              </div>
                              <LogActions id={l.id} userId={user.id} hasPhoto={!!l.photo_path} />
                            </div>
                            {l.trainer_comment && <p className="mt-1 rounded-xl bg-info-soft px-3 py-2 text-sm text-info-ink">💬 Тренер: {l.trainer_comment}</p>}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
                <details className="group rounded-2xl ring-1 ring-line open:ring-brand-line">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-semibold">
                    ➕ Чизи дигар хӯрдам <span className="text-fg-subtle transition group-open:rotate-45">+</span>
                  </summary>
                  <div className="px-4 pb-4"><AddFood meal={meal} foods={pick} /></div>
                </details>
              </>
            )}
          </section>
        );
      })}

      <p className="text-xs text-fg-subtle">
        Норм бо формулаи Mifflin-St Jeor ҳисоб шудааст: сарфи рӯзона {targets.tdee} ккал, камбуд {targets.deficit} ккал. Сафеда {targets.protein} г (1,6 г барои ҳар кг вазни мақсад).
        Норм ҳар дафъа, ки вазни нав менависед, аз нав ҳисоб мешавад. Рақамҳои хӯрок тахминӣ ҳастанд (USDA ва рецептҳо).
      </p>
    </div>
  );
}
