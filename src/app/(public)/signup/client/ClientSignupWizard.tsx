"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Alert, Button, Card } from "@/components/ui";
import { ConsentBox } from "@/components/ConsentBox";
import { AccountSection, emptyAccount, type AccountState } from "@/components/client-form/AccountSection";
import {
  BodySection, HealthSection, PlaceSection, ScheduleSection,
  type BodyState, type City, type Errors, type Gym, type HealthState, type PlaceState, type ScheduleState,
} from "@/components/client-form/sections";
import { createClient } from "@/lib/supabase/client";
import { bmi } from "@/lib/health";
import {
  accountSchema, bodySchema, fieldErrors, healthSchema, placeSchema, scheduleSchema,
} from "@/lib/validation";
import { signupClient } from "@/app/actions/account";
import { useSignupMeta } from "@/components/Honeypot";
import type { ZodError } from "zod";
import { clearDraft, readDraft, writeDraft } from "@/components/client-form/draft";

const STEPS = ["Аккаунт", "Бадан ва мақсад", "Ҷои тренировка", "Ҷадвал", "Саломатӣ", "Розигӣ"];

const DRAFT_KEY = "vz-signup-client";
type Draft = {
  account: Omit<AccountState, "password" | "password2">; body: BodyState; place: PlaceState;
  schedule: ScheduleState; health: HealthState;
};

/** Қадам дар URL (?step=3): тугмаи «бозгашт»-и браузер ба қадами пешина мебарад */
function stepFromUrl(): number {
  const n = Number(new URLSearchParams(window.location.search).get("step"));
  return Number.isInteger(n) && n >= 1 && n <= 6 ? n - 1 : 0;
}

function prefixErrors(prefix: string, e: Errors): Errors {
  return Object.fromEntries(Object.entries(e).map(([k, v]) => [`${prefix}.${k}`, v]));
}

