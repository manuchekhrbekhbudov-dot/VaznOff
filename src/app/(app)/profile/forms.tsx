"use client";

import { activityDays } from "@/lib/training/week";
import { useState, useTransition, type ReactNode } from "react";
import { Alert, Button, Choice, Field, Input, PhoneInput, Select, Textarea } from "@/components/ui";
import {
  BodySection, HealthSection, PlaceSection, ScheduleSection, healthQuestions,
  type BodyState, type City, type Errors, type Gym, type HealthState, type PlaceState, type ScheduleState,
} from "@/components/client-form/sections";
import { NO_NET } from "@/lib/net";
import { loadChecks } from "@/lib/validation-lazy";
import { bmi, type Sex } from "@/lib/health";
import { LEVEL_LABEL, LOCATION_LABEL, WEEKDAYS, homeEquipmentFor } from "@/lib/labels";
import { medicalFlags, MEDICAL_LABEL } from "@/lib/safety";
import { dec } from "@/lib/format";
import { createClient, noAnswer, warmClient } from "@/lib/supabase/client";
import { phoneToLoginEmail } from "@/lib/phone";
import type { ActionResult } from "@/app/actions/account";
import { changePhone, deleteAccount } from "@/app/actions/account";
import { updateClientProfile, updatePersonal, updateTrainerProfile } from "@/app/actions/profile";
import { PasswordInput } from "@/components/PasswordInput";
import { Fold } from "@/components/Fold";
import { IconCalendar, IconHeart, IconHome, IconScale } from "@/components/icons";

type Msg = { ok: boolean; text: string } | null;

function useAction() {
  const [msg, setMsg] = useState<Msg>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<ActionResult | void>, onOk?: () => void) => {
    setMsg(null);
    startTransition(async () => {
      const r = await fn();
      if (!r) return;
      if (r.ok) { setErrors({}); setMsg({ ok: true, text: r.message ?? "Нигоҳ дошта шуд" }); onOk?.(); }
      else { setErrors(r.fields ?? {}); setMsg({ ok: false, text: r.error }); }
    });
  };
  return { msg, setMsg, errors, setErrors, pending, run };
}

function Result({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return <Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert>;
}

/* ---------- Маълумоти шахсӣ ---------- */
export function PersonalForm({ fullName, phone2 }: { fullName: string; phone2: string }) {
  const [name, setName] = useState(fullName);
  const [p2, setP2] = useState(phone2);
  const a = useAction();
  return (
    <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); a.run(() => updatePersonal({ full_name: name, phone2: p2 })); }}>
      <Field label="Ном ва насаб" htmlFor="pf-name" error={a.errors.full_name}>
        <Input id="pf-name" value={name} onChange={(e) => setName(e.target.value)} invalid={!!a.errors.full_name} autoComplete="name" placeholder="Номи худро нависед" />
      </Field>
      <Field label="Рақами дуюм (ихтиёрӣ)" htmlFor="pf-p2" error={a.errors.phone2}>
        <PhoneInput id="pf-p2" value={p2} onChange={(e) => setP2(e.target.value)} invalid={!!a.errors.phone2} />
      </Field>
      <Result msg={a.msg} />
      <Button type="submit" disabled={a.pending}>Нигоҳ доштан</Button>
    </form>
  );
}

/* ---------- Профили мизоҷ ---------- */
export type ClientInitial = {
  body: BodyState; place: PlaceState; schedule: ScheduleState; health: HealthState; weigh_day: number; trainerPct: number | null; stage: number;
};

function prefixed(prefix: string, e: Errors): Errors {
  return Object.fromEntries(Object.entries(e).map(([k, v]) => [`${prefix}.${k}`, v]));
}

type Part = "body" | "place" | "schedule" | "health";

