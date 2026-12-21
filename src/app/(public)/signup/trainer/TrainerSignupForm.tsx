"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Alert, Button, Card, Field, Input, Select, Textarea } from "@/components/ui";
import { ConsentBox } from "@/components/ConsentBox";
import { AccountSection, emptyAccount, type AccountState } from "@/components/client-form/AccountSection";
import type { City, Errors, Gym } from "@/components/client-form/sections";
import { createClient } from "@/lib/supabase/client";
import { signupTrainer } from "@/app/actions/account";
import { useSignupMeta } from "@/components/Honeypot";

export function TrainerSignupForm({ cities, gyms }: { cities: City[]; gyms: Gym[] }) {
  const router = useRouter();
  const [account, setAccount] = useState<AccountState>(emptyAccount);
  const [cityId, setCityId] = useState<number | null>(null);
  const [gymId, setGymId] = useState<number | null>(null);
  const [newGym, setNewGym] = useState("");
  const [experience, setExperience] = useState("");
  const [bio, setBio] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const cityGyms = gyms.filter((g) => g.city_id === cityId);
  const spam = useSignupMeta();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const res = await signupTrainer({
        account, city_id: cityId ?? "", gym_id: gymId, new_gym_name: gymId ? undefined : newGym || undefined,
        experience_years: experience, bio, consent: consent as true,
      }, spam.meta());
      if (!res.ok) {
        setFormError(res.error);
        setErrors(res.fields ?? {});
        return;
      }
      const { error } = await createClient().auth.signInWithPassword({ email: res.data!.email, password: account.password });
      router.replace(error ? "/login?registered=1" : "/onboarding/telegram");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="relative space-y-4" noValidate>
      {spam.field}
      <h1 className="text-2xl font-extrabold">Сабти номи тренер</h1>
      <Alert tone="info">Пас аз сабти ном шумо фавран кор оғоз мекунед: гурӯҳ кушоед ва рамзи онро ба мизоҷон диҳед.</Alert>
      <Card><AccountSection value={account} onChange={setAccount} errors={errors} /></Card>
      <Card className="space-y-4">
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
            invalid={!!errors.experience_years} placeholder="5" />
        </Field>
        <Field label="Дар бораи худ (ихтиёрӣ)" htmlFor="bio" error={errors.bio}>
          <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={1000}
            placeholder="Масалан: тренери фитнес, мутахассиси кам кардани вазн" />
        </Field>
      </Card>
      <ConsentBox checked={consent} onChange={setConsent} error={errors.consent} />
      {formError && <Alert tone="error">{formError}</Alert>}
      <Button type="submit" disabled={pending}>{pending ? "Сабт шуда истодааст…" : "Сабти ном"}</Button>
      <p className="text-center text-sm text-fg-muted">
        Аккаунт доред? <Link href="/login" prefetch className="tap font-semibold text-brand-ink underline">Ворид шавед</Link>
      </p>
    </form>
  );
}
