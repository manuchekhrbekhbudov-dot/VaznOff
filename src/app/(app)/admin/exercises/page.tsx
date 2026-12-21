import Link from "next/link";
import { buttonClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EQUIPMENT_LABEL } from "@/lib/labels";
import { MUSCLE_LABEL } from "@/lib/training/labels";

export const metadata = { title: "Машқҳо — админ" };

export default async function AdminExercises() {
  await requireUser(["admin"]);
  const supabase = await createClient();
  const { data } = await supabase.from("exercises")
    .select("id, slug, name_tj, muscle_group, equipment, active, video_url, image_url").order("muscle_group").order("name_tj");
  const list = data ?? [];
  const noMedia = list.filter((e) => e.active && !e.video_url && !e.image_url).length;
  return (
    <div className="space-y-4">
      <Link href="/admin" className="tap text-sm font-semibold text-brand-ink underline">← Панели админ</Link>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Машқҳо</h1>
          <p className="text-sm text-fg-muted">{list.length} машқ · {noMedia} бе видео ё акс</p>
        </div>
        <Link href="/admin/exercises/new" className={buttonClass("primary", "w-auto shrink-0")}>+ Машқи нав</Link>
      </div>
      <ul className="grid gap-2">
        {list.map((e) => (
          <li key={e.id}>
            <Link href={`/admin/exercises/${e.id}`} className={`flex items-center justify-between gap-3 rounded-2xl p-3 ring-1 ring-line ${e.active ? "bg-surface" : "bg-muted text-fg-subtle"}`}>
              <span className="min-w-0">
                <span className="block font-semibold">{e.name_tj}{!e.active && " (пинҳон)"}</span>
                <span className="block text-sm text-fg-subtle">{MUSCLE_LABEL[e.muscle_group]} · {EQUIPMENT_LABEL[e.equipment]}</span>
              </span>
              <span className="shrink-0 text-xs font-semibold">{e.video_url || e.image_url ? "🎬 ҳаст" : <span className="text-warn-ink">админ пур кунад</span>}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
