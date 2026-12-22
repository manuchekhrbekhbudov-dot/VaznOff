"use client";
import { Field, Input, PhoneInput } from "@/components/ui";
import type { Errors } from "./sections";
import { PasswordInput } from "@/components/PasswordInput";

export type AccountState = { full_name: string; phone: string; phone2: string; password: string; password2: string };
export const emptyAccount: AccountState = { full_name: "", phone: "", phone2: "", password: "", password2: "" };

export function AccountSection({ value, onChange, errors }: {
  value: AccountState; onChange: (v: AccountState) => void; errors: Errors;
}) {
  const set = (k: keyof AccountState) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [k]: e.target.value });
  const err = (k: string) => errors[`account.${k}`];
  return (
    <div className="space-y-4">
      <Field label="Ном ва насаб" htmlFor="full_name" error={err("full_name")}>
        <Input id="full_name" autoComplete="name" value={value.full_name} onChange={set("full_name")} invalid={!!err("full_name")} placeholder="Номи худро нависед" />
      </Field>
      <Field label="Рақами телефон" htmlFor="phone" error={err("phone")} hint="Бо ин рақам ворид мешавед">
        <PhoneInput id="phone" value={value.phone} onChange={set("phone")} invalid={!!err("phone")} />
      </Field>
      <Field label="Рақами дуюм (ихтиёрӣ)" htmlFor="phone2" error={err("phone2")}>
        <PhoneInput id="phone2" value={value.phone2} onChange={set("phone2")} invalid={!!err("phone2")} />
      </Field>
      <Field label="Парол" htmlFor="password" error={err("password")} hint="Ақаллан 8 аломат">
        <PasswordInput id="password" autoComplete="new-password" value={value.password} onChange={set("password")} invalid={!!err("password")} />
      </Field>
      <Field label="Паролро такрор кунед" htmlFor="password2" error={err("password2")}>
        <PasswordInput id="password2" autoComplete="new-password" value={value.password2} onChange={set("password2")} invalid={!!err("password2")} />
      </Field>
    </div>
  );
}
