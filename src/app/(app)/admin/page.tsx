import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui";
import { formatPhone } from "@/lib/phone";
import { formatDateTj, givenName, ROLE_LABEL } from "@/lib/labels";
import { dushanbeDate, dushanbeDayStartIso } from "@/lib/admin-report";
import { adminChatId } from "@/lib/admin-telegram";
import { ResetPasswordForm, TrainerApproval } from "./AdminTools";

export const metadata = { title: "Админ" };

/** Санаи «YYYY-MM-DD»-и Душанбе, n рӯз пеш */
function daysAgo(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

export default async function AdminHome() {
  const me = await requireUser(["admin"]);
  const db = createAdminClient();
  const today = dushanbeDate(new Date());
  const todayStart = dushanbeDayStartIso(today);
  const weekStart = dushanbeDayStartIso(daysAgo(today, 6));

  const [
    { count: clients }, { count: trainers }, { count: newToday }, { count: newWeek }, { count: tgLinked },
    { count: groups }, { data: recent }, { data: pending }, foods, weights, wDone, { data: ex },
  ] = await Promise.all([
    db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "client"),
    db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "trainer"),
    db.from("profiles").select("id", { count: "exact", head: true }).neq("role", "admin").gte("created_at", todayStart),
    db.from("profiles").select("id", { count: "exact", head: true }).neq("role", "admin").gte("created_at", weekStart),
    db.from("profiles").select("id", { count: "exact", head: true }).neq("role", "admin").not("telegram_chat_id", "is", null),
    db.from("trainer_groups").select("id", { count: "exact", head: true }),
    db.from("profiles").select("id, full_name, phone, role, status, created_at")
      .neq("role", "admin").order("created_at", { ascending: false }).limit(8),
    db.from("trainer_profiles")
      .select("user_id, experience_years, bio, city:cities(name), gym:gyms(name), profile:profiles!inner(full_name, phone, status)")
      .eq("approved", false).eq("profile.status", "active").order("created_at"),
    db.from("food_logs").select("client_id").eq("eaten_on", today).limit(5000),
    db.from("weight_logs").select("client_id").eq("log_date", today).limit(5000),
    db.from("workouts").select("client_id").eq("workout_date", today).eq("status", "done").limit(5000),
    db.from("exercises").select("id, video_url, image_url").eq("active", true),
  ]);

  const active = new Set<string>();
  for (const r of [...(foods.data ?? []), ...(weights.data ?? []), ...(wDone.data ?? [])]) active.add(r.client_id);
  const users = (clients ?? 0) + (trainers ?? 0);
  const tgPct = users ? Math.round(((tgLinked ?? 0) / users) * 100) : 0;
  const exNoMedia = (ex ?? []).filter((e) => !e.video_url && !e.image_url).length;

  const stats = [
    { icon: "🔥", value: active.size, label: "Фаъол имрӯз", hint: "хӯрок, вазн ё тренировка" },
    { icon: "✅", value: wDone.data?.length ?? 0, label: "Тренировка имрӯз", hint: "иҷро шуд" },
    { icon: "🆕", value: newWeek ?? 0, label: "Нав дар 7 рӯз", hint: "мизоҷ ва тренер" },
    { icon: "✈️", value: `${tgPct}%`, label: "Telegram", hint: `${tgLinked ?? 0} аз ${users} пайваст` },
  ];

  return (
    <div className="space-y-5">
      <section className="hero-brand rise-in rounded-3xl p-5">
        <p className="muted-on-brand text-sm font-semibold">🛡️ Панели админ</p>
        <h1 className="mt-1 text-2xl font-extrabold">Салом, {givenName(me.full_name)}! 👋</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="chip-on-brand">🏃 {clients ?? 0} мизоҷ</span>
          <span className="chip-on-brand">🏋️ {trainers ?? 0} тренер</span>
          <span className="chip-on-brand">👥 {groups ?? 0} гурӯҳ</span>
          <span className="chip-on-brand">🆕 {newToday ?? 0} имрӯз</span>
        </div>
      </section>

      <section aria-label="Рақамҳои имрӯз" className="grid grid-cols-2 gap-3">
        {stats.map((s, i) => (
          <Card key={s.label} className="rise-in space-y-1 !p-4" style={{ animationDelay: `${60 + i * 50}ms` }}>
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-soft text-xl ring-1 ring-brand-line" aria-hidden="true">{s.icon}</span>
            <p className="pt-1 text-3xl font-extrabold tabular-nums leading-none">{s.value}</p>
            <p className="text-sm font-semibold">{s.label}</p>
            <p className="text-xs text-fg-subtle">{s.hint}</p>
          </Card>
        ))}
      </section>

      <nav aria-label="Амалҳои зуд" className="grid grid-cols-2 gap-3">
        <Link href="/admin/exercises" className="card rise-in flex flex-col gap-2 !p-4 transition hover:ring-brand-line">
          <span className="grid h-10 w-10 place-items-center rounded-2xl text-xl text-white [background:var(--brand-grad)]" aria-hidden="true">🏋️</span>
          <span className="font-bold leading-tight">Китобхонаи машқҳо</span>
          <span className="text-xs text-fg-subtle">{exNoMedia > 0 ? <span className="font-semibold text-warn-ink">{exNoMedia} бе видео ё акс</span> : "Ҳама видео ё акс доранд"}</span>
        </Link>
        <a href="#reset" className="card rise-in flex flex-col gap-2 !p-4 transition hover:ring-brand-line">
          <span className="grid h-10 w-10 place-items-center rounded-2xl text-xl text-white [background:var(--brand-grad)]" aria-hidden="true">🔑</span>
          <span className="font-bold leading-tight">Пароли нав</span>
          <span className="text-xs text-fg-subtle">барои корбаре, ки паролро фаромӯш кард</span>
        </a>
      </nav>

      <Card className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">Корбарони нав</h2>
          <span className="text-xs text-fg-subtle">охирин {recent?.length ?? 0}</span>
        </div>
        {(recent ?? []).length === 0 && <p className="text-sm text-fg-subtle">Ҳоло касе сабти ном нашудааст.</p>}
        <ul className="divide-y divide-line">
          {(recent ?? []).map((u) => (
            <li key={u.id} className="flex items-center gap-3 py-2.5">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-extrabold ${u.role === "trainer" ? "bg-warn-soft text-warn-ink" : "bg-brand-soft text-brand-ink"}`} aria-hidden="true">
                {u.full_name.trim().charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{u.full_name}</span>
                <a href={`tel:${u.phone}`} className="block text-xs text-fg-subtle underline-offset-2 hover:underline">{formatPhone(u.phone)}</a>
              </span>
              <span className="shrink-0 text-right">
                <span className={`block text-xs font-bold ${u.role === "trainer" ? "text-warn-ink" : "text-brand-ink"}`}>
                  {ROLE_LABEL[u.role]}{u.status === "blocked" ? " · баста" : ""}
                </span>
                <span className="block text-xs text-fg-subtle">{formatDateTj(new Date(u.created_at))}</span>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {(pending ?? []).length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-lg font-bold">Тренерҳои нав ({pending!.length})</h2>
          {pending!.map((t) => (
            <div key={t.user_id} className="space-y-2 rounded-2xl bg-canvas p-3">
              <p className="font-semibold">{t.profile.full_name}</p>
              <p className="text-sm text-fg-muted">
                {formatPhone(t.profile.phone)} · <span data-xl="city">{t.city?.name ?? "—"}</span>{t.gym?.name ? ` · ${t.gym.name}` : ""} · таҷриба {t.experience_years} сол
              </p>
              {t.bio && <p className="text-sm text-fg-muted">{t.bio}</p>}
              <TrainerApproval id={t.user_id} />
            </div>
          ))}
        </Card>
      )}

      <Card className="space-y-3">
        <div className="flex scroll-mt-24 items-center gap-3" id="reset">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand-soft text-xl ring-1 ring-brand-line" aria-hidden="true">🔑</span>
          <div>
            <h2 className="text-lg font-bold leading-tight">Аз нав муқаррар кардани парол</h2>
            <p className="text-sm text-fg-muted">Барои корбароне, ки Telegram-ро пайваст накардаанд.</p>
          </div>
        </div>
        <ResetPasswordForm />
      </Card>

      {adminChatId() && <p className="text-center text-xs text-fg-subtle">Ҳар шаб соати 23:00 ҳисоботи рӯз ба Telegram-и админ меояд.</p>}
    </div>
  );
}
