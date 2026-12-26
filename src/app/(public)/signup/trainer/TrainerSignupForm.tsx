"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Alert, Button, Card, Choice, Field, Input, Select, Textarea } from "@/components/ui";
import { ConsentBox } from "@/components/ConsentBox";
import { AccountSection, emptyAccount, type AccountState } from "@/components/client-form/AccountSection";
import type { City, Errors, Gym } from "@/components/client-form/sections";
import { signIn, warmClient } from "@/lib/supabase/client";
import { ask } from "@/lib/net";
import { normalizePhone } from "@/lib/phone";
import type { Sex } from "@/lib/health";
import { signupTrainer } from "@/app/actions/account";
import { useSignupMeta } from "@/components/Honeypot";
import { clearDraft, readDraft, writeDraft } from "@/components/client-form/draft";

const DRAFT_KEY = "vz-signup-trainer";
type Draft = { full_name: string; phone: string; phone2: string; cityId: number | null; gymId: number | null; newGym: string; experience: string; bio: string; sex?: Sex | null };

export function TrainerSignupForm({ cities, gyms }: { cities: City[]; gyms: Gym[] }) {
  const router = useRouter();
  const [account, setAccount] = useState<AccountState>(emptyAccount);
  const [cityId, setCityId] = useState<number | null>(null);
  const [gymId, setGymId] = useState<number | null>(null);
  const [newGym, setNewGym] = useState("");
  const [experience, setExperience] = useState("");
  const [bio, setBio] = useState("");
  const [sex, setSex] = useState<Sex | null>(null);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const cityGyms = gyms.filter((g) => g.city_id === cityId);
  const spam = useSignupMeta();
  const loaded = useRef(false);
  const sending = useRef(false);
  const [restored, setRestored] = useState(false);

  // Пас аз refresh навиштаҳо (ғайр аз парол) барқарор мешаванд
  useEffect(() => {
    const d = readDraft<Draft>(DRAFT_KEY);
    if (d) {
      /* eslint-disable react-hooks/set-state-in-effect -- sessionStorage танҳо дар браузер аст */
      setAccount({ ...emptyAccount, full_name: d.full_name, phone: d.phone, phone2: d.phone2 });
      setCityId(d.cityId); setGymId(d.gymId); setNewGym(d.newGym); setExperience(d.experience); setBio(d.bio); setSex(d.sex ?? null);
      setRestored(Boolean(d.full_name || d.phone || d.bio));
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    const { full_name, phone, phone2 } = account;
    writeDraft(DRAFT_KEY, { full_name, phone, phone2, cityId, gymId, newGym, experience, bio, sex } satisfies Draft);
  }, [account, cityId, gymId, newGym, experience, bio, sex]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    // Ду бор пахш кардан ду аккаунт намесозад
    if (sending.current) return;
    sending.current = true;
    warmClient();
    startTransition(async () => {
      try {
        const res = await ask(() => signupTrainer({
          account, city_id: cityId ?? "", gym_id: gymId, new_gym_name: gymId ? undefined : newGym || undefined,
          sex: sex as Sex, experience_years: experience, bio, consent: consent as true,
        }, spam.meta()));
        // «Рақам аллакай ҳаст»: шояд аккаунт сохта шуду ҷавобаш дар роҳ гум шуд. Парол мувофиқ бошад, ин ҳамон одам аст.
        const made = res.ok || !!res.fields?.["account.phone"];
        const ok = made && !(await signIn(normalizePhone(account.phone) ?? "", account.password));
        if (!res.ok && !ok) {
          setFormError(res.error);
          setErrors(res.fields ?? {});
          return;
        }
        clearDraft(DRAFT_KEY);
        // аккаунт сохта шуд: агар худаш ворид нашуд, саҳифаи вуруд мекушояд
        router.replace(ok ? "/onboarding/welcome" : "/login?registered=1");
        router.refresh();
      } finally {
        sending.current = false;
      }
    });
  }

  return (
    <form onSubmit={submit} className="relative space-y-4" noValidate>
      {spam.field}
      <div>
        <h1 className="page-title">Сабти номи тренер</h1>
        <p className="mt-2 text-fg-muted">Баъди сабти ном гурӯҳ кушоед ва рамзи онро ба мизоҷон диҳед.</p>
      </div>
      {restored && !account.password && <Alert tone="info">Навиштаҳои шумо барқарор шуданд. Барои бехатарӣ паролро боз нависед.</Alert>}
      <Card><AccountSection value={account} onChange={setAccount} errors={errors} /></Card>
      <Card className="space-y-4">
        <Field label="Шумо кистед?" error={sex ? undefined : errors.sex} hint="Баъзе занон танҳо бо тренери зан машқ мекунанд">
          <Choice<Sex> name="Ҷинс" value={sex} onChange={setSex}
            options={[{ value: "male", label: "Мард" }, { value: "female", label: "Зан" }]} />
        </Field>
        <Field label="Шаҳр" htmlFor="city" error={errors.city_id}>
          <Select id="city" value={cityId ?? ""} invalid={!!errors.city_id}
            onChange={(e) => { setCityId(e.target.value ? Number(e.target.value) : null); setGymId(null); }}>
            <option value="">— Интихоб кунед —</option>
            {cities.map((c) => <option key={c.id} value={c.id} data-xl="city">{c.name}</option>)}
          </Select>
        </Field>
        {cityId && cityGyms.length > 0 && (
          <Field label="Зал" htmlFor="gym">
            <Select id="gym" value={gymId ?? ""} onChange={(e) => setGymId(e.target.value ? Number(e.target.value) : null)}>
              <option value="">— Зали ман дар рӯйхат нест —</option>
              {cityGyms.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </Select>
          </Field>
        )}
        {cityId && !gymId && (
          <Field label="Номи зал (ихтиёрӣ)" htmlFor="newgym" hint="Агар дар зал кор кунед">
            <Input id="newgym" value={newGym} onChange={(e) => setNewGym(e.target.value)} />
          </Field>
        )}
        <Field label="Таҷриба (сол)" htmlFor="exp" error={errors.experience_years}>
          <Input id="exp" inputMode="numeric" value={experience} onChange={(e) => setExperience(e.target.value)}
            invalid={!!errors.experience_years} placeholder="Масалан: 5" />
        </Field>
        <Field label="Дар бораи худ (ихтиёрӣ)" htmlFor="bio" error={errors.bio}>
          <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={1000}
            placeholder="Масалан: тренери фитнес, мутахассиси кам кардани вазн" />
        </Field>
      </Card>
      <Card><ConsentBox role="trainer" checked={consent} onChange={setConsent} error={errors.consent} /></Card>
      {formError && <Alert tone="error">{formError}</Alert>}
      <Button type="submit" disabled={pending}>{pending ? "Сабт шуда истодааст…" : "Сабти ном"}</Button>
      <p className="text-center text-sm text-fg-muted">
        Аккаунт доред? <Link href="/login" prefetch className="tap font-semibold text-brand-ink underline">Ворид шавед</Link>
      </p>
    </form>
  );
}
