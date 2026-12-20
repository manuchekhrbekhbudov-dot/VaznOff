import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getLibrary } from "@/lib/data/training";
import { EQUIPMENT_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { MUSCLE_LABEL } from "@/lib/training/labels";

export const metadata = { title: "Китобхонаи машқҳо" };

const GROUPS = ["legs", "chest", "back", "shoulders", "arms", "core", "full_body"] as const;

export default async function ExercisesPage({ searchParams }: PageProps<"/exercises">) {
  await requireUser();
  const { exercises } = await getLibrary();
  const sp = await searchParams;
  const g = typeof sp.g === "string" && (GROUPS as readonly string[]).includes(sp.g) ? sp.g : null;
  const list = exercises.filter((e) => !g || e.muscle_group === g).sort((a, b) => a.name_tj.localeCompare(b.name_tj, "tg"));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">Китобхонаи машқҳо</h1>
        <p className="text-slate-600">{exercises.length} машқ бо техникаи дуруст ва машқҳои ивазкунанда</p>
      </div>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Гурӯҳи мушакҳо">
        <Link href="/exercises" className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ring-1 ${!g ? "bg-green-600 text-white ring-green-600" : "bg-white ring-slate-300"}`}>Ҳама</Link>
        {GROUPS.map((x) => (
          <Link key={x} href={`/exercises?g=${x}`}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ring-1 ${g === x ? "bg-green-600 text-white ring-green-600" : "bg-white ring-slate-300"}`}>
            {MUSCLE_LABEL[x]}
          </Link>
        ))}
      </nav>
      <ul className="grid gap-2">
        {list.map((e) => (
          <li key={e.id}>
            <Link href={`/exercises/${e.slug}`} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 active:bg-slate-50">
              <span className="min-w-0">
                <span className="block font-semibold">{e.name_tj}</span>
                <span className="block text-sm text-slate-500">{MUSCLE_LABEL[e.muscle_group]} · {EQUIPMENT_LABEL[e.equipment]} · {LEVEL_LABEL[e.level]}</span>
              </span>
              <span aria-hidden="true" className="text-slate-400">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
