import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getPlaces } from "@/lib/data/places";
import { ageFromBirthYear } from "@/lib/health";
import { formatPhone } from "@/lib/phone";
import { ROLE_LABEL } from "@/lib/labels";
import { buttonClass, Card } from "@/components/ui";
import { TelegramConnect } from "@/components/TelegramConnect";
import { logout } from "@/app/actions/account";
import {
  ClientProfileForm, DeleteAccountForm, PasswordForm, PersonalForm, PhoneForm, TrainerProfileForm, type ClientInitial,
} from "./forms";

export const metadata = { title: "Профил" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="space-y-4">
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
    </Card>
  );
}

export default async function ProfilePage() {
  const user = await requireUser();
  const supabase = await createClient();
  const places = user.role === "admin" ? { cities: [], gyms: [] } : await getPlaces();

  let clientInitial: ClientInitial | null = null;
  if (user.role === "client") {
    const { data: cp } = await supabase.from("client_profiles").select("*").eq("user_id", user.id).single();
    if (cp) {
      clientInitial = {
        body: {
          age: String(ageFromBirthYear(cp.birth_year)), height_cm: String(cp.height_cm),
          start_weight: String(cp.start_weight), goal_weight: String(cp.goal_weight),
        },
        place: {
          city_id: cp.city_id, train_location: cp.train_location, gym_id: cp.gym_id, new_gym_name: "", gym_mode: "list",
          home_equipment: cp.home_equipment.filter((e): e is "dumbbell" | "band" | "pullup_bar" => e !== "gym" && e !== "none"),
        },
        schedule: { level: cp.level, training_days: cp.training_days, training_time: cp.training_time.slice(0, 5) },
        health: {
          health_heart: cp.health_heart, health_bp: cp.health_bp, health_diabetes: cp.health_diabetes, health_joint: cp.health_joint,
          pain_areas: cp.pain_areas, health_notes: cp.health_notes ?? "",
        },
        weigh_day: cp.weigh_day,
        trainerPct: cp.weekly_goal_pct == null ? null : Number(cp.weekly_goal_pct),
      };
    }
  }

  let trainerInitial = null;
  if (user.role === "trainer") {
    const { data: tp } = await supabase.from("trainer_profiles").select("city_id, gym_id, experience_years, bio").eq("user_id", user.id).single();
    if (tp) trainerInitial = { city_id: tp.city_id, gym_id: tp.gym_id, experience_years: tp.experience_years, bio: tp.bio ?? "" };
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">Профил</h1>
        <p className="text-fg-muted">{formatPhone(user.phone)} · {ROLE_LABEL[user.role]}</p>
      </div>

      <Section title="Маълумоти шахсӣ">
        <PersonalForm fullName={user.full_name} phone2={user.phone2 ? user.phone2.slice(4) : ""} />
      </Section>

      {user.role === "client" && (
        <Link href="/profile/trainer" className="card group flex items-center gap-4 p-5 transition duration-300 ease-premium hover:-translate-y-0.5 active:scale-[.98]">
          <span className="icon-tile" aria-hidden="true">🧑‍🏫</span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">Тренер дорам</p>
            <p className="text-sm text-fg-muted">Тренерро аз рӯйхат ёбед ё рамзи даъватро ворид кунед</p>
          </div>
          <span className="font-bold text-brand-ink transition group-hover:translate-x-1" aria-hidden="true">→</span>
        </Link>
      )}

      {clientInitial && (
        <Section title="Маълумоти тренировка">
          <ClientProfileForm initial={clientInitial} cities={places.cities} gyms={places.gyms} />
        </Section>
      )}
      {trainerInitial && (
        <Section title="Маълумоти тренер">
          <TrainerProfileForm initial={trainerInitial} cities={places.cities} gyms={places.gyms} />
        </Section>
      )}

      <Section title="Telegram">
        <TelegramConnect linked={user.telegram_linked} />
      </Section>

      <Section title="Иловаи VaznOff ба экрани телефон">
        <ul className="list-disc space-y-1 pl-5 text-sm text-fg-muted">
          <li><b>Android (Chrome):</b> менюи ⋮ → «Ба экрани асосӣ илова кардан» (Add to Home screen).</li>
          <li><b>iPhone (Safari):</b> тугмаи «Мубодила» ⬆️ → «Ба экрани Home» (Add to Home Screen).</li>
        </ul>
        <p className="text-sm text-fg-muted">Баъд VaznOff мисли барнома аз экрани телефон кушода мешавад.</p>
      </Section>

      <Section title="Парол">
        <PasswordForm phone={user.phone} />
      </Section>

      <Section title="Рақами телефон (логин)">
        <PhoneForm />
      </Section>

      <form action={logout}>
        <button type="submit" className={buttonClass("secondary")}>Баромадан</button>
      </form>

      {user.role !== "admin" && (
        <Section title="Нест кардани аккаунт">
          <DeleteAccountForm />
        </Section>
      )}
    </div>
  );
}