/** Чор қисми анкета. Ҳар кадомаш алоҳида кушода мешавад, вале «Нигоҳ доштан» ҳамаашро месанҷад ва нигоҳ медорад. */
export function ClientProfileForm({ initial, cities, gyms }: { initial: ClientInitial; cities: City[]; gyms: Gym[] }) {
  const [open, setOpen] = useState<Part | null>(null);
  const [body, setBody] = useState(initial.body);
  const [place, setPlace] = useState(initial.place);
  const [schedule, setSchedule] = useState(initial.schedule);
  const [health, setHealth] = useState(initial.health);
  const [weighDay, setWeighDay] = useState(initial.weigh_day);
  const a = useAction();
  const levelChanged = schedule.level !== initial.schedule.level;

  const placePayload = {
    city_id: place.city_id ?? "", train_location: place.train_location ?? undefined,
    // Агар дар шаҳр зал набошад, майдони «номи зал» дар режими "list" ҳам нишон дода мешавад,
    // бинобар ин аз режим не, аз худи қиматҳо истифода мебарем.
    gym_id: place.gym_id,
    new_gym_name: place.gym_id ? undefined : place.new_gym_name.trim() || undefined,
    home_equipment: place.home_equipment.filter((e) => homeEquipmentFor(body.sex).includes(e)),
  };
  const healthPayload = { ...health, ...Object.fromEntries(healthQuestions(body.sex).map((q) => [q.key, health[q.key] ?? undefined])) };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    a.run(async () => {
      const v = await loadChecks().catch(() => null);
      if (!v) return { ok: false, error: NO_NET };
      const errs: Errors = {};
      if (body.sex === "female" && health.health_pregnant == null) errs["health.health_pregnant"] = "Ҳа ё Не-ро интихоб кунед";
      for (const [p, r] of [
        ["body", v.bodySchema.safeParse(body)], ["place", v.placeSchema.safeParse(placePayload)],
        ["schedule", v.scheduleSchema.safeParse(schedule)], ["health", v.healthSchema.safeParse(healthPayload)],
      ] as const) if (r.error) Object.assign(errs, prefixed(p, v.fieldErrors(r.error)));
      if (Object.keys(errs).length) {
        setOpen(Object.keys(errs)[0].split(".")[0] as Part);
        return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: errs };
      }
      return updateClientProfile({ body, place: placePayload, schedule, health: healthPayload, weigh_day: weighDay } as Parameters<typeof updateClientProfile>[0]);
    });
  }

  const age = Number(body.age) || null;
  const h = Number(body.height_cm.replace(",", ".")), w = Number(body.start_weight.replace(",", "."));
  const currentBmi = h && w ? bmi(w, h) : null;

  const flags = medicalFlags({ ...health, health_pregnant: body.sex === "female" && health.health_pregnant });
  const parts: { id: Part; icon: ReactNode; title: string; sub: ReactNode; form: ReactNode }[] = [
    {
      id: "body", icon: <IconScale />, title: "Бадан ва мақсад",
      sub: <span translate="no">{dec(Number(initial.body.start_weight))} → {dec(Number(initial.body.goal_weight))} кг</span>,
      form: <BodySection value={body} onChange={setBody} errors={a.errors} trainerPct={initial.trainerPct} trainingDays={activityDays(schedule.training_days, initial.stage)} />,
    },
    {
      id: "place", icon: <IconHome />, title: "Ҷои тренировка",
      sub: initial.place.train_location ? LOCATION_LABEL[initial.place.train_location] : null,
      form: <PlaceSection sex={body.sex} value={place} onChange={setPlace} errors={a.errors} cities={cities} gyms={gyms} />,
    },
    {
      id: "schedule", icon: <IconCalendar />, title: "Ҷадвал ва сатҳ",
      sub: <>{initial.schedule.level && <span>{LEVEL_LABEL[initial.schedule.level]}</span>}, {WEEKDAYS.filter((d) => initial.schedule.training_days.includes(d.n)).map((d) => <span key={d.n}>{d.short} </span>)}</>,
      form: (
        <div className="space-y-4">
          <ScheduleSection value={schedule} onChange={setSchedule} errors={a.errors} stage={levelChanged ? null : initial.stage} />
          {levelChanged && <Alert tone="warn">Агар сатҳро иваз кунед, барнома аз марҳилаи аввали сатҳи нав оғоз мешавад.</Alert>}
          <Field label="Рӯзи вазнкашии ҳафтаина" htmlFor="pf-weigh">
            <Select id="pf-weigh" value={weighDay} onChange={(e) => setWeighDay(Number(e.target.value))}>
              {WEEKDAYS.map((d) => <option key={d.n} value={d.n}>{d.long}</option>)}
            </Select>
          </Field>
        </div>
      ),
    },
    {
      id: "health", icon: <IconHeart />, title: "Саломатӣ",
      sub: flags.length ? <>{flags.map((f, i) => <span key={f}>{i > 0 && ", "}<span>{MEDICAL_LABEL[f]}</span></span>)}</> : "Ҷавобҳои шумо",
      form: <HealthSection value={health} onChange={setHealth} errors={a.errors} sex={body.sex} age={age} currentBmi={currentBmi} />,
    },
  ];

  return (
    <form noValidate onSubmit={submit} className="card divide-y divide-line overflow-hidden">
      {parts.map((x) => (
        <Fold key={x.id} id={x.id} icon={x.icon} title={x.title} sub={x.sub} open={open === x.id} onToggle={() => { loadChecks().catch(() => { /* ҳангоми «Нигоҳ доштан» боз кӯшиш мешавад */ }); a.setMsg(null); setOpen(open === x.id ? null : x.id); }}>
          <div className="space-y-4">
            {x.form}
            <Result msg={a.msg} />
            <Button type="submit" disabled={a.pending}>Нигоҳ доштан</Button>
          </div>
        </Fold>
      ))}
    </form>
  );
}

