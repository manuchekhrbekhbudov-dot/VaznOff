"use client";

import { useState, useTransition } from "react";
import type { ZodError } from "zod";
import { Alert, Button, Field, Input, PhoneInput, Select, Textarea } from "@/components/ui";
import {
  BodySection, HealthSection, PlaceSection, ScheduleSection,
  type BodyState, type City, type Errors, type Gym, type HealthState, type PlaceState, type ScheduleState,
} from "@/components/client-form/sections";
import { bodySchema, fieldErrors, healthSchema, placeSchema, scheduleSchema } from "@/lib/validation";
import { bmi } from "@/lib/health";
import { WEEKDAYS } from "@/lib/labels";
import { createClient } from "@/lib/supabase/client";
import { phoneToLoginEmail } from "@/lib/phone";
import type { ActionResult } from "@/app/actions/account";
import { changePhone, deleteAccount } from "@/app/actions/account";
import { updateClientProfile, updatePersonal, updateTrainerProfile } from "@/app/actions/profile";
import { PasswordInput } from "@/components/PasswordInput";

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
  body: BodyState; place: PlaceState; schedule: ScheduleState; health: HealthState; weigh_day: number; trainerPct: number | null;
};

function prefixed(prefix: string, e: Errors): Errors {
  return Object.fromEntries(Object.entries(e).map(([k, v]) => [`${prefix}.${k}`, v]));
}

export function ClientProfileForm({ initial, cities, gyms }: { initial: ClientInitial; cities: City[]; gyms: Gym[] }) {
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
    home_equipment: place.home_equipment,
  };
  const healthPayload = {
    ...health, health_heart: health.health_heart ?? undefined, health_bp: health.health_bp ?? undefined,
    health_diabetes: health.health_diabetes ?? undefined, health_joint: health.health_joint ?? undefined,
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const checks: [string, { success: boolean; error?: ZodError }][] = [
      ["body", bodySchema.safeParse(body)], ["place", placeSchema.safeParse(placePayload)],
      ["schedule", scheduleSchema.safeParse(schedule)], ["health", healthSchema.safeParse(healthPayload)],
    ];
    const errs: Errors = {};
    for (const [p, r] of checks) if (!r.success && r.error) Object.assign(errs, prefixed(p, fieldErrors(r.error)));
    if (Object.keys(errs).length) {
      a.setErrors(errs);
      a.setMsg({ ok: false, text: "Хатоҳоро дар боло ислоҳ кунед" });
      return;
    }
    a.run(() => updateClientProfile({ body, place: placePayload, schedule, health: healthPayload, weigh_day: weighDay } as Parameters<typeof updateClientProfile>[0]));
  }

  const age = Number(body.age) || null;
  const h = Number(body.height_cm.replace(",", ".")), w = Number(body.start_weight.replace(",", "."));
  const currentBmi = h && w ? bmi(w, h) : null;

  return (
    <form className="space-y-6" noValidate onSubmit={submit}>
      <section className="space-y-4">
        <h3 className="font-bold">Бадан ва мақсад</h3>
        <BodySection value={body} onChange={setBody} errors={a.errors} trainerPct={initial.trainerPct} />
      </section>
      <section className="space-y-4 border-t border-line pt-4">
        <h3 className="font-bold">Ҷои тренировка</h3>
        <PlaceSection value={place} onChange={setPlace} errors={a.errors} cities={cities} gyms={gyms} />
      </section>
      <section className="space-y-4 border-t border-line pt-4">
        <h3 className="font-bold">Ҷадвал</h3>
        <ScheduleSection value={schedule} onChange={setSchedule} errors={a.errors} />
        {levelChanged && <Alert tone="warn">Агар сатҳро иваз кунед, барнома аз марҳилаи аввали сатҳи нав оғоз мешавад.</Alert>}
        <Field label="Рӯзи вазнкашии ҳафтаина" htmlFor="pf-weigh">
          <Select id="pf-weigh" value={weighDay} onChange={(e) => setWeighDay(Number(e.target.value))}>
            {WEEKDAYS.map((d) => <option key={d.n} value={d.n}>{d.long}</option>)}
          </Select>
        </Field>
      </section>
      <section className="space-y-4 border-t border-line pt-4">
        <h3 className="font-bold">Саломатӣ</h3>
        <HealthSection value={health} onChange={setHealth} errors={a.errors} age={age} currentBmi={currentBmi} />
      </section>
      <Result msg={a.msg} />
      <Button type="submit" disabled={a.pending}>Нигоҳ доштан</Button>
    </form>
  );
}

/* ---------- Профили тренер ---------- */
export function TrainerProfileForm({ initial, cities, gyms }: {
  initial: { city_id: number | null; gym_id: number | null; experience_years: number; bio: string };
  cities: City[]; gyms: Gym[];
}) {
  const [cityId, setCityId] = useState(initial.city_id);
  const [gymId, setGymId] = useState(initial.gym_id);
  const [newGym, setNewGym] = useState("");
  const [exp, setExp] = useState(String(initial.experience_years));
  const [bio, setBio] = useState(initial.bio);
  const a = useAction();
  const cityGyms = gyms.filter((g) => g.city_id === cityId);
  return (
    <form className="space-y-4" noValidate onSubmit={(e) => {
      e.preventDefault();
      a.run(() => updateTrainerProfile({
        city_id: cityId ?? 0, gym_id: gymId, new_gym_name: gymId ? undefined : newGym || undefined,
        experience_years: exp.trim() === "" ? NaN : Number(exp), bio,
      }));
    }}>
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
      const sb = createClient();
      const { error: e1 } = await sb.auth.signInWithPassword({ email: phoneToLoginEmail(phone), password: current });
      if (e1) return setMsg({ ok: false, text: e1.status === 429 ? "Кӯшиши зиёд. Каме баъд боз кӯшиш кунед." : "Пароли ҳозира нодуруст аст" });
      const { error: e2 } = await sb.auth.updateUser({ password: pw });
      if (e2) return setMsg({ ok: false, text: e2.code === "same_password" ? "Пароли нав бояд аз пароли ҳозира фарқ кунад" : "Парол иваз нашуд. Боз кӯшиш кунед." });
      setCurrent(""); setPw(""); setPw2("");
      setMsg({ ok: true, text: "Парол иваз шуд" });
    });
  }
  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      <Field label="Пароли ҳозира" htmlFor="pw-cur">
        <PasswordInput id="pw-cur" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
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
