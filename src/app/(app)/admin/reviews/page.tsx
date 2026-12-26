import Link from "@/components/AppLink";
import { requireUser } from "@/lib/auth";
import { getClientProfile } from "@/lib/data/client";
import { finisherResult } from "@/lib/data/reviews";
import { dec } from "@/lib/format";
import { formatDateTj } from "@/lib/labels";
import { waitReason } from "@/lib/review";
import { createAdminClient } from "@/lib/supabase/admin";
import { BackLink } from "@/components/BackLink";
import { Stars } from "@/components/ReviewCard";
import { ReviewActions } from "./ReviewActions";

export const metadata = { title: "Отзывҳо — админ" };

export default async function AdminReviews() {
  await requireUser(["admin"]);
  const { data } = await createAdminClient().from("reviews")
    .select("*, profile:profiles!inner(full_name, status)").order("updated_at", { ascending: false }).limit(300).throwOnError();
  const rows = await Promise.all((data ?? []).map(async (r) => {
    const p = r.status === "waiting" ? await getClientProfile(r.client_id) : null;
    return { ...r, why: p && waitReason(finisherResult(p), r.body) };
  }));
  const groups = [
    { id: "waiting", title: "Интизори тасдиқ", empty: "Отзыви интизор нест." },
    { id: "shown", title: "Дар сайт", empty: "Ҳоло отзыв нест." },
    { id: "hidden", title: "Пинҳон", empty: null },
  ].map((g) => ({ ...g, list: rows.filter((r) => r.status === g.id) }));
  return (
    <div className="space-y-6">
      <BackLink href="/admin">Панели админ</BackLink>
      <header>
        <h1 className="page-title">Отзывҳо</h1>
        <p className="mt-2 text-fg-muted">Отзыв одатан худаш ба сайт мебарояд. Тасдиқи шумо танҳо вақте лозим аст, ки натиҷа нобовар бошад ё дар матн калимаи қабеҳ бошад. Барои баҳои паст отзывро пинҳон накунед: ба сайте, ки танҳо таъриф дорад, бовар намекунанд.</p>
      </header>
      {groups.map((g) => (g.list.length > 0 || g.empty) && (
        <section key={g.id} aria-labelledby={`r-${g.id}`} className="space-y-3">
          <h2 id={`r-${g.id}`} className="sec-title">{g.title} ({g.list.length})</h2>
          {g.list.length ? (
            <ul className="space-y-3">
              {g.list.map((r) => (
                <li key={r.client_id} className="card space-y-3 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <Stars value={r.rating} />
                    <span className="text-xs text-fg-subtle">{formatDateTj(new Date(r.updated_at))}</span>
                  </div>
                  <p translate="no" className="whitespace-pre-line [overflow-wrap:anywhere]">{r.body}</p>
                  <div className="text-sm text-fg-muted">
                    <p><Link href={`/admin/users/${r.client_id}`} className="link" translate="no">{r.profile.full_name}</Link></p>
                    <p>{r.show_name ? "Бо ном" : "Бе ном"}{r.lost_kg != null && <span>{`, −${dec(Number(r.lost_kg))} кг дар ${r.weeks} ҳафта`}</span>}</p>
                    {r.why && <p className="font-semibold text-warn-ink">{r.why}</p>}
                    {r.profile.status === "blocked" && <p className="font-semibold text-danger-ink">Аккаунт баста аст: отзыв дар сайт нест</p>}
                  </div>
                  <ReviewActions id={r.client_id} version={r.updated_at} status={r.status} />
                </li>
              ))}
            </ul>
          ) : <p className="card p-4 text-fg-muted">{g.empty}</p>}
        </section>
      ))}
    </div>
  );
}
