"use client";
/**
 * Қисмҳои формаи мизоҷ: бадан, ҷои тренировка, ҷадвал ва саломатӣ.
 * Ҳам дар сабти ном ва ҳам дар таҳрири профил истифода мешаванд.
 */
import { Alert, Choice, Field, Input, Select, Textarea, YesNo } from "@/components/ui";
import {
  bmi, defaultDays, estimateGoal, goalTooLow, healthyWeight, riskReasons, round1,
  sessionMinutes, suggestedDayCount, type Level,
} from "@/lib/health";
import { EQUIPMENT_LABEL, HOME_EQUIPMENT, LEVEL_LABEL, PAIN_LABEL, RISK_LABEL, WEEKDAYS, formatDateTj } from "@/lib/labels";

export type City = { id: number; name: string };
export type Gym = { id: number; city_id: number; name: string };

export type BodyState = { age: string; height_cm: string; start_weight: string; goal_weight: string };
export type PlaceState = {
  city_id: number | null;
  train_location: "gym" | "home" | null;
  gym_id: number | null;
  new_gym_name: string;
  gym_mode: "list" | "new";
  home_equipment: ("dumbbell" | "band" | "pullup_bar")[];
};
export type ScheduleState = { level: Level | null; training_days: number[]; training_time: string };
export type HealthState = {
  health_heart: boolean | null; health_bp: boolean | null; health_diabetes: boolean | null; health_joint: boolean | null;
  pain_areas: ("knee" | "back" | "shoulder")[]; health_notes: string;
};
export type Errors = Record<string, string>;

const toNum = (s: string) => Number(String(s).replace(",", "."));

export function BodySection({ value, onChange, errors, prefix = "body", trainerPct }: {
  value: BodyState; onChange: (v: BodyState) => void; errors: Errors; prefix?: string; trainerPct?: number | null;
}) {
  const set = (k: keyof BodyState) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [k]: e.target.value });
  const h = toNum(value.height_cm), w = toNum(value.start_weight), g = toNum(value.goal_weight);
  const validH = h >= 140 && h <= 220, validW = w >= 40 && w <= 250, validG = g >= 40 && g <= 250;
  const currentBmi = validH && validW ? bmi(w, h) : null;
  const healthy = validH ? healthyWeight(h) : null;
  const tooLow = validH && validG && goalTooLow(g, h);
  const est = validH && validW && validG && g < w ? estimateGoal({ startKg: w, goalKg: g, heightCm: h, trainerPct }) : null;
  const err = (k: string) => errors[`${prefix}.${k}`];
  return (
    <div className="space-y-4">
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

      {currentBmi && <p className="text-sm text-fg-muted">BMI-и ҳозира: <b>{round1(currentBmi)}</b></p>}

      {tooLow && healthy && (
        <Alert tone="warn" title="Ин вазн барои қади шумо хеле кам аст">
          <p>Бо ин вазн BMI аз 20 камтар мешавад. Вазни солим барои қади {h} см: {healthy.min}–{healthy.max} кг.</p>
          <button type="button" className="mt-2 font-semibold text-warn-ink underline"
            onClick={() => onChange({ ...value, goal_weight: String(Math.max(healthy.suggested, healthy.min)) })}>
            {Math.max(healthy.suggested, healthy.min)} кг-ро ҳамчун мақсад интихоб кунед
          </button>
        </Alert>
      )}

      {est && !tooLow && (
        <Alert tone="success" title={`Тахминан то ${formatDateTj(est.date)}`}>
          Агар мақсади ҳафтаинаро иҷро кунед, ба {g} кг тақрибан дар {est.weeks} ҳафта мерасед.
          Ҳар ҳафта на зиёда аз 1% вазн — ин суръати бехатар аст.
        </Alert>
      )}
    </div>
  );
}

export function PlaceSection({ value, onChange, errors, cities, gyms, prefix = "place" }: {
  value: PlaceState; onChange: (v: PlaceState) => void; errors: Errors; cities: City[]; gyms: Gym[]; prefix?: string;
}) {
  const cityGyms = gyms.filter((g) => g.city_id === value.city_id);
  const err = (k: string) => errors[`${prefix}.${k}`];
  const toggleEq = (eq: (typeof HOME_EQUIPMENT)[number]) => {
    const has = value.home_equipment.includes(eq);
    onChange({ ...value, home_equipment: has ? value.home_equipment.filter((e) => e !== eq) : [...value.home_equipment, eq] });
  };
  return (
    <div className="space-y-5">
      <Field label="Шаҳр" htmlFor="city" error={err("city_id")}>
        <Select id="city" value={value.city_id ?? ""} invalid={!!err("city_id")}
          onChange={(e) => onChange({ ...value, city_id: e.target.value ? Number(e.target.value) : null, gym_id: null, gym_mode: "list", new_gym_name: "" })}>
          <option value="">— Интихоб кунед —</option>
          {cities.map((c) => <option key={c.id} value={c.id} data-xl="city">{c.name}</option>)}
        </Select>
      </Field>

      <Field label="Дар куҷо машқ мекунед?" error={err("train_location")}>
        <Choice name="Ҷои тренировка" value={value.train_location}
          onChange={(v) => onChange({ ...value, train_location: v })}
          options={[{ value: "gym", label: "🏋️ Дар зал" }, { value: "home", label: "🏠 Дар хона" }]} />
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
        <Field label="Дар хона чӣ доред?" hint="Якчандтоашро интихоб кардан мумкин. Агар ҳеҷ чиз надоред — машқҳо бо вазни бадан мешаванд.">
          <Choice<string> name="Асбобҳо" multiple columns={2}
            value={value.home_equipment.length ? value.home_equipment : ["none"]}
            onChange={(v) => (v === "none" ? onChange({ ...value, home_equipment: [] }) : toggleEq(v as (typeof HOME_EQUIPMENT)[number]))}
            options={[...HOME_EQUIPMENT.map((e) => ({ value: e as string, label: EQUIPMENT_LABEL[e] })), { value: "none", label: "Ҳеҷ чиз" }]} />
        </Field>
      )}
    </div>
  );
}

