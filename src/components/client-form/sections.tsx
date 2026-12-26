"use client";
/**
 * Қисмҳои формаи мизоҷ: бадан, ҷои тренировка, ҷадвал ва саломатӣ.
 * Ҳам дар сабти ном ва ҳам дар таҳрири профил истифода мешаванд.
 */
import { Alert, Choice, Field, Input, Select, Textarea, YesNo } from "@/components/ui";
import { IconDoctor, IconDumbbell, IconHome, IconMoon, IconWalk } from "@/components/icons";
import { estimateGoal } from "@/lib/energy";
import { CityPicker, GlassPicker } from "@/components/GlassPicker";
import { dec } from "@/lib/format";
import {
  bmi, defaultDays, goalTooLow, healthyWeight, riskReasons, sessionMinutes, type Level, type Sex,
} from "@/lib/health";
import {
  EQUIPMENT_LABEL, LEVEL_LABEL, PAIN_LABEL, RISK_LABEL, WEEKDAYS, formatDateTj, homeEquipmentFor, type HomeEquipment,
} from "@/lib/labels";
import { DOCTOR_FIRST, DOCTOR_FIRST_TEXT, MEDICAL_LABEL, MIN_AGE, PREGNANT_TEXT, UNDER_AGE_TEXT, goalUnsafe, goalUnsafeText, medicalFlags, minGoalKg } from "@/lib/safety";
import { INTRO_CARDIO_MINUTES, MAX_TRAINING_DAYS, MIN_TRAINING_DAYS, STRENGTH_DAYS, weekKinds, type DayKind } from "@/lib/training/week";

export type City = { id: number; name: string };
export type Gym = { id: number; city_id: number; name: string };

export type BodyState = { sex: Sex | null; age: string; height_cm: string; start_weight: string; goal_weight: string };
export type PlaceState = {
  city_id: number | null;
  train_location: "gym" | "home" | null;
  gym_id: number | null;
  new_gym_name: string;
  gym_mode: "list" | "new";
  home_equipment: HomeEquipment[];
};
export type ScheduleState = { level: Level | null; training_days: number[]; training_time: string };
export type HealthState = {
  health_heart: boolean | null; health_bp: boolean | null; health_diabetes: boolean | null;
  health_kidney: boolean | null; health_surgery: boolean | null; health_joint: boolean | null;
  /** танҳо аз зан пурсида мешавад */
  health_pregnant: boolean | null;
  pain_areas: ("knee" | "back" | "shoulder")[]; health_notes: string;
};
export type Errors = Record<string, string>;

const toNum = (s: string) => Number(String(s).replace(",", "."));

