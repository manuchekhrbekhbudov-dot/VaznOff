import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientProfile } from "@/lib/data/client";
import { loadTrainingState, syncStage, todayPlan } from "@/lib/data/training";
import { Alert, Card } from "@/components/ui";
import { LEVEL_LABEL, LOCATION_LABEL, RISK_LABEL, WEEKDAYS, formatDateTj, formatISODateTj, givenName } from "@/lib/labels";
import { round1 } from "@/lib/health";
import { STAGE_NAMES, STAGE_WEEKS } from "@/lib/training/plan";
import { PASS_PERCENT } from "@/lib/training/progress";
import { StartButton } from "../workout/StartButton";
import { DeloadOffer, LevelOffer, NotificationItem } from "./HomeActions";

export const metadata = { title: "Асосӣ" };

const MARK_STYLE = {
  done: "bg-green-600 text-white",
  missed: "bg-red-100 text-red-700 ring-1 ring-red-300",
  today: "bg-white text-green-800 ring-2 ring-green-600",
  planned: "bg-white text-slate-800 ring-1 ring-slate-300",
  rest: "bg-slate-100 text-slate-400",
} as const;
const MARK_LABEL = { done: "иҷро шуд", missed: "гузаронида шуд", today: "имрӯз", planned: "тренировка", rest: "истироҳат" } as const;

export default async function ClientHome({ searchParams }: PageProps<"/home">) {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const p = await getClientProfile(user.id);
  let state = await loadTrainingState(user.id, supabase);
  if (!p || !state) redirect("/profile");
  if (await syncStage(state, supabase)) state = (await loadTrainingState(user.id, supabase))!;
  const plan = await todayPlan(state);
  const sp = await searchParams;
  const { data: notes } = await supabase.from("notifications")
    .select("id, title, body").is("read_at", null).order("created_at", { ascending: false }).limit(5);

  const toGo = round1(p.currentWeight - Number(p.goal_weight));
  const row = state.todayRow;
  const weeks = STAGE_WEEKS[state.cp.stage];
  const check = state.stageCheck;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Салом, {givenName(user.full_name)}! 👋</h1>
      {sp.finished && <Alert tone="success">Офарин! Тренировка тамом шуд 💪{state.lastFatigueHigh ? " Тренировкаи навбатӣ 20% кӯтоҳтар мешавад." : ""}</Alert>}

      {state.cp.level_offer && <LevelOffer label={LEVEL_LABEL[state.cp.level_offer]} />}
      {state.deloadOffer && !row && <DeloadOffer />}
      {state.deload && state.cp.deload_until && (
        <Alert tone="info">Ҳафтаи сабук то {formatISODateTj(state.cp.deload_until)}: вазни гантел 20% камтар.</Alert>
      )}
      {(notes ?? []).map((n) => <NotificationItem key={n.id} id={n.id} title={n.title} body={n.body} />)}

      {/* Тренировкаи имрӯз */}
      <Card className="space-y-3">
        <p className="text-sm font-semibold text-green-700">Имрӯз · {formatISODateTj(state.today)}</p>
        {plan.kind === "rest" ? (
          <p className="text-lg font-bold">🚶 {plan.message}</p>
        ) : (
          <>
            <div>
              <h2 className="text-xl font-extrabold">{plan.title}</h2>
              <p className="text-sm text-slate-600">
                {plan.minutes} дақиқа · соати {state.cp.training_time.slice(0, 5)} · {plan.sections.find((s) => s.key === "main")?.items.length} машқ
              </p>
            </div>
            {row?.status === "done" ? (
              <Alert tone="success">Тренировкаи имрӯз иҷро шуд ✅</Alert>
            ) : row?.started_at ? (
              <Link href="/workout" className="flex min-h-12 items-center justify-center rounded-2xl bg-green-600 font-semibold text-white">Давом додан</Link>
            ) : (
              <>
                <StartButton label="Оғоз кардани тренировка" href="/workout" />
                <Link href="/workout" className="block text-center text-sm font-semibold text-slate-600 underline">Аввал нақшаро дидан</Link>
              </>
            )}
          </>
        )}
      </Card>

      {/* Ҳафта */}
      <Card className="space-y-2">
        <h2 className="font-bold">Ин ҳафта</h2>
        <ol className="grid grid-cols-7 gap-1.5">
          {state.week.map((d) => (
            <li key={d.date} className={`flex flex-col items-center rounded-xl py-2 text-xs font-bold ${MARK_STYLE[d.mark]}`}
              aria-label={`${WEEKDAYS[d.dow - 1].long}: ${MARK_LABEL[d.mark]}`}>
              <span>{WEEKDAYS[d.dow - 1].short}</span>
              <span aria-hidden="true">{d.mark === "done" ? "✓" : d.mark === "missed" ? "✕" : d.mark === "rest" ? "–" : "•"}</span>
            </li>
          ))}
        </ol>
        {state.week.some((d) => d.mark === "missed") && (
          <p className="text-sm text-slate-600">Тренировкаи гузаронидашуда ҷамъ намешавад — барнома аз рӯзи навбатӣ муқаррарӣ идома меёбад.</p>
        )}
      </Card>

      {/* Марҳила */}
      <Card className="space-y-2 text-sm">
        <h2 className="text-lg font-bold">Марҳилаи {state.cp.stage} «{STAGE_NAMES[state.cp.stage]}»</h2>
        <p>Сатҳ: <b>{LEVEL_LABEL[state.cp.level]}</b> · {LOCATION_LABEL[state.cp.train_location]}{p.gym?.name ? ` · ${p.gym.name}` : ""}</p>
        {weeks ? (
          <p>
            Ҳафтаи {Math.min(state.stageWeek, weeks)} аз {weeks}
            {check.percent !== null && <> · иҷро: <b>{check.percent}%</b></>}
            {check.daysLeft ? ` · то санҷиш ${check.daysLeft} рӯз` : ""}
          </p>
        ) : <p>Марҳилаи охирин — пешрафтро бо вазни гантел пайгирӣ кунед.</p>}
        {weeks && <p className="text-slate-600">Барои гузаштан ба марҳилаи навбатӣ {PASS_PERCENT}% тренировкаҳоро иҷро кунед.</p>}
        <Link href="/exercises" className="inline-block font-semibold text-green-700 underline">Китобхонаи машқҳо</Link>
      </Card>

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

      {p.risks.length > 0 && (
        <Alert tone="warn" title="Пеш аз оғоз бо духтур маслиҳат кунед">
          Сабаб: {p.risks.map((r) => RISK_LABEL[r]).join(", ")}. Барномаи шумо сабук аст: бе HIIT ва ҷаҳиш.
        </Alert>
      )}

      {!user.telegram_linked && (
        <Card className="space-y-2">
          <p className="font-semibold">✈️ Telegram-ро пайваст кунед, то ёдраскуниҳоро гиред</p>
          <Link href="/onboarding/telegram" className="font-semibold text-green-700 underline">Пайваст кардан</Link>
        </Card>
      )}
    </div>
  );
}
