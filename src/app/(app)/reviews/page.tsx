import Link from "@/components/AppLink";
import { getCurrentUserOrNull } from "@/lib/auth";
import { getClientProfile } from "@/lib/data/client";
import { finisherResult, publicReviews } from "@/lib/data/reviews";
import { publicName } from "@/lib/review";
import { createClient } from "@/lib/supabase/server";
import { InfoPage } from "@/components/InfoPage";
import { Average, ReviewCard } from "@/components/ReviewCard";
import { buttonClass } from "@/components/ui";
import { MyReview, type OwnReview } from "./MyReview";

export const metadata = { title: "Отзывҳои мизоҷон", description: "Отзыви мизоҷоне, ки бо VaznOff ба вазни мақсад расиданд." };

/** Формаи отзыв ё отзыви худи мизоҷ. null — ӯ ҳоло ба мақсад нарасидааст. */
async function loadMine(id: string): Promise<{ own: OwnReview | null; result: { lostKg: number; weeks: number } | null } | null> {
  const supabase = await createClient();
  const [p, { data: own, error }] = await Promise.all([
    getClientProfile(id),
    supabase.from("reviews").select("rating, body, show_name, lost_kg, weeks, status").eq("client_id", id).maybeSingle(),
  ]);
  if (!p || error) return null;
  const r = finisherResult(p);
  if (!own && !r) return null;
  return { own: own as OwnReview | null, result: r && !r.doubt ? { lostKg: r.lostKg, weeks: r.weeks } : null };
}

/** Отзывҳо барои ҳама: меҳмон ҳам мебинад. Навиштан танҳо барои касе, ки ба мақсад расид. */
export default async function ReviewsPage() {
  const user = await getCurrentUserOrNull();
  const [{ list, count, average }, mine] = await Promise.all([
    publicReviews(),
    user?.role === "client" && user.status === "active" ? loadMine(user.id) : null,
  ]);
  return (
    <InfoPage title="Отзывҳои мизоҷон" lead="Инҳоро мизоҷоне навиштаанд, ки бо VaznOff ба вазни мақсад расиданд.">
      {mine && <MyReview key={mine.own ? "own" : "new"} name={publicName(user!.full_name)} {...mine} />}
      {count ? (
        <section aria-label="Отзывҳо" className="space-y-4">
          <Average average={average} count={count} />
          <ul className="space-y-3">{list.map((r, i) => <li key={i}><ReviewCard r={r} /></li>)}</ul>
        </section>
      ) : <p className="card p-4 text-fg-muted">Ҳоло отзыв нест. Аввалинро касе мемонад, ки ба мақсад мерасад.</p>}
      <p className="text-sm text-fg-muted">Отзывро танҳо касе монда метавонад, ки дар барнома ба мақсад расид. Барои баҳои паст онро пинҳон намекунем.</p>
      {!user && <Link href="/signup" className={buttonClass("primary")}>Сабти ном — ройгон</Link>}
    </InfoPage>
  );
}