export function BodySection({ value, onChange, errors, prefix = "body", trainerPct, trainingDays }: {
  value: BodyState; onChange: (v: BodyState) => void; errors: Errors; prefix?: string; trainerPct?: number | null; trainingDays?: number | null;
}) {
  const set = (k: Exclude<keyof BodyState, "sex">) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [k]: e.target.value });
  const h = toNum(value.height_cm), w = toNum(value.start_weight), g = toNum(value.goal_weight);
  const validH = h >= 140 && h <= 220, validW = w >= 40 && w <= 250, validG = g >= 40 && g <= 250;
  const currentBmi = validH && validW ? bmi(w, h) : null;
  const healthy = validH ? healthyWeight(h) : null;
  const age = toNum(value.age), validAge = age >= MIN_AGE && age <= 80;
  const underAge = age > 0 && age < MIN_AGE;
  const unsafe = validH && validG && goalUnsafe(g, h);
  const tooLow = validH && validG && goalTooLow(g, h);
  const est = value.sex && validH && validW && validG && g < w && !unsafe && !underAge
    ? estimateGoal({ sex: value.sex, startKg: w, goalKg: g, heightCm: h, age: validAge ? age : null, trainingDays: trainingDays ?? 3, trainerPct }) : null;
  const better = healthy ? Math.max(healthy.suggested, healthy.min) : 0;
  const err = (k: string) => errors[`${prefix}.${k}`];
  return (
    <div className="space-y-4">
      <Field label="Шумо кистед?" error={value.sex ? undefined : err("sex")}>
        <Choice<Sex> name="Ҷинс" value={value.sex} onChange={(sex) => onChange({ ...value, sex })}
          options={[{ value: "male", label: "Мард" }, { value: "female", label: "Зан" }]} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Синну сол" htmlFor="age" error={err("age")} hint="18 – 80">
          <Input id="age" inputMode="numeric" value={value.age} onChange={set("age")} invalid={!!err("age")} placeholder="30" />
        </Field>
        <Field label="Қад (см)" htmlFor="height" error={err("height_cm")} hint="140 – 220">
          <Input id="height" inputMode="decimal" value={value.height_cm} onChange={set("height_cm")} invalid={!!err("height_cm")} placeholder="175" />
        </Field>
        <Field label="Вазни ҳозира (кг)" htmlFor="weight" error={err("start_weight")} hint="40 – 250">
          <Input id="weight" inputMode="decimal" value={value.start_weight} onChange={set("start_weight")} invalid={!!err("start_weight")} placeholder="95" />
        </Field>
        <Field label="Вазни мақсад (кг)" htmlFor="goal" error={err("goal_weight")}>
          <Input id="goal" inputMode="decimal" value={value.goal_weight} onChange={set("goal_weight")} invalid={!!err("goal_weight")} placeholder="80" />
        </Field>
      </div>

      {underAge && !err("age") && <Alert tone="warn">{UNDER_AGE_TEXT}</Alert>}
      {currentBmi && <p className="text-sm text-fg-muted">BMI-и ҳозира: <b>{dec(currentBmi)}</b></p>}

      {(unsafe || tooLow) && healthy && (
        <Alert tone={unsafe ? "error" : "warn"} title={unsafe ? "Ин мақсад қабул намешавад" : "Ин вазн барои қади шумо хеле кам аст"}>
          {unsafe
            ? <p>{goalUnsafeText(h)}</p>
            : <p>Бо ин вазн BMI аз 20 камтар мешавад. Вазни солим барои қади {h} см: {healthy.min}–{healthy.max} кг.</p>}
          {better >= minGoalKg(h) && better < w && (
            <button type="button" className="tap mt-2 font-semibold underline" onClick={() => onChange({ ...value, goal_weight: String(better) })}>
              {better} кг-ро ҳамчун мақсад интихоб кунед
            </button>
          )}
        </Alert>
      )}

      {est && !tooLow && (
        <Alert tone="success" title={`Тахминан то ${formatDateTj(est.date)}`}>
          Ба {dec(g)} кг тақрибан дар {est.weeks} ҳафта мерасед: ≈ {dec(est.perWeekKg, 2)} кг дар ҳафта. Суръати бехатар 0,45–0,9 кг дар ҳафта аст.
        </Alert>
      )}
    </div>
  );
}

/** Ҳар асбоб дар барномаи зан барои чӣ аст */
const WOMAN_USE: Partial<Record<HomeEquipment, string>> = {
  dumbbell: "пой, сурин ва даст", band: "пушт ва даст", rope: "кардио", bike: "кардио",
};