const TIMES = Array.from({ length: 37 }, (_, i) => {
  const m = 5 * 60 + i * 30; // 05:00 … 23:00
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

export function ScheduleSection({ value, onChange, errors, prefix = "schedule" }: {
  value: ScheduleState; onChange: (v: ScheduleState) => void; errors: Errors; prefix?: string;
}) {
  const need = value.level ? suggestedDayCount(value.level) : 0;
  const err = (k: string) => errors[`${prefix}.${k}`];
  const toggleDay = (d: number) => {
    const has = value.training_days.includes(d);
    if (has) onChange({ ...value, training_days: value.training_days.filter((x) => x !== d) });
    else if (value.training_days.length < need) onChange({ ...value, training_days: [...value.training_days, d].sort((a, b) => a - b) });
  };
  return (
    <div className="space-y-5">
      <Field label="Сатҳи шумо" error={err("level")}>
        <Choice<Level> name="Сатҳ" columns={1} value={value.level}
          onChange={(l) => onChange({ ...value, level: l, training_days: defaultDays(l) })}
          options={(["beginner", "intermediate", "advanced"] as Level[]).map((l) => ({
            value: l, label: LEVEL_LABEL[l],
            sub: `${suggestedDayCount(l)} рӯз дар ҳафта · ${sessionMinutes(l)} дақиқа`,
          }))} />
      </Field>

      {value.level && (
        <Field label={`Рӯзҳои тренировка — ${need} рӯзро интихоб кунед`} error={err("training_days")}
          hint={`Интихоб шуд: ${value.training_days.length} аз ${need}. Байни рӯзҳо истироҳат гузоштан беҳтар аст.`}>
          <Choice<number> name="Рӯзҳо" multiple columns={7} value={value.training_days} onChange={toggleDay}
            options={WEEKDAYS.map((d) => ({ value: d.n, label: d.short }))} />
        </Field>
      )}

      <Field label="Соати тренировка" htmlFor="time" error={err("training_time")} hint="Ёдраскунӣ 30 дақиқа пеш аз он меояд">
        <Select id="time" value={value.training_time} onChange={(e) => onChange({ ...value, training_time: e.target.value })}>
          {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
        </Select>
      </Field>
    </div>
  );
}

const QUESTIONS: { key: "health_heart" | "health_bp" | "health_diabetes" | "health_joint"; label: string }[] = [
  { key: "health_heart", label: "Мушкили дил доред?" },
  { key: "health_bp", label: "Фишори баланди хун доред?" },
  { key: "health_diabetes", label: "Диабет (қанд) доред?" },
  { key: "health_joint", label: "Ҷароҳат ё дарди буғум, зону, китф ё камар доред?" },
];

export function HealthSection({ value, onChange, errors, age, currentBmi, prefix = "health" }: {
  value: HealthState; onChange: (v: HealthState) => void; errors: Errors; age: number | null; currentBmi: number | null; prefix?: string;
}) {
  const err = (k: string) => errors[`${prefix}.${k}`];
  const answered = QUESTIONS.every((q) => value[q.key] !== null);
  const reasons = riskReasons({
    age: age ?? 0, bmi: currentBmi ?? 0,
    heart: !!value.health_heart, bp: !!value.health_bp, diabetes: !!value.health_diabetes, joint: !!value.health_joint,
  });
  const togglePain = (p: "knee" | "back" | "shoulder") =>
    onChange({ ...value, pain_areas: value.pain_areas.includes(p) ? value.pain_areas.filter((x) => x !== p) : [...value.pain_areas, p] });
  return (
    <div className="space-y-5">
      {QUESTIONS.map((q) => (
        <Field key={q.key} label={q.label} error={err(q.key)}>
          <YesNo name={q.label} value={value[q.key]} onChange={(v) => onChange({ ...value, [q.key]: v, ...(q.key === "health_joint" && !v ? { pain_areas: [] } : {}) })} />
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
          placeholder="Масалан: ҷарроҳии зону дар соли гузашта"
          onChange={(e) => onChange({ ...value, health_notes: e.target.value })} />
      </Field>

      {answered && reasons.length > 0 && (
        <Alert tone="warn" title="Пеш аз оғоз бо духтур маслиҳат кунед">
          <p>Сабаб: {reasons.map((r) => RISK_LABEL[r]).join(", ")}.</p>
          <p className="mt-1">Барномаи шумо сабуктар мешавад: бе HIIT ва ҷаҳиш{value.health_joint ? ", барои ҷойҳои дардманд машқҳои ивазкунанда дода мешаванд" : ""}.</p>
        </Alert>
      )}
    </div>
  );
}
