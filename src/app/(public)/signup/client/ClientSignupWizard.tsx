"use client";

import { homeEquipmentFor } from "@/lib/labels";
import { estimateGoal } from "@/lib/energy";
import { dec } from "@/lib/format";
import { medicalFlags } from "@/lib/safety";
import { activityDays } from "@/lib/training/week";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Alert, Button, Card } from "@/components/ui";
import { ConsentBox, PledgeBox, pledgeSigned } from "@/components/ConsentBox";
import { StepScale } from "@/components/StepScale";
import { AccountSection, emptyAccount, type AccountState } from "@/components/client-form/AccountSection";
import {
  BodySection, HealthSection, PlaceSection, ScheduleSection, healthQuestions,
  type BodyState, type City, type Errors, type Gym, type HealthState, type PlaceState, type ScheduleState,
} from "@/components/client-form/sections";
import { signIn, warmClient } from "@/lib/supabase/client";
import { bmi } from "@/lib/health";
import { NO_NET, ask } from "@/lib/net";
import { normalizePhone } from "@/lib/phone";
import { loadChecks, type Checks } from "@/lib/validation-lazy";
import { signupClient } from "@/app/actions/account";
import { useSignupMeta } from "@/components/Honeypot";
import type { ZodError } from "zod";
import { clearDraft, readDraft, writeDraft } from "@/components/client-form/draft";