/* ---------- Профили тренер ---------- */
export function TrainerProfileForm({ initial, cities, gyms }: {
  initial: { city_id: number | null; gym_id: number | null; experience_years: number; bio: string; sex: Sex | null };
  cities: City[]; gyms: Gym[];
}) {
  const [cityId, setCityId] = useState(initial.city_id);
  const [gymId, setGymId] = useState(initial.gym_id);
  const [newGym, setNewGym] = useState("");
  const [exp, setExp] = useState(String(initial.experience_years));
  const [bio, setBio] = useState(initial.bio);
  const [sex, setSex] = useState(initial.sex);
  const a = useAction();
  const cityGyms = gyms.filter((g) => g.city_id === cityId);
  return (
    <form className="space-y-4" noValidate onSubmit={(e) => {
      e.preventDefault();
      a.run(() => updateTrainerProfile({
        city_id: cityId ?? 0, gym_id: gymId, new_gym_name: gymId ? undefined : newGym || undefined,
        experience_years: exp.trim() === "" ? NaN : Number(exp), bio, sex: sex as Sex,
      }));
    }}>
      <Field label="Шумо кистед?" error={sex ? undefined : a.errors.sex} hint="Баъзе занон танҳо бо тренери зан машқ мекунанд">
        <Choice<Sex> name="Ҷинс" value={sex} onChange={setSex}
          options={[{ value: "male", label: "Мард" }, { value: "female", label: "Зан" }]} />
      </Field>
      <Field label="Шаҳр" htmlFor="tp-city" error={a.errors.city_id}>
        <Select id="tp-city" value={cityId ?? ""} invalid={!!a.errors.city_id}
          onChange={(e) => { setCityId(e.target.value ? Number(e.target.value) : null); setGymId(null); }}>
          <option value="">— Интихоб кунед —</option>
          {cities.map((c) => <option key={c.id} value={c.id} data-xl="city">{c.name}</option>)}
        </Select>
      </Field>
      {cityId && cityGyms.length > 0 && (
        <Field label="Зал" htmlFor="tp-gym">
          <Select id="tp-gym" value={gymId ?? ""} onChange={(e) => setGymId(e.target.value ? Number(e.target.value) : null)}>
            <option value="">— Зали ман дар рӯйхат нест —</option>
            {cityGyms.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
        </Field>
      )}
      {cityId && !gymId && (
        <Field label="Номи зал (ихтиёрӣ)" htmlFor="tp-newgym">
          <Input id="tp-newgym" value={newGym} onChange={(e) => setNewGym(e.target.value)} />
        </Field>
      )}
      <Field label="Таҷриба (сол)" htmlFor="tp-exp" error={a.errors.experience_years}>
        <Input id="tp-exp" inputMode="numeric" value={exp} onChange={(e) => setExp(e.target.value)} invalid={!!a.errors.experience_years} />
      </Field>
      <Field label="Дар бораи худ" htmlFor="tp-bio" error={a.errors.bio}>
        <Textarea id="tp-bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={1000} />
      </Field>
      <Result msg={a.msg} />
      <Button type="submit" disabled={a.pending}>Нигоҳ доштан</Button>
    </form>
  );
}

/* ---------- Иваз кардани парол ---------- */
export function PasswordForm({ phone }: { phone: string }) {
  const [current, setCurrent] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, startTransition] = useTransition();
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (pw.length < 8) return setMsg({ ok: false, text: "Пароли нав бояд камаш 8 аломат бошад" });
    if (pw !== pw2) return setMsg({ ok: false, text: "Паролҳо мувофиқ нестанд" });
    startTransition(async () => {
      const sb = await createClient().catch(() => null);
      if (!sb) return setMsg({ ok: false, text: NO_NET });
      const { error: e1 } = await sb.auth.signInWithPassword({ email: phoneToLoginEmail(phone), password: current });
      if (e1) return setMsg({ ok: false, text: noAnswer(e1) ? NO_NET : e1.status === 429 ? "Кӯшиши зиёд. Каме баъд боз кӯшиш кунед." : "Пароли ҳозира нодуруст аст" });
      const { error: e2 } = await sb.auth.updateUser({ password: pw });
      if (e2) return setMsg({ ok: false, text: e2.code === "same_password" ? "Пароли нав бояд аз пароли ҳозира фарқ кунад" : "Парол иваз нашуд. Боз кӯшиш кунед." });
      setCurrent(""); setPw(""); setPw2("");
      setMsg({ ok: true, text: "Парол иваз шуд" });
    });
  }
  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      <Field label="Пароли ҳозира" htmlFor="pw-cur">
        <PasswordInput id="pw-cur" autoComplete="current-password" value={current} onChange={(e) => { warmClient(); setCurrent(e.target.value); }} />
      </Field>
      <Field label="Пароли нав" htmlFor="pw-new" hint="Камаш 8 аломат">
        <PasswordInput id="pw-new" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
      </Field>
      <Field label="Пароли навро такрор кунед" htmlFor="pw-new2">
        <PasswordInput id="pw-new2" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
      </Field>
      <Result msg={msg} />
      <Button type="submit" variant="secondary" disabled={pending}>Иваз кардани парол</Button>
    </form>
  );
}