export function PlaceSection({ value, onChange, errors, cities, gyms, sex, prefix = "place" }: {
  sex: Sex | null; value: PlaceState; onChange: (v: PlaceState) => void; errors: Errors; cities: City[]; gyms: Gym[]; prefix?: string;
}) {
  const woman = sex === "female";
  const eqs = homeEquipmentFor(sex);
  const mine = value.home_equipment.filter((e) => eqs.includes(e));
  const cityGyms = gyms.filter((g) => g.city_id === value.city_id);
  const err = (k: string) => errors[`${prefix}.${k}`];
  const toggleEq = (eq: HomeEquipment) => {
    onChange({ ...value, home_equipment: mine.includes(eq) ? mine.filter((e) => e !== eq) : [...mine, eq] });
  };
  return (
    <div className="space-y-5">
      <Field label="Шаҳр" htmlFor="city" error={err("city_id")}>
        <CityPicker id="city" value={value.city_id} invalid={!!err("city_id")} cities={cities}
          onChange={(city_id) => onChange({ ...value, city_id, gym_id: null, gym_mode: "list", new_gym_name: "" })} />
      </Field>

      <Field label="Дар куҷо машқ мекунед?" error={err("train_location")}>
        <Choice name="Ҷои тренировка" value={value.train_location}
          onChange={(v) => onChange({ ...value, train_location: v })}
          options={[
            { value: "gym", label: <span className="inline-flex items-center gap-2"><IconDumbbell size={20} /> Дар зал</span> },
            { value: "home", label: <span className="inline-flex items-center gap-2"><IconHome size={20} /> Дар хона</span> },
          ]} />
      </Field>

      {value.train_location === "gym" && (
        <Field label="Зали шумо" htmlFor="gym" error={err("gym_id")}>
          {value.gym_mode === "list" && cityGyms.length > 0 ? (
            <>
              <Select id="gym" value={value.gym_id ?? ""} invalid={!!err("gym_id")}
                onChange={(e) => onChange({ ...value, gym_id: e.target.value ? Number(e.target.value) : null })}>
                <option value="">— Зали худро интихоб кунед —</option>
                {cityGyms.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </Select>
              <button type="button" className="mt-2 text-sm font-semibold text-brand-ink underline"
                onClick={() => onChange({ ...value, gym_mode: "new", gym_id: null })}>
                Зали ман дар рӯйхат нест
              </button>
            </>
          ) : (
            <>
              <Input id="gym" value={value.new_gym_name} placeholder="Номи зал"
                invalid={!!err("gym_id")}
                onChange={(e) => onChange({ ...value, new_gym_name: e.target.value, gym_id: null })} />
              <p className="mt-1 text-xs text-fg-subtle">
                {cityGyms.length === 0 ? "Дар ин шаҳр ҳоло зал сабт нашудааст. " : ""}Админ зали навро тасдиқ мекунад.
              </p>
              {cityGyms.length > 0 && (
                <button type="button" className="mt-1 text-sm font-semibold text-brand-ink underline"
                  onClick={() => onChange({ ...value, gym_mode: "list", new_gym_name: "" })}>
                  Аз рӯйхат интихоб кардан
                </button>
              )}
            </>
          )}
        </Field>
      )}

      {value.train_location === "home" && (
        <Field label="Дар хона чӣ доред?" hint={woman ? "Инҳо ҳатмӣ нестанд: гилемча ва курсии мустаҳкам кифоя аст." : "Якчандтоашро интихоб кардан мумкин. Агар ҳеҷ чиз надоред — машқҳо бо вазни бадан мешаванд."}>
          <Choice<string> name="Асбобҳо" multiple columns={2}
            value={mine.length ? mine : ["none"]}
            onChange={(v) => (v === "none" ? onChange({ ...value, home_equipment: [] }) : toggleEq(v as HomeEquipment))}
            options={[...eqs.map((e) => ({ value: e as string, label: EQUIPMENT_LABEL[e], sub: woman ? WOMAN_USE[e] : undefined })),
              { value: "none", label: "Ҳеҷ чиз", sub: woman ? "машқ бо вазни бадан" : undefined }]} />
        </Field>
      )}
      {woman && value.train_location === "home" && (
        <Alert tone="info" title="Машқи шумо дар хона">Бештар барои пой, сурин ва шикам. Турник ва гиря лозим нест.</Alert>
      )}
    </div>
  );
}

const KIND_ICON = { strength: IconDumbbell, cardio: IconWalk, rest: IconMoon } as const;
const KIND_LABEL: Record<DayKind, string> = { strength: "қувва", cardio: "кардио", rest: "истироҳат" };

/** Ҳафтаи мизоҷ аз рӯи рӯзҳое, ки худаш интихоб кард: 3 қувва, 2 кардио, 2 истироҳат */
function WeekPreview({ days, stage }: { days: number[]; stage: number }) {
  const kinds = weekKinds(days, stage);
  return (
    <div className="space-y-2 rounded-xl bg-muted p-3">
      <p className="text-sm font-semibold">Ҳафтаи шумо</p>
      <ol className="grid grid-cols-7 gap-1 text-center text-xs">
        {WEEKDAYS.map((d) => {
          const k = kinds[d.n];
          const I = KIND_ICON[k];
          return (
            <li key={d.n} aria-label={`${d.long}: ${KIND_LABEL[k]}`} className={`grid justify-items-center gap-1 rounded-lg py-2 ${k === "strength" ? "bg-surface font-bold text-brand-ink" : k === "cardio" ? "bg-surface font-semibold text-fg" : "text-fg-subtle"}`}>
              <span aria-hidden="true">{d.short}</span><I size={18} />
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-fg-muted">
        {stage === 1
          ? days.length > STRENGTH_DAYS
            ? `2 ҳафтаи аввал 3 рӯз машқи сабук, дигар рӯзҳои шумо ${INTRO_CARDIO_MINUTES} дақиқа роҳгардӣ.`
            : "2 ҳафтаи аввал танҳо 3 рӯз, 25–30 дақиқа. Баъд рӯзҳои кардио илова мешаванд."
          : "3 рӯз қувва ва 20 дақиқа кардио, 2 рӯз 45 дақиқа роҳгардии тез ё велосипед, 2 рӯз истироҳати фаъол."}
      </p>
      {days.length < MAX_TRAINING_DAYS && <p className="text-xs text-fg-muted">Агар рӯзҳои кардиоро ҳам худатон интихоб кардан хоҳед, {MAX_TRAINING_DAYS} рӯзро қайд кунед.</p>}
    </div>
  );
}

const TIMES = Array.from({ length: 37 }, (_, i) => {
  const m = 5 * 60 + i * 30; // 05:00 … 23:00
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

export function ScheduleSection({ value, onChange, errors, prefix = "schedule", stage }: {
  value: ScheduleState; onChange: (v: ScheduleState) => void; errors: Errors; prefix?: string;
  /** марҳилаи ҳозираи мизоҷ (профил); дар сабти ном аз рӯи сатҳ */
  stage?: number | null;
}) {
  const count = value.training_days.length;
  const advice = value.level ? defaultDays(value.level) : [];
  const err = (k: string) => errors[`${prefix}.${k}`];
  const toggleDay = (d: number) => {
    const has = value.training_days.includes(d);
    if (has) onChange({ ...value, training_days: value.training_days.filter((x) => x !== d) });
    else if (count < MAX_TRAINING_DAYS) onChange({ ...value, training_days: [...value.training_days, d].sort((a, b) => a - b) });
  };
  return (
    <div className="space-y-5">
      <Field label="Сатҳи шумо" error={err("level")}>
        <Choice<Level> name="Сатҳ" columns={1} value={value.level}
          onChange={(l) => onChange({ ...value, level: l })}
          options={(["beginner", "intermediate", "advanced"] as Level[]).map((l) => ({
            value: l, label: LEVEL_LABEL[l],
            sub: `${sessionMinutes(l)} дақиқа дар рӯзи машқ`,
          }))} />
      </Field>

      {value.level && (
        <Field label="Кадом рӯзҳо машқ мекунед?" error={count >= MIN_TRAINING_DAYS ? undefined : err("training_days")}
          hint={`Худатон аз ${MIN_TRAINING_DAYS} то ${MAX_TRAINING_DAYS} рӯз интихоб кунед. Рӯзҳоеро гиред, ки аниқ вақт доред. Интихоб шуд: ${count}.`}>
          <Choice<number> name="Рӯзҳо" multiple columns={7} value={value.training_days} onChange={toggleDay}
            options={WEEKDAYS.map((d) => ({ value: d.n, label: d.short }))} />
          {count === 0 && (
            <button type="button" className="tap mt-2 text-sm font-semibold text-brand-ink underline" onClick={() => onChange({ ...value, training_days: advice })}>
              Намедонам, маслиҳати шуморо мегирам: {WEEKDAYS.filter((d) => advice.includes(d.n)).map((d, i) => <span key={d.n}>{i > 0 && ", "}<span>{d.short}</span></span>)}
            </button>
          )}
        </Field>
      )}
      {value.level && count >= MIN_TRAINING_DAYS && <WeekPreview days={value.training_days} stage={stage ?? (value.level === "beginner" ? 1 : 2)} />}

      <Field label="Соати тренировка" htmlFor="time" error={err("training_time")} hint="Ёдраскунӣ 30 дақиқа пеш аз он меояд">
        <GlassPicker id="time" value={value.training_time} onChange={(training_time) => onChange({ ...value, training_time })}
          options={TIMES.map((t) => ({ value: t, label: t }))}
          icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>} />
      </Field>
    </div>
  );
}

export type HealthKey = "health_heart" | "health_bp" | "health_diabetes" | "health_kidney" | "health_surgery" | "health_pregnant" | "health_joint";
export const HEALTH_QUESTIONS: { key: HealthKey; label: string }[] = [
  { key: "health_heart", label: "Мушкили дил доред?" },
  { key: "health_bp", label: "Фишори баланди хун доред?" },
  { key: "health_diabetes", label: "Диабет (қанд) доред?" },
  { key: "health_kidney", label: "Бемории гурда доред?" },
  { key: "health_surgery", label: "Дар 6 моҳи охир ҷарроҳӣ доштед?" },
  { key: "health_joint", label: "Ҷароҳат ё дарди буғум, зону, китф ё камар доред?" },
];

const PREGNANT_QUESTION: { key: HealthKey; label: string } = { key: "health_pregnant", label: "Ҳомила ҳастед ё кӯдакро шир медиҳед?" };
/** Саволҳо барои ҳамин одам: аз зан ҳомиладорӣ ҳам пурсида мешавад */
export const healthQuestions = (sex: Sex | null) => (sex === "female" ? [PREGNANT_QUESTION, ...HEALTH_QUESTIONS] : HEALTH_QUESTIONS);

export function HealthSection({ value, onChange, errors, sex, age, currentBmi, prefix = "health" }: {
  sex: Sex | null;
  value: HealthState; onChange: (v: HealthState) => void; errors: Errors; age: number | null; currentBmi: number | null; prefix?: string;
}) {
  const err = (k: string) => errors[`${prefix}.${k}`];
  const questions = healthQuestions(sex);
  const answered = questions.every((q) => value[q.key] != null);
  const medical = medicalFlags({ ...value, health_pregnant: sex === "female" && value.health_pregnant });
  const reasons = riskReasons({
    age: age ?? 0, bmi: currentBmi ?? 0,
    heart: !!value.health_heart, bp: !!value.health_bp, diabetes: !!value.health_diabetes, joint: !!value.health_joint,
  });
  const togglePain = (p: "knee" | "back" | "shoulder") =>
    onChange({ ...value, pain_areas: value.pain_areas.includes(p) ? value.pain_areas.filter((x) => x !== p) : [...value.pain_areas, p] });
  return (
    <div className="space-y-5">
      {questions.map((q) => (
        <Field key={q.key} label={q.label} error={value[q.key] == null ? err(q.key) : undefined}>
          <YesNo name={q.label} value={value[q.key] ?? null} onChange={(v) => onChange({ ...value, [q.key]: v, ...(q.key === "health_joint" && !v ? { pain_areas: [] } : {}) })} />
        </Field>
      ))}

      {value.health_joint && (
        <Field label="Кадом ҷой дард мекунад?" error={err("pain_areas")} hint="Барои ин ҷойҳо машқҳои ивазкунанда дода мешаванд">
          <Choice<"knee" | "back" | "shoulder"> name="Дард" multiple columns={3} value={value.pain_areas} onChange={togglePain}
            options={(["knee", "back", "shoulder"] as const).map((p) => ({ value: p, label: PAIN_LABEL[p] }))} />
        </Field>
      )}

      <Field label="Дигар маҳдудиятҳо (ихтиёрӣ)" htmlFor="notes" error={err("health_notes")}>
        <Textarea id="notes" value={value.health_notes} maxLength={1000}
          placeholder="Масалан: дору мехӯрам ё ҷарроҳии зону доштам"
          onChange={(e) => onChange({ ...value, health_notes: e.target.value })} />
      </Field>

      {medical.length > 0 && (
        <section role="status" className="space-y-2 rounded-2xl bg-warn-soft p-4 text-sm text-warn-ink ring-1 ring-warn-line">
          <h3 className="flex items-center gap-2 text-base font-bold"><IconDoctor size={22} /> {DOCTOR_FIRST}</h3>
          <p>{DOCTOR_FIRST_TEXT}</p>
          {medical.includes("pregnant") && <p>{PREGNANT_TEXT}</p>}
          <p>Сабаб: <b>{medical.map((f) => MEDICAL_LABEL[f]).join(", ")}</b>. Вазн ва хӯрокро дар сайт навиштан мумкин аст, то онҳоро ба духтур нишон диҳед.</p>
        </section>
      )}
      {answered && medical.length === 0 && reasons.length > 0 && (
        <Alert tone="warn" title="Пеш аз оғоз бо духтур маслиҳат кунед">
          <p>Сабаб: {reasons.map((r) => RISK_LABEL[r]).join(", ")}.</p>
          <p className="mt-1">Барномаи шумо сабуктар мешавад: бе HIIT ва ҷаҳиш{value.health_joint ? ", барои ҷойҳои дардманд машқҳои ивазкунанда дода мешаванд" : ""}.</p>
        </Alert>
      )}
    </div>
  );
}
