import Link from "@/components/AppLink";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getOverview, type Overview } from "@/lib/data/admin";
import { formatPhone } from "@/lib/phone";
import { WEEKDAYS, formatDateTj, formatISODateTj } from "@/lib/labels";
import { todayISO } from "@/lib/health";
import { isoDow } from "@/lib/training/plan";
import { adminChatId } from "@/lib/admin-telegram";
import { getCronHome } from "@/lib/data/cron-home";
import { siteUrl } from "@/lib/site";
import { Alert } from "@/components/ui";
import { DayBars } from "@/components/DayBars";
import { Fold } from "@/components/Fold";
import { IconArrowRight, IconBook, IconChart, IconChevron, IconFood, IconHome, IconKey, IconStar, IconUsers } from "@/components/icons";
import { MoveReminders, ResetPasswordForm, TrainerApproval } from "./AdminTools";
import { UserRow } from "./users/UserRow";

export const metadata = { title: "Админ" };

export default async function AdminHome() {
  await requireUser(["admin"]);
  const db = createAdminClient();
  const today = todayISO();
  const [cron, o, { data: recent }, { data: pending }, { data: ex }, { data: dishes }, { count: noSource }, { count: shown }, { count: waiting }] = await Promise.all([
    getCronHome(),
    getOverview(),
    db.from("profiles").select("id, full_name, phone, role, status, created_at").neq("role", "admin").order("created_at", { ascending: false }).limit(5).throwOnError(),
    db.from("trainer_profiles")
      .select("user_id, experience_years, bio, city:cities(name), gym:gyms(name), profile:profiles!inner(full_name, phone, status)")
      .eq("approved", false).eq("profile.status", "active").order("created_at").throwOnError(),
    db.from("exercises").select("id, video_url, image_url").eq("active", true).throwOnError(),
    db.from("foods").select("id, image_url").eq("active", true).eq("on_menu", true).throwOnError(),
    db.from("foods").select("id", { count: "exact", head: true }).eq("active", true).eq("verified", false).throwOnError(),
    db.from("reviews").select("client_id", { count: "exact", head: true }).eq("status", "shown").throwOnError(),
    db.from("reviews").select("client_id", { count: "exact", head: true }).eq("status", "waiting").throwOnError(),
  ]);
  const noMedia = (ex ?? []).filter((e) => !e.video_url && !e.image_url).length;
  const noPhoto = (dishes ?? []).filter((d) => !d.image_url).length;

  const parts = [
    { href: "/admin/users", icon: IconUsers, title: "Корбарон", text: o ? `${o.clients} мизоҷ, ${o.trainers} тренер` : "Ҷустуҷӯ, бастан, пароли нав", todo: null },
    { href: "/admin/reviews", icon: IconStar, title: "Отзывҳо", text: `${shown ?? 0} дар сайт`, todo: waiting ? `${waiting} отзыв тасдиқро интизор аст` : null },
    { href: "/admin/foods", icon: IconFood, title: "Хӯрокҳо", text: `${dishes?.length ?? 0} хӯроки меню`, todo: noPhoto ? `${noPhoto} бе акси воқеӣ` : noSource ? `${noSource} бе манбаъ` : null },
    { href: "/admin/exercises", icon: IconBook, title: "Китобхонаи машқҳо", text: `${ex?.length ?? 0} машқ`, todo: noMedia ? `${noMedia} бе видео ё акс` : null },
    { href: "/admin/gyms", icon: IconHome, title: "Залҳо", text: "Тасдиқ, ислоҳи ном, якҷоя кардан", todo: o?.gyms_pending ? `${o.gyms_pending} зали нав интизор аст` : null },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="page-title">Панели админ</h1>
        <p className="mt-1 text-fg-muted">{WEEKDAYS[isoDow(today) - 1].long.toLowerCase()}, {formatISODateTj(today).replace(/ \d{4}$/, "")}</p>
      </header>

      <MoveReminders from={cron.home} to={siteUrl()} />
      {cron.quiet && (
        <Alert tone="warn" title="Ёдраскуниҳо истодаанд">
          <p>Охирин бор: <span className="whitespace-nowrap">{cron.last}</span>.</p>
          <p>Ин суроғаро кушоед: <span className="font-semibold break-all" translate="no">{cron.home}</span>. Агар кушода нашавад, домен ё сервер хомӯш аст.</p>
        </Alert>
      )}

      {o && <Today o={o} />}

      <ul className="card divide-y divide-line px-4">
        {parts.map((r) => (
          <li key={r.href}>
            <Link href={r.href} className="flex min-h-16 items-center gap-3 py-2.5">
              <r.icon size={24} className="shrink-0 text-brand-ink" />
              <span className="min-w-0 flex-1">
                <b className="block font-semibold">{r.title}</b>
                <span className="block text-sm text-fg-muted">{r.text}</span>
                {r.todo && <span className="block text-sm font-semibold text-warn-ink">{r.todo}</span>}
              </span>
              <IconChevron size={18} className="shrink-0 text-fg-subtle" />
            </Link>
          </li>
        ))}
      </ul>

      {(pending ?? []).length > 0 && (
        <section aria-labelledby="tr-h" className="card p-4">
          <h2 id="tr-h" className="sec-title">Тренерҳои нав ({pending!.length})</h2>
          <ul className="divide-y divide-line">
            {pending!.map((t) => (
              <li key={t.user_id} className="space-y-2 py-3">
                <p className="font-semibold" translate="no">{t.profile.full_name}</p>
                <p className="text-sm text-fg-muted">
                  {formatPhone(t.profile.phone)}, <span data-xl="city">{t.city?.name ?? "—"}</span>{t.gym?.name && <span translate="no">, {t.gym.name}</span>}
                  <span className="block">Таҷриба {t.experience_years} сол</span>
                </p>
                {t.bio && <p className="text-sm text-fg-muted" translate="no">{t.bio}</p>}
                <TrainerApproval id={t.user_id} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {o && <Month o={o} />}

      <section aria-labelledby="new-h" className="space-y-3">
        <h2 id="new-h" className="sec-title">Корбарони нав</h2>
        {recent?.length ? (
          <ul className="card divide-y divide-line px-4">{recent.map((u) => <UserRow key={u.id} u={u} note={`Сабт: ${formatDateTj(new Date(u.created_at))}`} />)}</ul>
        ) : <p className="card p-4 text-sm text-fg-muted">Ҳоло касе сабти ном нашудааст.</p>}
        <Link href="/admin/users" className="tap inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink">Ҳамаи корбарон <IconArrowRight size={16} /></Link>
      </section>

      <div className="still card overflow-hidden">
        <Fold id="reset" icon={<IconKey size={22} />} title="Пароли нав" sub="Барои касе, ки Telegram-ро пайваст накардааст"><ResetPasswordForm /></Fold>
      </div>
      {adminChatId() && <p className="text-sm text-fg-muted">Ҳар шаб соати 23:00 ҳисоботи рӯз ба Telegram-и админ меояд.</p>}
      {cron.last && !cron.quiet && <p className="text-sm text-fg-muted">Ёдраскуниҳо кор мекунанд. Охирин бор: <span className="whitespace-nowrap">{cron.last}</span>.</p>}
    </div>
  );
}

function Today({ o }: { o: Overview }) {
  const people = o.clients + o.trainers;
  const facts = [
    { label: "Фаъол имрӯз", value: o.active_today, hint: "хӯрок, вазн ё тренировка" },
    { label: "Тренировка имрӯз", value: o.done_today, hint: "иҷро шуд" },
    { label: "Нав дар 7 рӯз", value: o.new_week, hint: "мизоҷ ва тренер" },
    { label: "Telegram", value: `${people ? Math.round((o.telegram / people) * 100) : 0}%`, hint: `${o.telegram} аз ${people} пайваст` },
  ];
  return (
    <section aria-label="Имрӯз">
      <dl className="card grid grid-cols-2 gap-px overflow-hidden bg-line">
        {facts.map((f) => (
          <div key={f.label} className="flex flex-col bg-surface p-4">
            <dt className="text-sm text-fg-muted">{f.label}</dt>
            <dd className="num text-3xl font-bold">{f.value}</dd>
            <dd className="text-xs text-fg-subtle">{f.hint}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Month({ o }: { o: Overview }) {
  const rows = o.days.filter((d) => d.signups || d.workouts).reverse();
  return (
    <section aria-labelledby="m-h" className="card overflow-hidden">
      <div className="space-y-6 p-4">
        <h2 id="m-h" className="sec-title">30 рӯзи охир</h2>
        <DayBars title="Сабти ном" days={o.days.map((d) => ({ day: d.day, n: d.signups }))} />
        <DayBars title="Тренировкаҳо" days={o.days.map((d) => ({ day: d.day, n: d.workouts }))} />
      </div>
      <div className="border-t border-line">
        <Fold icon={<IconChart size={22} />} title="Рақамҳо бо рӯз">
          {rows.length ? (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-fg-muted"><th className="py-2 font-medium">Рӯз</th><th className="py-2 text-right font-medium">Сабти ном</th><th className="py-2 text-right font-medium">Тренировка</th></tr></thead>
              <tbody className="divide-y divide-line">
                {rows.map((d) => <tr key={d.day}><td className="py-2">{formatISODateTj(d.day).replace(/ \d{4}$/, "")}</td><td className="py-2 text-right tabular-nums">{d.signups}</td><td className="py-2 text-right tabular-nums">{d.workouts}</td></tr>)}
              </tbody>
            </table>
          ) : <p className="text-sm text-fg-muted">Дар ин 30 рӯз ҳоло чизе сабт нашудааст.</p>}
        </Fold>
      </div>
    </section>
  );
}