export function ClientSignupWizard({ cities, gyms }: { cities: City[]; gyms: Gym[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const spam = useSignupMeta();
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [account, setAccount] = useState<AccountState>(emptyAccount);
  const [body, setBody] = useState<BodyState>({ age: "", height_cm: "", start_weight: "", goal_weight: "" });
  const [place, setPlace] = useState<PlaceState>({
    city_id: null, train_location: null, gym_id: null, new_gym_name: "", gym_mode: "list", home_equipment: [],
  });
  const [schedule, setSchedule] = useState<ScheduleState>({ level: null, training_days: [], training_time: "18:00" });
  const [health, setHealth] = useState<HealthState>({
    health_heart: null, health_bp: null, health_diabetes: null, health_joint: null, pain_areas: [], health_notes: "",
  });
  const [consent, setConsent] = useState(false);
  const [restored, setRestored] = useState(false);
  const loaded = useRef(false);
  const sending = useRef(false);

  // Пас аз refresh: навиштаҳо (ғайр аз парол) ва қадам барқарор мешаванд
  useEffect(() => {
    const d = readDraft<Draft>(DRAFT_KEY);
    /* eslint-disable react-hooks/set-state-in-effect -- sessionStorage танҳо дар браузер аст */
    if (d) {
      setAccount({ ...emptyAccount, ...d.account });
      setBody(d.body); setPlace(d.place); setSchedule(d.schedule); setHealth(d.health);
      setRestored(true);
    }
    setStep(d ? stepFromUrl() : 0);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (!d && window.location.search.includes("step=")) window.history.replaceState(null, "", window.location.pathname);
    loaded.current = true;
    const onPop = () => { setErrors({}); setStep(stepFromUrl()); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    const { full_name, phone, phone2 } = account;
    writeDraft(DRAFT_KEY, { account: { full_name, phone, phone2 }, body, place, schedule, health } satisfies Draft);
  }, [account, body, place, schedule, health]);

  const placePayload = () => ({
    city_id: place.city_id ?? "", train_location: place.train_location ?? undefined,
    // Агар дар шаҳр зал набошад, майдони «номи зал» дар режими "list" ҳам нишон дода мешавад,
    // бинобар ин аз режим не, аз худи қиматҳо истифода мебарем.
    gym_id: place.gym_id,
    new_gym_name: place.gym_id ? undefined : place.new_gym_name.trim() || undefined,
    home_equipment: place.home_equipment,
  });
  const healthPayload = () => ({ ...health, health_heart: health.health_heart ?? undefined, health_bp: health.health_bp ?? undefined,
    health_diabetes: health.health_diabetes ?? undefined, health_joint: health.health_joint ?? undefined });

  /** Санҷиши қадами ҷорӣ дар браузер */
  function validateStep(i: number): boolean {
    const checks: [string, { success: boolean; error?: ZodError }][] = [];
    if (i === 0) checks.push(["account", accountSchema.safeParse(account)]);
    if (i === 1) checks.push(["body", bodySchema.safeParse(body)]);
    if (i === 2) checks.push(["place", placeSchema.safeParse(placePayload())]);
    if (i === 3) checks.push(["schedule", scheduleSchema.safeParse(schedule)]);
    if (i === 4) {
      const r = healthSchema.safeParse(healthPayload());
      checks.push(["health", r]);
    }
    const errs: Errors = {};
    for (const [prefix, r] of checks) if (!r.success && r.error) Object.assign(errs, prefixErrors(prefix, fieldErrors(r.error)));
    if (i === 4) {
      for (const k of ["health_heart", "health_bp", "health_diabetes", "health_joint"] as const) {
        if (health[k] === null) errs[`health.${k}`] = "Ҳа ё Не-ро интихоб кунед";
      }
    }
    if (i === 2 && !place.train_location) errs["place.train_location"] = "Ҷои тренировкаро интихоб кунед";
    if (i === 3 && !schedule.level) errs["schedule.level"] = "Сатҳро интихоб кунед";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function next() {
    setFormError(null);
    if (validateStep(step)) {
      setStep(step + 1);
      window.history.pushState(null, "", `?step=${step + 2}`);
      window.scrollTo({ top: 0 });
    }
  }

  function back() {
    setErrors({});
    if (stepFromUrl() === step && step > 0) window.history.back();
    else setStep(Math.max(0, step - 1));
  }

  function submit() {
    setFormError(null);
    if (!consent) {
      setErrors({ consent: "Барои сабти ном розигиро тасдиқ кунед" });
      return;
    }
    // Пароли барқароршуда нигоҳ дошта намешавад — пас аз refresh аз нав навиштан лозим
    if (!account.password) {
      setStep(0);
      window.history.replaceState(null, "", window.location.pathname);
      validateStep(0);
      return;
    }
    // Ду бор пахш кардан ду аккаунт намесозад
    if (sending.current) return;
    sending.current = true;
    startTransition(async () => {
      try {
        await send();
      } finally {
        sending.current = false;
      }
    });
  }

  async function send() {
    const res = await signupClient({
      account, body, place: placePayload(), schedule, health: healthPayload(), consent: true,
    } as Parameters<typeof signupClient>[0], spam.meta());
    if (!res.ok) {
      setFormError(res.error);
      if (res.fields) {
        setErrors(res.fields);
        const first = Object.keys(res.fields)[0] ?? "";
        const idx = ["account", "body", "place", "schedule", "health"].indexOf(first.split(".")[0]);
        if (idx >= 0) setStep(idx);
      }
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: res.data!.email, password: account.password });
    clearDraft(DRAFT_KEY);
    if (error) {
      router.push("/login?registered=1");
      return;
    }
    router.replace("/onboarding/telegram");
    // Layout (сарлавҳа, менюи поён) бояд корбари воридшударо бубинад
    router.refresh();
  }

  const age = Number(body.age) || null;
  const h = Number(body.height_cm.replace(",", ".")), w = Number(body.start_weight.replace(",", "."));
  const currentBmi = h && w ? bmi(w, h) : null;

  return (
    <div className="relative space-y-4">
      {spam.field}
      <div>
        <p className="text-sm font-semibold text-brand-ink">Қадами {step + 1} аз {STEPS.length}</p>
        <h1 className="text-2xl font-extrabold">{STEPS[step]}</h1>
        <div className="mt-3 flex gap-1" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span key={s} className={`h-1.5 flex-1 rounded-full transition-all duration-500 ease-premium ${i <= step ? "[background:var(--brand-grad)] shadow-[0_0_8px_rgb(22_163_74/0.5)]" : "bg-muted-strong"}`} />
          ))}
        </div>
      </div>

      {restored && step === 0 && !account.password && (
        <Alert tone="info">Навиштаҳои шумо барқарор шуданд. Барои бехатарӣ паролро боз нависед.</Alert>
      )}

      <Card>
        {step === 0 && <AccountSection value={account} onChange={setAccount} errors={errors} />}
        {step === 1 && <BodySection value={body} onChange={setBody} errors={errors} />}
        {step === 2 && <PlaceSection value={place} onChange={setPlace} errors={errors} cities={cities} gyms={gyms} />}
        {step === 3 && <ScheduleSection value={schedule} onChange={setSchedule} errors={errors} />}
        {step === 4 && <HealthSection value={health} onChange={setHealth} errors={errors} age={age} currentBmi={currentBmi} />}
        {step === 5 && <ConsentBox checked={consent} onChange={(v) => { setConsent(v); setErrors({}); }} error={errors.consent} />}
      </Card>

      {formError && <Alert tone="error">{formError}</Alert>}

      <div className="flex gap-3">
        {step > 0 && (
          <Button variant="secondary" className="w-auto shrink-0 whitespace-nowrap px-5" onClick={back} disabled={pending}>
            Ба қафо
          </Button>
        )}
        {step < STEPS.length - 1 ? (
          <Button onClick={next}>Давом</Button>
        ) : (
          <Button onClick={submit} disabled={pending}>{pending ? "Сабт шуда истодааст…" : "Сабти ном"}</Button>
        )}
      </div>

      <p className="text-center text-sm text-fg-muted">
        Аккаунт доред? <Link href="/login" prefetch className="tap font-semibold text-brand-ink underline">Ворид шавед</Link>
      </p>
    </div>
  );
}
