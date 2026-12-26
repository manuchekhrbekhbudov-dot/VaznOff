import Link from "@/components/AppLink";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getPlaces } from "@/lib/data/places";
import { clientRow } from "@/lib/data/row";
import { ageFromBirthYear } from "@/lib/health";
import { formatPhone } from "@/lib/phone";
import { homeEquipmentFor, ROLE_LABEL } from "@/lib/labels";
import { Fold } from "@/components/Fold";
import { InfoLinks } from "@/components/InfoPage";
import { IconArrowRight, IconBell, IconGroup, IconHome, IconKey, IconPhone, IconTelegram, IconTrash, IconUser } from "@/components/icons";
import { buttonClass } from "@/components/ui";
import { PushToggle } from "@/components/PushToggle";
import { TelegramConnect } from "@/components/TelegramConnect";
import { logout } from "@/app/actions/account";
import {
  ClientProfileForm, DeleteAccountForm, PasswordForm, PersonalForm, PhoneForm, TrainerProfileForm, type ClientInitial,
} from "./forms";

export const metadata = { title: "Профил" };

export default async function ProfilePage() {
  const user = await requireUser();
  const supabase = await createClient();
  const [places, cp, mine, tp] = await Promise.all([
    user.role === "admin" ? { cities: [], gyms: [] } : getPlaces(),
    user.role === "client" ? clientRow(user.id) : null,
    user.role === "client" ? supabase.from("trainer_clients").select("status, trainer:profiles!trainer_clients_trainer_id_fkey(full_name)")
      .eq("client_id", user.id).in("status", ["pending", "active"]).maybeSingle().throwOnError() : null,
    user.role === "trainer" ? supabase.from("trainer_profiles").select("*").eq("user_id", user.id).single().throwOnError() : null,
  ]);

  let clientInitial: ClientInitial | null = null;
  let trainer: { name: string; pending: boolean } | null = null;
  if (user.role === "client") {
    const link = mine?.data;
    if (link) trainer = { name: link.trainer?.full_name ?? "", pending: link.status === "pending" };
    if (cp) {
      clientInitial = {
        body: {
          sex: cp.sex ?? "male",
          age: String(ageFromBirthYear(cp.birth_year)), height_cm: String(cp.height_cm),
          start_weight: String(cp.start_weight), goal_weight: String(cp.goal_weight),
        },
        place: {
          city_id: cp.city_id, train_location: cp.train_location, gym_id: cp.gym_id, new_gym_name: "", gym_mode: "list",
          home_equipment: homeEquipmentFor(cp.sex ?? "male").filter((e) => cp.home_equipment.includes(e)),
        },
        schedule: { level: cp.level, training_days: cp.training_days, training_time: cp.training_time.slice(0, 5) },
        health: {
          health_heart: cp.health_heart, health_bp: cp.health_bp, health_diabetes: cp.health_diabetes, health_joint: cp.health_joint,
          health_kidney: cp.health_kidney, health_surgery: cp.health_surgery, health_pregnant: cp.health_pregnant ?? null,
          pain_areas: cp.pain_areas, health_notes: cp.health_notes ?? "",
        },
        weigh_day: cp.weigh_day, stage: cp.stage,
        trainerPct: cp.weekly_goal_pct == null ? null : Number(cp.weekly_goal_pct),
      };
    }
  }

  const tr = tp?.data;
  const trainerInitial = tr ? { city_id: tr.city_id, gym_id: tr.gym_id, experience_years: tr.experience_years, bio: tr.bio ?? "", sex: tr.sex ?? null } : null;

  return (
    <div className="space-y-6">
      <header className="hero-green on-green flex items-center gap-4 p-5">
        <span aria-hidden="true" translate="no" className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white font-display text-2xl font-extrabold text-brand-strong">{user.full_name.trim().charAt(0).toUpperCase()}</span>
        <div className="min-w-0">
        <h1 className="page-title">{user.full_name}</h1>
        <p className="mt-1 text-fg-muted"><span>{ROLE_LABEL[user.role]}</span>, <span translate="no">{formatPhone(user.phone)}</span></p>
        </div>
      </header>

      {clientInitial && (
        <section aria-labelledby="plan-h" className="space-y-3">
          <h2 id="plan-h" className="sec-title">Барои нақша</h2>
          <ClientProfileForm initial={clientInitial} cities={places.cities} gyms={places.gyms} />
        </section>
      )}
      {user.role === "client" && (
        <Link href="/profile/trainer" className="card flex min-h-16 items-center gap-3.5 px-4 py-3">
          <span className="icon-tile shrink-0" aria-hidden="true"><IconGroup /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Тренери ман</span>
            <span className="block text-sm text-fg-muted">{trainer ? <>{trainer.pending && "Дархост фиристода шуд: "}<span translate="no">{trainer.name}</span></> : "Аз рӯйхат ё бо рамзи тренер"}</span>
          </span>
          <IconArrowRight className="shrink-0 text-brand-ink" />
        </Link>
      )}

      <section aria-labelledby="acc-h" className="space-y-3">
        <h2 id="acc-h" className="sec-title">Аккаунт</h2>
        <div className="card divide-y divide-line overflow-hidden">
          <Fold id="personal" icon={<IconUser />} title="Ном ва рақами дуюм">
            <PersonalForm fullName={user.full_name} phone2={user.phone2 ? user.phone2.slice(4) : ""} />
          </Fold>
          {trainerInitial && (
            <Fold id="trainer" icon={<IconGroup />} title="Маълумоти тренер" sub="Шаҳр, зал, таҷриба">
              <TrainerProfileForm initial={trainerInitial} cities={places.cities} gyms={places.gyms} />
            </Fold>
          )}
          <Fold id="telegram" icon={<IconTelegram />} title="Telegram" sub={user.telegram_linked ? "Пайваст аст" : "Пайваст нест: ёдраскунӣ намеояд"}>
            <TelegramConnect linked={user.telegram_linked} />
          </Fold>
          <Fold id="push" icon={<IconBell />} title="Хабар ба худи телефон" sub="Ёдраскунӣ бе Telegram">
            <PushToggle />
          </Fold>
          <Fold id="install" icon={<IconHome />} title="VaznOff дар экрани телефон">
            <ul className="space-y-2 text-sm">
              <li><b>Android, Chrome:</b> менюи ⋮, баъд «Добавить на главный экран».</li>
              <li><b>iPhone, Safari:</b> «Поделиться», баъд «На экран Домой».</li>
            </ul>
          </Fold>
          <Fold id="password" icon={<IconKey />} title="Парол"><PasswordForm phone={user.phone} /></Fold>
          <Fold id="phone" icon={<IconPhone />} title="Рақами телефон" sub="Бо ин рақам ворид мешавед"><PhoneForm /></Fold>
          {user.role !== "admin" && <Fold id="delete" danger icon={<IconTrash />} title="Нест кардани аккаунт"><DeleteAccountForm /></Fold>}
        </div>
      </section>

      <form action={logout}>
        <button type="submit" className={buttonClass("secondary")}>Баромадан</button>
      </form>
      <InfoLinks className="border-t border-line pt-3" />
    </div>
  );
}
