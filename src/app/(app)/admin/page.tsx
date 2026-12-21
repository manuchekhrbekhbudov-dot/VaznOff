import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Alert, Card } from "@/components/ui";
import { formatPhone } from "@/lib/phone";
import { ResetPasswordForm, TrainerApproval } from "./AdminTools";

export const metadata = { title: "Админ" };

export default async function AdminHome() {
  await requireUser(["admin"]);
  const db = createAdminClient();
  const [{ count: clients }, { count: trainers }, { data: pending }] = await Promise.all([
    db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "client"),
    db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "trainer"),
    db.from("trainer_profiles")
      .select("user_id, experience_years, bio, city:cities(name), gym:gyms(name), profile:profiles!inner(full_name, phone, status)")
      .eq("approved", false).eq("profile.status", "active").order("created_at"),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Панели админ</h1>
      <div className="grid grid-cols-2 gap-3">
        <Card><p className="text-sm text-fg-subtle">Мизоҷон</p><p className="text-3xl font-extrabold">{clients ?? 0}</p></Card>
        <Card><p className="text-sm text-fg-subtle">Тренерҳо</p><p className="text-3xl font-extrabold">{trainers ?? 0}</p></Card>
      </div>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Тренерҳои нав ({pending?.length ?? 0})</h2>
        {(pending ?? []).length === 0 && <p className="text-sm text-fg-subtle">Дархости нав нест.</p>}
        {(pending ?? []).map((t) => (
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

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Аз нав муқаррар кардани парол</h2>
        <p className="text-sm text-fg-muted">Барои корбароне, ки Telegram-ро пайваст накардаанд.</p>
        <ResetPasswordForm />
      </Card>

      <Link href="/admin/exercises" className="flex min-h-12 items-center justify-between rounded-2xl bg-surface px-4 font-semibold ring-1 ring-line">
        <span>🏋️ Китобхонаи машқҳо: видео, акс, ивазкунандаҳо</span><span aria-hidden="true">›</span>
      </Link>

      <Alert tone="info">Панели пурра (рӯйхатҳо, филтрҳо, залҳо, хӯрокҳо, омор) дар марҳилаи 7 илова мешавад.</Alert>
    </div>
  );
}
