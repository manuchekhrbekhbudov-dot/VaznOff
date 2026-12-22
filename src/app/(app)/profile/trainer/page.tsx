import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui";
import { BackLink } from "@/components/BackLink";
import { CodeSearch, EndButton, RequestButton } from "./TrainerLinkForms";

export const metadata = { title: "Тренери ман" };

type Trainer = { full_name: string; city: string | null; gym: string | null; experience_years: number | null; bio: string | null };

function TrainerInfo({ t, status }: { t: Trainer | null; status?: string }) {
  return (
    <div className="flex min-w-0 flex-1 items-start gap-3.5">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-soft font-display text-lg font-bold text-brand-ink" aria-hidden="true">{t?.full_name.trim().charAt(0).toUpperCase() ?? "?"}</span>
      <div className="min-w-0">
        <p className="font-bold" translate="no">{t?.full_name}</p>
        {status && <p className="text-sm font-semibold text-brand-ink">{status}</p>}
        <p className="text-sm text-fg-muted">
          {t?.city && <span data-xl="city">{t.city}</span>}{t?.gym && <>, <span translate="no">{t.gym}</span></>}
        </p>
        {!!t?.experience_years && <p className="text-sm text-fg-muted">Таҷриба {t.experience_years} сол</p>}
        {t?.bio && <p className="mt-1 line-clamp-3 text-sm text-fg-muted" translate="no">{t.bio}</p>}
      </div>
    </div>
  );
}

export default async function MyTrainerPage() {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const [{ data: link }, { data: trainers }] = await Promise.all([
    supabase.from("trainer_clients").select("id, status, trainer_id, trainer:profiles!trainer_clients_trainer_id_fkey(full_name)")
      .eq("client_id", user.id).in("status", ["pending", "active"]).maybeSingle(),
    supabase.rpc("list_trainers", {}),
  ]);
  const listed = link ? trainers?.find((t) => t.id === link.trainer_id) : null;
  const mine: Trainer | null = listed ?? (link?.trainer ? { full_name: link.trainer.full_name, city: null, gym: null, experience_years: null, bio: null } : null);

  return (
    <div className="space-y-6">
      <BackLink href="/profile">Профил</BackLink>
      <header>
        <h1 className="page-title">Тренери ман</h1>
        <p className="mt-2 text-fg-muted">Тренер вазн, хӯрок ва тренировкаи шуморо мебинад, шарҳ менависад ва хӯрок пешниҳод мекунад. Аксҳои «пеш ва баъд»-ро намебинад.</p>
      </header>

      {link ? (
        <Card className="space-y-4">
          <TrainerInfo t={mine} status={link.status === "pending" ? "Дархост фиристода шуд. Тренер онро тасдиқ мекунад." : "Тренери шумо"} />
          <EndButton pending={link.status === "pending"} />
        </Card>
      ) : (
        <>
          <Card className="space-y-3">
            <h2 className="sec-title">Рамзи тренер доред?</h2>
            <CodeSearch />
          </Card>
          <section aria-labelledby="list-h" className="space-y-3">
            <h2 id="list-h" className="sec-title">Ё аз рӯйхат интихоб кунед</h2>
            {trainers?.length ? (
              <ul className="card divide-y divide-line">
                {trainers.map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3 p-4">
                    <TrainerInfo t={t} />
                    <RequestButton trainerId={t.id} />
                  </li>
                ))}
              </ul>
            ) : <Card className="text-fg-muted">Ҳоло дар рӯйхат тренер нест. Бе тренер ҳам ҳамаи нақша кор мекунад.</Card>}
          </section>
        </>
      )}
    </div>
  );
}
