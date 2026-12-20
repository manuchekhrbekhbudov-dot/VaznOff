import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getClientProfile } from "@/lib/data/client";
import { Alert, Card } from "@/components/ui";
import { LEVEL_LABEL, LOCATION_LABEL, RISK_LABEL, WEEKDAYS, formatDateTj, givenName } from "@/lib/labels";
import { round1, sessionMinutes } from "@/lib/health";

export const metadata = { title: "Асосӣ" };

const STAGE_NAME = { 1: "Оғоз", 2: "Асос", 3: "Шиддат", 4: "Пешрафта" } as Record<number, string>;

export default async function ClientHome() {
  const user = await requireUser(["client"]);
  const p = await getClientProfile(user.id);
  if (!p) redirect("/profile");
  const toGo = round1(p.currentWeight - Number(p.goal_weight));
  const days = p.training_days.map((d: number) => WEEKDAYS[d - 1].short).join(", ");

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Салом, {givenName(user.full_name)}! 👋</h1>

      {p.risks.length > 0 && (
        <Alert tone="warn" title="Пеш аз оғоз бо духтур маслиҳат кунед">
          Сабаб: {p.risks.map((r) => RISK_LABEL[r]).join(", ")}. Барномаи шумо сабук аст: бе HIIT ва ҷаҳиш.
        </Alert>
      )}

      <Card>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div><p className="text-xs text-slate-500">Ҳозира</p><p className="text-2xl font-extrabold">{round1(p.currentWeight)}</p><p className="text-xs text-slate-500">кг</p></div>
          <div><p className="text-xs text-slate-500">Мақсад</p><p className="text-2xl font-extrabold text-green-600">{Number(p.goal_weight)}</p><p className="text-xs text-slate-500">кг</p></div>
          <div><p className="text-xs text-slate-500">Монд</p><p className="text-2xl font-extrabold">{toGo > 0 ? toGo : 0}</p><p className="text-xs text-slate-500">кг</p></div>
        </div>
        <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-700">
          <p>BMI: <b>{round1(p.currentBmi)}</b> · Мақсади ҳафтаина: <b>{p.weeklyPct}%</b> (~{round1(p.currentWeight * p.weeklyPct / 100)} кг)</p>
          {p.eta && <p>Тахминан ба мақсад мерасед: <b>{formatDateTj(p.eta.date)}</b> ({p.eta.weeks} ҳафта)</p>}
        </div>
      </Card>

      <Card className="space-y-2 text-sm">
        <h2 className="text-lg font-bold">Барномаи шумо</h2>
        <p>{LOCATION_LABEL[p.train_location]}{p.gym?.name ? ` · ${p.gym.name}` : ""} · {p.city?.name}</p>
        <p>Сатҳ: <b>{LEVEL_LABEL[p.level]}</b> · Марҳила {p.stage} «{STAGE_NAME[p.stage]}»</p>
        <p>Рӯзҳо: <b>{days}</b> · соати <b>{p.training_time.slice(0, 5)}</b> · {sessionMinutes(p.level)} дақиқа</p>
        <Alert tone="info">Нақшаи ҳаррӯзаи тренировка ва таом дар марҳилаҳои навбатии сохтан илова мешавад.</Alert>
      </Card>

      {!user.telegram_linked && (
        <Card className="space-y-2">
          <p className="font-semibold">✈️ Telegram-ро пайваст кунед, то ёдраскуниҳоро гиред</p>
          <Link href="/onboarding/telegram" className="font-semibold text-green-700 underline">Пайваст кардан</Link>
        </Card>
      )}
    </div>
  );
}
