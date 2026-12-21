import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Alert, Card } from "@/components/ui";
import { CodeSearch, EndButton, RequestButton } from "./TrainerLinkForms";

export const metadata = { title: "Тренер дорам" };

export default async function MyTrainerPage() {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const { data: link } = await supabase.from("trainer_clients")
    .select("id, status, trainer_id, created_at").eq("client_id", user.id).in("status", ["pending", "active"]).maybeSingle();
  const { data: trainers } = await supabase.rpc("list_trainers", {});
  const mine = link ? (trainers ?? []).find((t) => t.id === link.trainer_id) : null;

  return (
    <div className="space-y-5">
      <Link href="/profile" className="tap text-sm font-semibold text-fg-muted hover:text-fg">← Профил</Link>
      <section className="hero-brand rise-in rounded-3xl p-5">
        <span className="chip-on-brand">🧑‍🏫 Тренер</span>
        <h1 className="mt-2 text-2xl font-extrabold">Тренер дорам</h1>
        <p className="muted-on-brand mt-1 text-sm">Тренер вазн, хӯрок ва тренировкаҳои шуморо мебинад, шарҳ менависад ва мақсадро танзим мекунад. Аксҳои «пеш ва баъд»-ро тренер намебинад.</p>
      </section>

      {link ? (
        <Card className="space-y-3">
          {link.status === "pending"
            ? <Alert tone="info" title="Дархост фиристода шуд">Интизор шавед, то {mine?.full_name ?? "тренер"} онро тасдиқ кунад.</Alert>
            : <Alert tone="success" title={`Тренери шумо: ${mine?.full_name ?? "—"}`}>{mine?.city ? `📍 ${mine.city}` : ""}{mine?.gym ? ` · ${mine.gym}` : ""}</Alert>}
          <EndButton pending={link.status === "pending"} />
        </Card>
      ) : (
        <>
          <Card className="space-y-3">
            <h2 className="text-lg font-bold">Бо рамзи даъват</h2>
            <CodeSearch />
          </Card>
          <section aria-labelledby="list-h" className="space-y-3">
            <h2 id="list-h" className="text-lg font-bold">Ё аз рӯйхат интихоб кунед</h2>
            {!trainers?.length && <Card className="text-sm text-fg-muted">Ҳоло тренер нест.</Card>}
            <ul className="stagger space-y-2">
              {(trainers ?? []).map((t) => (
                <li key={t.id} className="card flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="font-bold">{t.full_name}</p>
                    <p className="text-sm text-fg-muted">{[t.city && `📍 ${t.city}`, t.gym, t.experience_years ? `таҷриба ${t.experience_years} сол` : null].filter(Boolean).join(" · ")}</p>
                    {t.bio && <p className="mt-1 line-clamp-2 text-sm text-fg-muted">{t.bio}</p>}
                  </div>
                  <RequestButton trainerId={t.id} />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
