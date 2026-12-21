import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getLibrary } from "@/lib/data/training";
import { createClient } from "@/lib/supabase/server";
import { EQUIPMENT_LABEL, LEVEL_LABEL, PAIN_LABEL } from "@/lib/labels";
import { CATEGORY_LABEL, MUSCLE_LABEL } from "@/lib/training/labels";
import { Alert, Card } from "@/components/ui";
import { ExerciseFigure, hasExerciseFigure } from "@/components/ExerciseFigure";

export async function generateMetadata({ params }: PageProps<"/exercises/[slug]">) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("exercises").select("name_tj").eq("slug", slug).maybeSingle();
  return { title: data?.name_tj ?? "Машқ" };
}

export default async function ExercisePage({ params }: PageProps<"/exercises/[slug]">) {
  const user = await requireUser();
  const { slug } = await params;
  const supabase = await createClient();
  const { data: e } = await supabase.from("exercises").select("*").eq("slug", slug).eq("active", true).maybeSingle();
  if (!e) notFound();
  const lib = await getLibrary();
  const subs = lib.substitutes.filter((s) => s.exercise_id === e.id)
    .map((s) => ({ ...s, ex: lib.exercises.find((x) => x.id === s.substitute_id) }))
    .filter((s) => s.ex);

  // таърихи вазнҳои худи мизоҷ
  const { data: history } = user.role === "client" && e.uses_weight
    ? await supabase.from("exercise_logs").select("log_date, weight_kg, rating")
        .eq("client_id", user.id).eq("exercise_id", e.id).order("log_date", { ascending: false }).limit(10)
    : { data: null };

  return (
    <div className="space-y-4">
      <Link href="/exercises" className="tap text-sm font-semibold text-brand-ink underline">← Ҳамаи машқҳо</Link>
      <div>
        <h1 className="text-2xl font-extrabold">{e.name_tj}</h1>
        {e.name_alt && <p className="text-fg-subtle">{e.name_alt}</p>}
      </div>
      {e.video_url ? (
        <video src={e.video_url} controls playsInline preload="metadata" className="w-full rounded-2xl bg-black" />
      ) : e.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={e.image_url} alt={e.name_tj} className="w-full rounded-2xl" />
      ) : hasExerciseFigure(e.slug) ? (
        <figure className="space-y-1">
          <ExerciseFigure slug={e.slug} label={`Намунаи машқ: ${e.name_tj} — аз ҳолати аввал то охир`}
            className="fig-stage aspect-[4/3] w-full rounded-3xl p-2 ring-1 ring-line" />
          <figcaption className="text-center text-xs text-fg-subtle">Намунаи ҳаракат (расми нақшавӣ). Видео ҳоло нест — админ илова мекунад.</figcaption>
        </figure>
      ) : (
        <div className="rounded-2xl bg-muted p-6 text-center text-sm text-fg-subtle">Видео ва акс ҳоло нест — админ илова мекунад</div>
      )}
      <Card className="space-y-2 text-sm">
        <p><b>Гурӯҳи мушакҳо:</b> {MUSCLE_LABEL[e.muscle_group]}</p>
        <p><b>Асбоб:</b> {EQUIPMENT_LABEL[e.equipment]} · <b>Сатҳ:</b> {LEVEL_LABEL[e.level]} · {CATEGORY_LABEL[e.category]}</p>
        <p><b>Намуд:</b> {e.size === "big" ? "машқи калон (+2 кг)" : "машқи хурд (+1 кг)"}</p>
        {e.stresses.length > 0 && <p><b>Эҳтиёт:</b> ба {e.stresses.map((s) => PAIN_LABEL[s].toLowerCase()).join(", ")} бор меорад</p>}
        {e.high_impact && <Alert tone="warn">Машқи ҷаҳишдор — дар барномаи сабук дода намешавад.</Alert>}
      </Card>
      <Card className="space-y-2">
        <h2 className="text-lg font-bold">Техникаи дуруст</h2>
        <p className="leading-relaxed text-fg">{e.technique}</p>
      </Card>
      {subs.length > 0 && (
        <Card className="space-y-2">
          <h2 className="text-lg font-bold">Машқҳои ивазкунанда</h2>
          <ul className="space-y-1">
            {subs.map((s) => (
              <li key={s.substitute_id + String(s.pain)}>
                <Link href={`/exercises/${s.ex!.slug}`} className="tap font-semibold text-brand-ink underline">{s.ex!.name_tj}</Link>
                <span className="text-sm text-fg-muted"> — {s.pain ? `ҳангоми дарди ${PAIN_LABEL[s.pain].toLowerCase()}` : "ивази умумӣ"}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {history && history.length > 0 && (
        <Card className="space-y-2">
          <h2 className="text-lg font-bold">Вазнҳои шумо</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {history.map((h) => (
              <li key={h.log_date} className="flex justify-between py-1.5">
                <span>{h.log_date.split("-").reverse().join(".")}</span>
                <span className="font-semibold">{h.weight_kg ?? "—"} кг</span>
                <span className="text-fg-subtle">{h.rating === "easy" ? "Осон" : h.rating === "hard" ? "Душвор" : h.rating === "ok" ? "Мӯътадил" : ""}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
