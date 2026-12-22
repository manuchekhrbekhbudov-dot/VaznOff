import Link from "next/link";
import { buttonClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EQUIPMENT_LABEL } from "@/lib/labels";
import { MUSCLE_LABEL } from "@/lib/training/labels";
import { BackLink } from "@/components/BackLink";
import { IconCamera, IconPlus } from "@/components/icons";

export const metadata = { title: "Машқҳо — админ" };

export default async function AdminExercises() {
  await requireUser(["admin"]);
  const supabase = await createClient();
  const { data } = await supabase.from("exercises")
    .select("*").order("muscle_group").order("name_tj");
  const list = data ?? [];
  const noMedia = list.filter((e) => e.active && !e.video_url && !e.image_url).length;
  const noSource = list.filter((e) => e.active && e.verified === false).length;
  return (
    <div className="space-y-4">
      <BackLink href="/admin">Панели админ</BackLink>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Машқҳо</h1>
          <p className="text-sm text-fg-muted">{list.length} машқ · {noMedia} бе видео ё акс</p>
          {noSource > 0 && <p className="text-sm text-warn-ink">{noSource} машқ бе манбаъ (MET): ба мизоҷон нишон дода намешавад</p>}
        </div>
        <Link href="/admin/exercises/new" className={buttonClass("primary", "w-auto shrink-0")}><IconPlus size={18} /> Машқи нав</Link>
      </div>
      <ul className="card divide-y divide-line px-4">
        {list.map((e) => (
          <li key={e.id}>
            <Link href={`/admin/exercises/${e.id}`} className={`flex min-h-14 items-center justify-between gap-3 py-2.5 ${e.active ? "" : "text-fg-subtle"}`}>
              <span className="min-w-0">
                <span className="block font-semibold">{e.name_tj}{!e.active && " (пинҳон)"}</span>
                <span className="block text-sm text-fg-subtle">{MUSCLE_LABEL[e.muscle_group]} · {EQUIPMENT_LABEL[e.equipment]}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-xs font-semibold">
                {e.verified === false && <span className="text-danger-ink">бе манбаъ</span>}
                {e.video_url || e.image_url ? <span className="inline-flex items-center gap-1 text-brand-ink"><IconCamera size={16} /> ҳаст</span> : <span className="text-warn-ink">админ пур кунад</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