/* ---------- Иваз кардани рақам ---------- */
export function PhoneForm() {
  const [phone, setPhone] = useState("");
  const [pw, setPw] = useState("");
  const a = useAction();
  return (
    <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); a.run(() => changePhone(phone, pw), () => setPw("")); }}>
      <Field label="Рақами нав" htmlFor="ph-new">
        <PhoneInput id="ph-new" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      <Field label="Парол барои тасдиқ" htmlFor="ph-pw">
        <PasswordInput id="ph-pw" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
      </Field>
      <Result msg={a.msg} />
      <Button type="submit" variant="secondary" disabled={a.pending}>Иваз кардани рақам</Button>
    </form>
  );
}

/* ---------- Нест кардани аккаунт ---------- */
export function DeleteAccountForm() {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const a = useAction();
  if (!open) return <Button variant="danger" onClick={() => setOpen(true)}>Нест кардани аккаунт</Button>;
  return (
    <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); a.run(() => deleteAccount(pw)); }}>
      <Alert tone="error" title="Диққат! Ин амалро баргардондан мумкин нест">
        Ҳамаи маълумоти шумо — вазн, андозаҳо, хӯрокҳо, аксҳо ва паёмҳо — пурра нест карда мешаванд.
      </Alert>
      <Field label="Барои тасдиқ паролро ворид кунед" htmlFor="del-pw">
        <PasswordInput id="del-pw" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
      </Field>
      <Result msg={a.msg} />
      <div className="flex gap-2">
        <Button type="submit" variant="danger" disabled={a.pending || !pw}>Ҳа, нест кунед</Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Бекор</Button>
      </div>
    </form>
  );
}
