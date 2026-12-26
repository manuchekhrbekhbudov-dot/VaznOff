import Link from "@/components/AppLink";
import { buttonClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { one } from "@/lib/admin-search";
import { EQUIPMENT_LABEL } from "@/lib/labels";
import { MUSCLE_LABEL } from "@/lib/training/labels";
import type { Tables } from "@/lib/database.types";
import { IconCamera, IconPlus } from "@/components/icons";

export const metadata = { title: "Машқҳо — админ" };

type Row = Tables<"exercises">;
const TABS: [key: string, label: string, test: (e: Row) => boolean][] = [
  ["", "Ҳама", (e) => e.active],
  ["nomedia", "Бе видео ва акс", (e) => e.active && !e.video_url && !e.image_url],
  ["nosource", "Бе манбаъ", (e) => e.active && e.verified === false],
  ["hidden", "Пинҳон", (e) => !e.active],
];

export default async function AdminExercises({ searchParams }: PageProps<"/admin/exercises">) {
  await requireUser(["admin"]);
  const f = one((await searchParams).f);
  const { data } = await (await createClient()).from("exercises").select("*").order("muscle_group").order("name_tj").throwOnError();
  const all = data ?? [];
  const tab = TABS.find(([k]) => k === f) ?? TABS[0];
  const list = all.filter(tab[2]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Машқҳо</h1>
        <Link href="/admin/exercises/new" className={buttonClass("primary", "w-auto shrink-0")}><IconPlus size={18} /> Машқи нав</Link>
      </div>
      <nav className="scroll-row -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1" aria-label="Гурӯҳи машқҳо">
        {TABS.map(([k, label, test]) => (
          <Link key={k} href={k ? `/admin/exercises?f=${k}` : "/admin/exercises"} aria-current={tab[0] === k ? "page" : undefined} className="tab-chip">
            <span>{label}</span>&nbsp;<span className="font-normal opacity-85">{all.filter(test).length}</span>
          </Link>
        ))}
      </nav>
      {tab[0] === "nosource" && list.length > 0 && <p className="text-sm text-fg-muted">То MET ва рамзи Compendium навишта нашавад, ин машқҳо ба мизоҷон намоён нестанд.</p>}
      {tab[0] === "nomedia" && list.length > 0 && <p className="text-sm text-fg-muted">То видео ё акс бор нашавад, мизоҷ одамчаи ҷунбандаро мебинад.</p>}
      {list.length ? (
        <ul className="card divide-y divide-line px-4">
          {list.map((e) => (
            <li key={e.id}>
              <Link href={`/admin/exercises/${e.id}`} className="flex min-h-14 items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <b className="block font-semibold leading-snug">{e.name_tj}</b>
                  <span className="block text-sm text-fg-muted"><span>{MUSCLE_LABEL[e.muscle_group]}</span>, <span>{EQUIPMENT_LABEL[e.equipment]}</span></span>
                  {e.verified === false && <span className="block text-sm font-semibold text-danger-ink">бе манбаъ, ба мизоҷон намоён нест</span>}
                </span>
                {(e.video_url || e.image_url) && <IconCamera size={20} className="shrink-0 text-brand-ink" aria-label="Видео ё акс ҳаст" />}
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="card p-4 text-fg-muted">Ин ҷо чизе нест.</p>}
    </div>
  );
}
