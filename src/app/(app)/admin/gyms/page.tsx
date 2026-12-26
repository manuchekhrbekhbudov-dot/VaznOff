import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { BackLink } from "@/components/BackLink";
import { Fold } from "@/components/Fold";
import { GymForm } from "./GymForm";

export const metadata = { title: "Залҳо — админ" };

const count = (x: { count: number }[] | null) => x?.[0]?.count ?? 0;

export default async function AdminGyms() {
  await requireUser(["admin"]);
  const { data } = await createAdminClient().from("gyms")
    .select("id, name, approved, city_id, city:cities(name), author:profiles!gyms_created_by_fk(full_name), clients:client_profiles(count), trainers:trainer_profiles(count)")
    .is("merged_into_id", null).order("city_id").order("name").throwOnError();
  const gyms = (data ?? []).map((g) => ({ ...g, people: count(g.clients) + count(g.trainers) }));
  const groups = [
    { id: "new", title: "Интизори тасдиқ", list: gyms.filter((g) => !g.approved), empty: "Зали нав нест." },
    { id: "ok", title: "Дар рӯйхат", list: gyms.filter((g) => g.approved), empty: "Ҳоло зал нест. Мизоҷ ва тренер зали худро ҳангоми сабти ном менависанд, ва он ин ҷо пайдо мешавад." },
  ];
  return (
    <div className="space-y-6">
      <BackLink href="/admin">Панели админ</BackLink>
      <header>
        <h1 className="page-title">Залҳо</h1>
        <p className="mt-2 text-fg-muted">Зали навро корбар ҳангоми сабти ном менависад. То тасдиқ онро танҳо худаш мебинад.</p>
      </header>
      {groups.map((s) => (
        <section key={s.id} aria-labelledby={`g-${s.id}`} className="space-y-3">
          <h2 id={`g-${s.id}`} className="sec-title">{s.title} ({s.list.length})</h2>
          {s.list.length ? (
            <div className="card divide-y divide-line overflow-hidden">
              {s.list.map((g) => (
                <Fold key={g.id} id={`gym-${g.id}`} title={<span translate="no">{g.name}</span>}
                  sub={<><span data-xl="city">{g.city?.name}</span><span>, {g.people} корбар</span></>}>
                  {!g.approved && g.author && <p className="pb-3 text-sm text-fg-muted">Навишт: <span translate="no">{g.author.full_name}</span></p>}
                  <GymForm id={g.id} name={g.name} approved={g.approved} others={gyms.filter((x) => x.city_id === g.city_id && x.id !== g.id).map((x) => ({ id: x.id, name: x.name }))} />
                </Fold>
              ))}
            </div>
          ) : <p className="card p-4 text-fg-muted">{s.empty}</p>}
        </section>
      ))}
    </div>
  );
}
