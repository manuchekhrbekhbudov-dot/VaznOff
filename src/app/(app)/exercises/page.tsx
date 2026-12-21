import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getLibrary } from "@/lib/data/training";
import { EQUIPMENT_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { MUSCLE_LABEL } from "@/lib/training/labels";
import { ExerciseFigure, hasExerciseFigure } from "@/components/ExerciseFigure";
import { PauseOffscreen } from "@/components/PauseOffscreen";

export const metadata = { title: "Китобхонаи машқҳо" };

const CHIP = "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition duration-200 ease-premium active:scale-95";
const CHIP_ON = "text-white shadow-[var(--brand-glow)] [background:var(--brand-grad)]";
const CHIP_OFF = "bg-surface text-fg-muted shadow-1 ring-1 ring-line-strong hover:text-brand-ink hover:ring-brand-line";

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
        <p className="text-fg-muted">{exercises.length} машқ бо техникаи дуруст ва машқҳои ивазкунанда</p>
      </div>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 pt-1" aria-label="Гурӯҳи мушакҳо">
        <Link href="/exercises" aria-current={!g ? "page" : undefined} className={`${CHIP} ${!g ? CHIP_ON : CHIP_OFF}`}>Ҳама</Link>
        {GROUPS.map((x) => (
          <Link key={x} href={`/exercises?g=${x}`}
            aria-current={g === x ? "page" : undefined} className={`${CHIP} ${g === x ? CHIP_ON : CHIP_OFF}`}>
            {MUSCLE_LABEL[x]}
          </Link>
        ))}
      </nav>
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {list.map((e) => (
          <li key={e.id}>
            <Link href={`/exercises/${e.slug}`} className="card group flex items-center gap-3 p-2.5 pr-4 transition duration-200 ease-premium hover:-translate-y-0.5 active:scale-[0.99]">
              {hasExerciseFigure(e.slug) && (
                <PauseOffscreen className="fig-stage h-16 w-20 shrink-0 rounded-xl p-0.5 ring-1 ring-line">
                  <ExerciseFigure slug={e.slug} label="" className="h-full w-full" />
                </PauseOffscreen>
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{e.name_tj}</span>
                <span className="block text-sm text-fg-subtle">{MUSCLE_LABEL[e.muscle_group]} · {EQUIPMENT_LABEL[e.equipment]} · {LEVEL_LABEL[e.level]}</span>
              </span>
              <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-fg-subtle transition group-hover:bg-brand-soft group-hover:text-brand-ink">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
