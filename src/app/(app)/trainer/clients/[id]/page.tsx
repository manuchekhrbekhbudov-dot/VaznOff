import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientProfile, type ClientProfile } from "@/lib/data/client";
import { getWeekMenu, preloadPicks } from "@/lib/data/foods";
import { KCAL_FLOOR, dailyTargets, paceChoices, plannedDeficit, weeklyLossKg } from "@/lib/energy";
import { dec } from "@/lib/format";
import { todayISO } from "@/lib/health";
import { LEVEL_LABEL, RISK_LABEL, WEEKDAYS, formatISODateTj } from "@/lib/labels";
import { MEAL_LABEL, foodHeavyReasons, indexFoods, mondayOf, type DayMenu, type FoodRow, type Meal } from "@/lib/nutrition";
import { formatPhone } from "@/lib/phone";
import { photoUrl } from "@/lib/photo";
import { MEASURE_KEYS, MEASURE_LABEL, measureDeltas, weightInsights } from "@/lib/progress";
import { addDays, isoDow, weekKinds } from "@/lib/training/plan";
import { activityDays } from "@/lib/training/week";
import { DONE_OR_STOPPED, dayMark } from "@/lib/training/progress";
import { Alert, buttonClass } from "@/components/ui";
import { BackLink } from "@/components/BackLink";
import { DishArt } from "@/components/DishArt";
import { DoctorFirst } from "@/components/DoctorFirst";
import { Photo } from "@/components/Photo";
import { WeightChart } from "@/components/WeightChart";
import { WeightScale } from "@/components/WeightScale";
import { MARK_LABEL, MARK_STYLE } from "@/components/day-mark";
import { IconChat, IconChevron, IconLock, IconPhone } from "@/components/icons";
import { CommentForm, PlanForm, RemoveClientButton, TrainerWeightForm, type PaceChoice } from "../../ClientForms";
import { SuggestFood, type FoodOption, type MenuDay } from "../../SuggestFood";

export const metadata = { title: "Мизоҷ" };

function Section({ id, title, still = false, children }: { id: string; title: string; still?: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`card space-y-4 p-4 min-[400px]:p-5 ${still ? "still" : ""}`}>
      <h2 id={id} className="sec-title">{title}</h2>
      {children}
    </section>
  );
}

/** Рӯзҳои меню барои тренер: аз имрӯз то охири ҳафтаи оянда */
function menuDays(week: DayMenu[], today: string): MenuDay[] {
  return week.filter((d) => d.date >= today).map((d) => ({
    date: d.date,
    label: d.date === today ? "Имрӯз" : `${WEEKDAYS[isoDow(d.date) - 1].short} ${Number(d.date.slice(8))}`,
    slots: d.meals.map((m) => {
      const name = m.custom?.name ?? m.dish?.name ?? null;
      return {
        meal: m.meal, name, kcal: m.kcal, grams: m.grams, mine: m.source === "trainer",
        art: name && <DishArt slug={m.dish?.slug ?? null} name={name} image={m.dish?.image} parts={m.dish?.ingredients} label={m.dish?.label} className="h-12 w-12" />,
      };
    }),
  }));
}

function foodOptions(foods: FoodRow[], dayKcal: number): FoodOption[] {
  const index = indexFoods(foods);
  return foods.filter((f) => f.kcal_100 != null && f.slug !== "water" && f.category !== "other").map((f) => {
    const kcal100 = Number(f.kcal_100), portion = Number(f.portion_g);
    return {
      id: f.id, name: f.name_tj, alt: f.name_alt ?? null, meals: f.meal_tags, onMenu: !!f.on_menu, kcal100, portion,
      reasons: foodHeavyReasons(f, (kcal100 * portion) / 100, portion, dayKcal, index).filter((r) => r !== "big"),
    };
  });
}

/** Суръати муқаррарӣ ва онҳое, ки тренер гузошта метавонад, бо норми воқеии ҳамин мизоҷ */
function paces(p: ClientProfile): { value: string; choices: PaceChoice[] } {
  const base = { sex: p.sex, weightKg: p.currentWeight, heightCm: Number(p.height_cm), age: p.age, trainingDays: activityDays(p.training_days, p.stage), goalKg: p.goalKg, bonus: p.pace.bonus };
  const at = (value: string, trainerPct: number | null): PaceChoice => {
    const t = dailyTargets({ ...base, trainerPct });
    return { value, weeklyKg: weeklyLossKg(t.deficit), kcal: t.kcal };
  };
  const list = paceChoices(p.currentWeight);
  const set = p.weekly_goal_pct == null ? null : Number(p.weekly_goal_pct);
  const current = set == null ? null : list.find((c) => c.deficit === plannedDeficit(p.currentWeight, set));
  return { value: current ? String(current.pct) : "auto", choices: [at("auto", null), ...list.map((c) => at(String(c.pct), c.pct))] };
}