const STEPS = ["Аккаунт", "Бадан ва мақсад", "Ҷои тренировка", "Ҷадвал", "Саломатӣ", "Аҳд ва розигӣ"];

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
  // қадами нав аз рост, қадами пешина аз чап меояд
  const [move, setMove] = useState<{ step: number; from?: "left" | "right" }>({ step: 0 });
  if (move.step !== step) setMove({ step, from: step > move.step ? "right" : "left" });
  const spam = useSignupMeta();
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [account, setAccount] = useState<AccountState>(emptyAccount);
  const [body, setBody] = useState<BodyState>({ sex: null, age: "", height_cm: "", start_weight: "", goal_weight: "" });
  const [place, setPlace] = useState<PlaceState>({
    city_id: null, train_location: null, gym_id: null, new_gym_name: "", gym_mode: "list", home_equipment: [],
  });
  const [schedule, setSchedule] = useState<ScheduleState>({ level: null, training_days: [], training_time: "18:00" });
  const [health, setHealth] = useState<HealthState>({
    health_heart: null, health_bp: null, health_diabetes: null, health_kidney: null, health_surgery: null, health_pregnant: null, health_joint: null,
    pain_areas: [], health_notes: "",
  });
  const [signed, setSigned] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  /** Имзо пахш шуд: саволи охирин «Шумо ҷиддӣ ҳастед?» */
  const [sure, setSure] = useState(false);
  const sureRef = useRef<HTMLHeadingElement>(null);
  const [restored, setRestored] = useState(false);
  const loaded = useRef(false);
  const sending = useRef(false);
  /** Қоидаҳои шакл: пас аз кушода шудани саҳифа бор мешаванд, то пахши «Давом» омодаанд */
  const [checks, setChecks] = useState<Checks | null>(null);
  useEffect(() => { loadChecks().then(setChecks).catch(() => { /* ҳангоми пахш боз кӯшиш мешавад */ }); }, []);

  // Пас аз refresh: навиштаҳо (ғайр аз парол) ва қадам барқарор мешаванд
  useEffect(() => {
    const d = readDraft<Draft>(DRAFT_KEY);
    /* eslint-disable react-hooks/set-state-in-effect -- sessionStorage танҳо дар браузер аст */
    if (d) {
      setAccount({ ...emptyAccount, ...d.account });
      setBody((b) => ({ ...b, ...d.body })); setPlace(d.place); setSchedule(d.schedule); setHealth((h) => ({ ...h, ...d.health }));
      setRestored(Boolean(d.account.full_name || d.account.phone));
    }
    setStep(d ? stepFromUrl() : 0);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (!d && window.location.search.includes("step=")) window.history.replaceState(null, "", window.location.pathname);
    loaded.current = true;
    const onPop = () => { setErrors({}); setSure(false); setStep(stepFromUrl()); };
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
    home_equipment: place.home_equipment.filter((e) => homeEquipmentFor(body.sex).includes(e)),
  });
  const healthPayload = () => ({ ...health, ...Object.fromEntries(healthQuestions(body.sex).map((q) => [q.key, health[q.key] ?? undefined])) });

  /** Санҷиши қадами ҷорӣ дар браузер */
  function validateStep(v: Checks, i: number): boolean {
    const [prefix, r]: [string, { success: boolean; error?: ZodError }] =
      i === 0 ? ["account", v.accountSchema.safeParse(account)]
      : i === 1 ? ["body", v.bodySchema.safeParse(body)]
      : i === 2 ? ["place", v.placeSchema.safeParse(placePayload())]
      : i === 3 ? ["schedule", v.scheduleSchema.safeParse(schedule)]
      : ["health", v.healthSchema.safeParse(healthPayload())];
    const errs: Errors = r.error ? prefixErrors(prefix, v.fieldErrors(r.error)) : {};
    if (i === 4) {
      for (const { key } of healthQuestions(body.sex)) if (health[key] == null) errs[`health.${key}`] = "Ҳа ё Не-ро интихоб кунед";
    }
    if (i === 2 && !place.train_location) errs["place.train_location"] = "Ҷои тренировкаро интихоб кунед";
    if (i === 3 && !schedule.level) errs["schedule.level"] = "Сатҳро интихоб кунед";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  const clearError = (key: string) => setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== key)));

  /** Қоидаҳо одатан аллакай бор шудаанд; агар не, тугма интизор мешавад */
  function withChecks(then: (v: Checks) => void) {
    setFormError(null);
    if (checks) return then(checks);
    startTransition(async () => {
      try {
        const v = await loadChecks();
        setChecks(v);
        then(v);
      } catch {
        setFormError(NO_NET);
      }
    });
  }

  const next = () => withChecks((v) => {
    if (validateStep(v, step)) {
      setStep(step + 1);
      window.history.pushState(null, "", `?step=${step + 2}`);
      window.scrollTo({ top: 0 });
    }
  });

  function back() {
    setErrors({});
    if (stepFromUrl() === step && step > 0) window.history.back();
    else setStep(Math.max(0, step - 1));
  }

  /** Роҳи худи мизоҷ бо рақам: чанд кило ва тақрибан чанд ҳафта */
  function road() {
    const r = checks?.bodySchema.safeParse(body);
    if (!r?.success) return null;
    const { sex, start_weight: startKg, goal_weight: goalKg, height_cm: heightCm, age: years } = r.data;
    const est = estimateGoal({ sex, startKg, goalKg, heightCm, age: years, trainingDays: activityDays(schedule.training_days, schedule.level === "beginner" ? 1 : 2) || null });
    return est && { kg: dec(startKg - goalKg), weeks: est.weeks };
  }
  const pledgeInfo = {
    name: account.full_name.trim(), days: schedule.training_days, time: schedule.training_time,
    doctor: medicalFlags(health).length > 0,
    road: road(),
  };

  /** Ҳамаи бандҳо қабул шудаанд? Агар не, бандро нишон медиҳем */
  function pledged(): boolean {
    const pledge = pledgeSigned(pledgeInfo, signed);
    if (pledge && consent) return true;
    setErrors({
      ...(pledge ? {} : { pledge: "Ҳар бандро хонед ва қайд кунед" }),
      ...(consent ? {} : { consent: "Барои сабти ном розигиро тасдиқ кунед" }),
    });
    // тугма дар поён аст: банди қабулнашударо ба пеши чашм меорем
    setTimeout(() => document.querySelector("[aria-invalid=true]")?.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
    return false;
  }

  function sign() {
    setFormError(null);
    if (!pledged()) return;
    warmClient();
    setSure(true);
    setTimeout(() => { sureRef.current?.focus({ preventScroll: true }); sureRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }, 50);
  }

  function submit() {
    setFormError(null);
    if (!pledged()) return setSure(false);
    // Пароли барқароршуда нигоҳ дошта намешавад — пас аз refresh аз нав навиштан лозим
    if (!account.password) {
      setSure(false);
      setStep(0);
      window.history.replaceState(null, "", window.location.pathname);
      withChecks((v) => { validateStep(v, 0); });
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
    const res = await ask(() => signupClient({
      account, body, place: placePayload(), schedule, health: healthPayload(), consent: true,
    } as Parameters<typeof signupClient>[0], spam.meta()));
    // «Рақам аллакай ҳаст»: шояд аккаунт сохта шуду ҷавобаш дар роҳ гум шуд. Парол мувофиқ бошад, ин ҳамон одам аст.
    const made = res.ok || !!res.fields?.["account.phone"];
    const ok = made && !(await signIn(normalizePhone(account.phone) ?? "", account.password));
    if (!res.ok && !ok) {
      setFormError(res.error);
      if (res.fields) {
        setErrors(res.fields);
        const first = Object.keys(res.fields)[0] ?? "";
        const idx = ["account", "body", "place", "schedule", "health"].indexOf(first.split(".")[0]);
        if (idx >= 0) { setSure(false); setStep(idx); }
      }
      return;
    }
    // аккаунт сохта шуд: агар худаш ворид нашуд, саҳифаи вуруд мекушояд
    clearDraft(DRAFT_KEY);
    if (!ok) {
      router.push("/login?registered=1");
      return;
    }
    router.replace("/onboarding/welcome");
    // Layout (сарлавҳа, менюи поён) бояд корбари воридшударо бубинад
    router.refresh();
  }

  const last = step === STEPS.length - 1;
  const age = Number(body.age) || null;
  const h = Number(body.height_cm.replace(",", ".")), w = Number(body.start_weight.replace(",", "."));
  const currentBmi = h && w ? bmi(w, h) : null;

  return (
    <div className="relative space-y-4">
      {spam.field}
      <div>
        <p className="on-sky text-sm font-semibold text-brand-ink">Қадами {step + 1} аз {STEPS.length}</p>
        <h1 key={step} className="page-title">{STEPS[step]}</h1>
        <StepScale steps={STEPS.length} at={step} />
      </div>

      {restored && step === 0 && !account.password && (
        <Alert tone="info">Навиштаҳои шумо барқарор шуданд. Барои бехатарӣ паролро боз нависед.</Alert>
      )}

      <div key={step} className="step-in" data-from={move.from}><Card>
        {step === 0 && <AccountSection value={account} onChange={setAccount} errors={errors} />}
        {step === 1 && <BodySection value={body} onChange={setBody} errors={errors} trainingDays={activityDays(schedule.training_days, schedule.level === "beginner" ? 1 : 2) || null} />}
        {step === 2 && <PlaceSection sex={body.sex} value={place} onChange={setPlace} errors={errors} cities={cities} gyms={gyms} />}
        {step === 3 && <ScheduleSection value={schedule} onChange={setSchedule} errors={errors} />}
        {step === 4 && <HealthSection value={health} onChange={setHealth} errors={errors} sex={body.sex} age={age} currentBmi={currentBmi} />}
        {step === 5 && (
          <div className="space-y-5">
            <PledgeBox info={pledgeInfo} signed={signed} onChange={setSigned} error={errors.pledge} />
            <div className="border-t border-line pt-5">
              <ConsentBox role="client" checked={consent} onChange={(v) => { setConsent(v); clearError("consent"); }} error={errors.consent} />
            </div>
          </div>
        )}
      </Card></div>

      {formError && <Alert tone="error">{formError}</Alert>}

      {last && sure ? (
        <section aria-labelledby="sure-h" className="pop-in space-y-3 rounded-2xl bg-elevated p-4 text-center ring-2 ring-brand">
          <h2 id="sure-h" ref={sureRef} tabIndex={-1} className="font-display text-xl font-bold outline-none">Шумо ҷиддӣ ҳастед?</h2>
          <p>{pledgeInfo.doctor ? "Ваъда медиҳед, ки аввал ба духтур меравед?" : "Ин ваъда ба худатон аст. Баъди он баҳона намемонад."}</p>
          <Button onClick={submit} disabled={pending}>{pending ? "Сабт шуда истодааст…" : "Ҳа, ҷиддӣ ҳастам"}</Button>
          <Button variant="secondary" onClick={() => setSure(false)} disabled={pending}>Не, боз фикр мекунам</Button>
        </section>
      ) : (
        <div className="flex gap-3">
          {step > 0 && (
            <Button variant="secondary" className="w-auto shrink-0 whitespace-nowrap px-5" onClick={back} disabled={pending}>
              Ба қафо
            </Button>
          )}
          {last ? <Button onClick={sign}>Имзо мекунам</Button> : <Button onClick={next} loading={pending}>Давом</Button>}
        </div>
      )}

      <p className="text-center text-sm text-fg-muted">
        Аккаунт доред? <Link href="/login" prefetch className="tap font-semibold text-brand-ink underline">Ворид шавед</Link>
      </p>
    </div>
  );
}