export default async function TrainerClientPage({ params }: PageProps<"/trainer/clients/[id]">) {
  const user = await requireUser(["trainer"]);
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const today = todayISO();
  const monday = mondayOf(today);
  // ҳама якбора: базаро RLS нигоҳ медорад, мизоҷи бегона ба ҳар сурат холӣ меояд
  for (const week of [today, addDays(monday, 7)]) preloadPicks(id, week);
  const [{ data: link }, p, { data: prof }, { data: logs }, { data: ms }, { data: done }, { data: daily }] = await Promise.all([
    supabase.from("trainer_clients").select("id, created_at, responded_at")
      .eq("trainer_id", user.id).eq("client_id", id).eq("status", "active").maybeSingle().throwOnError(),
    getClientProfile(id),
    supabase.from("profiles").select("full_name, phone").eq("id", id).maybeSingle().throwOnError(),
    supabase.from("food_logs").select("id, eaten_on, meal, custom_name, grams, kcal, photo_path, trainer_comment, from_menu, food:foods(name_tj)")
      .eq("client_id", id).gte("eaten_on", addDays(today, -6)).order("eaten_on", { ascending: false }).order("created_at").throwOnError(),
    supabase.from("measurements").select("measured_on, waist, chest, arm, thigh, neck").eq("client_id", id).order("measured_on").throwOnError(),
    supabase.from("workouts").select("workout_date, status").eq("client_id", id).or(DONE_OR_STOPPED).gte("workout_date", addDays(monday, -21)).throwOnError(),
    supabase.from("daily_metrics").select("day, sleep_hours, steps").eq("client_id", id).gte("day", addDays(today, -6)).order("day", { ascending: false }).throwOnError(),
  ]);
  if (!link || !p || !prof) notFound();
  const medical = p.medical.length > 0;
  const keeping = !medical && !!p.keep.since;
  const menus = medical ? null : await Promise.all([getWeekMenu(id, p, today), getWeekMenu(id, p, addDays(monday, 7))]);

  const t = p.targets;
  const measures = (ms ?? []).map((m) => ({ date: m.measured_on, waist: m.waist, chest: m.chest, arm: m.arm, thigh: m.thigh, neck: m.neck }));
  const deltas = measureDeltas(measures);
  const insights = weightInsights({ weights: p.weights, measures, startDate: p.startDate, weeklyKg: medical ? 0 : p.weeklyKg, today, medical, keeping });
  const pace = paces(p);

  const byDay = Array.from({ length: 7 }, (_, i) => addDays(today, -i)).map((date) => {
    const rows = (logs ?? []).filter((f) => f.eaten_on === date);
    return { date, rows, kcal: Math.round(rows.reduce((s, r) => s + Number(r.kcal), 0)) };
  }).filter((d) => d.rows.length);

  const dates = (is: boolean) => (done ?? []).filter((w) => (w.status === "done") === is).map((w) => w.workout_date);
  const marks = { today, days: p.training_days, doneDates: dates(true), stoppedDates: dates(false), startDate: p.startDate, kinds: weekKinds(p.training_days, p.stage) };
  const calendar = Array.from({ length: 28 }, (_, i) => dayMark(addDays(monday, i - 21), marks));

  return (
    <div className="space-y-5">
      <BackLink href="/trainer">Мизоҷони ман</BackLink>

      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="page-title">{prof.full_name}</h1>
          <p className="mt-1 text-sm text-fg-muted">{p.age} сол, {dec(Number(p.height_cm))} см, BMI {dec(p.currentBmi)}</p>
          <p className="text-sm text-fg-muted">Сатҳ: {LEVEL_LABEL[p.level]}</p>
          <p className="text-sm font-semibold">{formatPhone(prof.phone)}</p>
        </div>
        <a href={`tel:${prof.phone}`} className={buttonClass("secondary", "w-auto shrink-0", { small: true })}><IconPhone size={20} /> Занг</a>
      </header>

      {medical
        ? <DoctorFirst flags={p.medical} what="home" trainer />
        : <WeightScale keep={keeping} start={p.startKg} now={p.currentWeight} goal={p.goalKg} />}
      {keeping && (
        <Alert tone={p.keep.below ? "warn" : "success"} title={p.keep.below ? `Вазн аз ${dec(p.keep.lo)} кг поён рафт` : "Мизоҷ ба мақсад расид"}>
          {`Вазифаи ӯ акнун нигоҳ доштани вазн аст: аз ${dec(p.keep.lo)} то ${dec(p.keep.hi)} кг. Дар норма камбуд нест.`}
        </Alert>
      )}
      {(p.risks.length > 0 || p.health_notes) && (
        <Alert tone="warn" title="Саломатӣ">
          {p.risks.map((r) => RISK_LABEL[r]).join(", ")}{p.health_notes && <span className="block">Навиштааст: {p.health_notes}</span>}
        </Alert>
      )}
      {!medical && t.bonus > 0 && (
        <Alert tone="warn" title={`Норм худкор ${t.bonus} ккал зиёд шуд`}>Ду ҳафта пай дар пай вазн зиёда аз 1 кг кам шуд. Бо мизоҷ гап занед: шояд аз меню камтар мехӯрад.</Alert>
      )}
      {insights.map((i) => <Alert key={i.title} tone={i.tone} title={i.title} />)}

      <Section id="w-h" title="Вазн">
        {medical && <p>Вазни ҳозира: <b className="num text-2xl">{dec(p.currentWeight)} кг</b></p>}
        {p.weights.length > 1
          ? <WeightChart points={p.weights} goal={medical ? null : p.goalKg} />
          : <p className="text-sm text-fg-muted">Ҳоло танҳо вазни аввал ҳаст: {dec(p.startKg)} кг.</p>}
        <TrainerWeightForm clientId={id} now={p.currentWeight} />
      </Section>

      {menus && (
        <Section id="m-h" title="Менюи мизоҷ" still>
          <p className="text-sm text-fg-muted">Хӯрокеро, ки иваз кардан мехоҳед, интихоб кунед. Норми рӯз: <b className="text-fg">{t.kcal} ккал</b>, сафеда {t.proteinMin}–{t.proteinMax} г.</p>
          <SuggestFood clientId={id} dayKcal={t.kcal} foods={foodOptions(menus[0].foods, t.kcal)} days={menuDays([...menus[0].week, ...menus[1].week], today)} />
        </Section>
      )}

      {!medical && (
        <Section id="g-h" title="Мақсад ва барнома" still>
          <PlanForm clientId={id} pace={pace.value} choices={pace.choices} level={p.level} floor={KCAL_FLOOR[p.sex]} keeping={keeping} />
        </Section>
      )}

      <Section id="t-h" title="Тренировкаҳо">
        <p className="text-sm text-fg-muted">{p.training_days.map((d) => WEEKDAYS[d - 1].long.toLowerCase()).join(", ")}, соати {p.training_time.slice(0, 5)}</p>
        <div className="space-y-1.5">
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-fg-muted" aria-hidden="true">{WEEKDAYS.map((w) => <span key={w.n}>{w.short}</span>)}</div>
          <ol className="grid grid-cols-7 gap-1.5" aria-label="4 ҳафтаи охир">
            {calendar.map((d) => (
              <li key={d.date} aria-label={`${formatISODateTj(d.date)}: ${MARK_LABEL[d.mark]}`} aria-current={d.date === today ? "date" : undefined}
                className={`grid h-10 place-items-center rounded-lg text-sm font-semibold ${MARK_STYLE[d.mark]} ${d.mark === "missed" ? "line-through" : ""} ${d.date === today && d.mark !== "done" ? "!text-fg ring-2 ring-brand" : ""}`}>
                {Number(d.date.slice(8))}
              </li>
            ))}
          </ol>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-fg-muted">
          <li className="flex items-center gap-1.5"><span className="h-4 w-4 rounded bg-brand-strong" /> иҷро шуд</li>
          <li className="flex items-center gap-1.5"><span className="h-4 w-4 rounded ring-1 ring-line-strong" /> дар нақша</li>
          <li className="flex items-center gap-1.5"><s className="font-semibold">12</s> гузаронида шуд</li>
        </ul>
      </Section>

      <Section id="f-h" title="Чӣ хӯрд: 7 рӯзи охир">
        {!byDay.length && <p className="text-sm text-fg-muted">Мизоҷ ҳоло хӯрок нанавиштааст.</p>}
        {byDay.map((d, i) => (
          <details key={d.date} open={i === 0} className="group border-t border-line first-of-type:border-t-0">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 font-semibold">
              <span>{d.date === today ? "Имрӯз" : formatISODateTj(d.date)}</span>
              <span className="flex items-center gap-2">{d.kcal} ккал <IconChevron size={18} className="text-fg-subtle transition-transform group-open:rotate-90" /></span>
            </summary>
            {!medical && (
              <div className="progress-track" role="progressbar" aria-label="Калорияи хӯрдашуда" aria-valuemin={0} aria-valuemax={t.kcal} aria-valuenow={Math.min(d.kcal, t.kcal)}>
                <div className="progress-fill is-energy" style={{ width: `${Math.min(100, Math.round((d.kcal / t.kcal) * 100))}%` }} />
              </div>
            )}
            <ul className="divide-y divide-line">
              {d.rows.map((r) => {
                const u = photoUrl("food-photos", r.photo_path);
                return (
                  <li key={r.id} className="space-y-1.5 py-3 text-sm">
                    <div className="flex items-center gap-3">
                      {u && <a href={u} target="_blank" rel="noreferrer" className="shrink-0"><Photo bucket="food-photos" path={r.photo_path} alt="Акси табақ" className="h-14 w-14 rounded-xl object-cover" /></a>}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{(r.food as { name_tj: string } | null)?.name_tj ?? r.custom_name ?? "Хӯрок"}</p>
                        <p className="text-fg-muted">{MEAL_LABEL[r.meal as Meal]}{r.grams ? `, ${Math.round(Number(r.grams))} г` : ""}, {Math.round(Number(r.kcal))} ккал{r.from_menu ? ", аз меню" : ""}</p>
                      </div>
                    </div>
                    {r.trainer_comment && <p className="flex gap-2 rounded-lg bg-info-soft px-3 py-2 text-info-ink"><IconChat size={18} className="mt-px shrink-0" /><span>{r.trainer_comment}</span></p>}
                    <CommentForm logId={r.id} initial={r.trainer_comment} />
                  </li>
                );
              })}
            </ul>
          </details>
        ))}
      </Section>

      <Section id="a-h" title="Андозаҳо, хоб ва қадамҳо">
        {!Object.keys(deltas).length && !daily?.length && <p className="text-sm text-fg-muted">Мизоҷ ҳоло чизе нанавиштааст.</p>}
        {Object.keys(deltas).length > 0 && (
          <table className="w-full text-sm">
            <thead><tr className="text-left text-fg-muted"><th scope="col" className="py-1 font-medium">Андоза</th><th scope="col" className="py-1 text-right font-medium">Ҳозир</th><th scope="col" className="py-1 text-right font-medium">Аз аввал</th></tr></thead>
            <tbody className="divide-y divide-line">
              {MEASURE_KEYS.filter((k) => deltas[k]).map((k) => {
                const d = deltas[k]!;
                return (
                  <tr key={k}><th scope="row" className="py-2 text-left font-medium">{MEASURE_LABEL[k]}</th><td className="py-2 text-right font-semibold">{dec(d.last)} см</td>
                    <td className="py-2 text-right text-fg-muted">{d.diff === 0 ? "бе тағйир" : `${d.diff > 0 ? "+" : "−"}${dec(Math.abs(d.diff))} см`}</td></tr>
                );
              })}
            </tbody>
          </table>
        )}
        {(daily ?? []).length > 0 && (
          <table className="w-full text-sm">
            <thead><tr className="text-left text-fg-muted"><th scope="col" className="py-1 font-medium">Рӯз</th><th scope="col" className="py-1 text-right font-medium">Хоб</th><th scope="col" className="py-1 text-right font-medium">Қадамҳо</th></tr></thead>
            <tbody className="divide-y divide-line">
              {daily!.map((d) => (
                <tr key={d.day}><th scope="row" className="py-2 text-left font-medium">{formatISODateTj(d.day)}</th>
                  <td className="py-2 text-right font-semibold">{d.sleep_hours == null ? "–" : `${dec(Number(d.sleep_hours))} соат`}</td>
                  <td className="py-2 text-right font-semibold">{d.steps ?? "–"}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="flex gap-2 text-sm text-fg-muted"><IconLock size={18} className="mt-px shrink-0" /> <span>Аксҳои «пеш ва баъд» танҳо барои худи мизоҷ намоёнанд.</span></p>
      </Section>

      <div className="space-y-3 border-t border-line pt-5">
        <p className="text-sm text-fg-muted">Мизоҷи шумо аз {formatISODateTj((link.responded_at ?? link.created_at).slice(0, 10))}</p>
        <RemoveClientButton clientId={id} name={prof.full_name} />
      </div>
    </div>
  );
}
