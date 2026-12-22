import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getLibrary } from "@/lib/data/training";
import { EQUIPMENT_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { MUSCLE_LABEL } from "@/lib/training/labels";
import { ExerciseFigure, hasExerciseFigure } from "@/components/ExerciseFigure";
import { PauseOffscreen } from "@/components/PauseOffscreen";
import { FigureZoom } from "@/components/FigureZoom";
import { createClient } from "@/lib/supabase/server";
import { COOLDOWN_STEPS, warmupSteps } from "@/lib/training/plan";
import { STEP_HOW, stepFigure } from "@/lib/training/step-figures";
import { techniqueSteps } from "@/lib/training/technique";

export const metadata = { title: "Китобхонаи машқҳо" };

const CHIP = "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition duration-200 ease-premium active:scale-95";
const CHIP_ON = "text-white shadow-[var(--brand-glow)] [background:var(--brand-grad)]";
const CHIP_OFF = "bg-surface text-fg-muted shadow-1 ring-1 ring-line-strong hover:text-brand-ink hover:ring-brand-line";

const GROUPS = ["legs", "chest", "back", "shoulders", "arms", "core", "full_body"] as const;
/** Чипи «Гармкунӣ ва кашиш» (на гурӯҳи мушакҳо) */
const WARM = "warm";

/** Ҳаракатҳои гармкунӣ ва кашиш — ҳамон қадамҳое, ки мизоҷ дар ҳар тренировка мебинад */
async function warmupMoves() {
  const blocks = [
    { title: "Гармкунӣ", note: "Пеш аз машқ, 10 дақиқа", steps: warmupSteps({ pain_areas: [] }) },
    { title: "Кашиш", note: "Пас аз машқ, 10 дақиқа", steps: COOLDOWN_STEPS },
  ];
  // «Нишасту хез» ва «Кӯпрук аз кос» дар китобхона техникаи худро доранд
  const libSlugs = blocks.flatMap((b) => b.steps.map(stepFigure)).filter((x): x is string => !!x && !STEP_HOW[x]);
  const supabase = await createClient();
  const { data } = await supabase.from("exercises").select("slug, technique").in("slug", libSlugs);
  const tech = new Map((data ?? []).map((e) => [e.slug as string, techniqueSteps(e.technique as string | null)]));
  return blocks.map((b) => ({
    ...b,
    moves: b.steps.flatMap((line) => {
      const slug = stepFigure(line);
      if (!slug || !hasExerciseFigure(slug)) return [];
      const lib = !STEP_HOW[slug];
      return [{ slug, line, title: line.split(" — ")[0], steps: lib ? [line, ...(tech.get(slug) ?? [])] : [line, ...STEP_HOW[slug]], href: lib ? `/exercises/${slug}` : undefined }];
    }),
  }));
}

export default async function ExercisesPage({ searchParams }: PageProps<"/exercises">) {
  await requireUser();
  const { exercises } = await getLibrary();
  const sp = await searchParams;
  const g = typeof sp.g === "string" && ([...GROUPS, WARM] as readonly string[]).includes(sp.g) ? sp.g : null;
  const list = g === WARM ? [] : exercises.filter((e) => !g || e.muscle_group === g).sort((a, b) => a.name_tj.localeCompare(b.name_tj, "tg"));
  const warm = g === WARM ? await warmupMoves() : [];
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">Китобхонаи машқҳо</h1>
        <p className="text-fg-muted">{exercises.length} машқ бо техникаи дуруст ва машқҳои ивазкунанда</p>
      </div>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 pt-1" aria-label="Гурӯҳи мушакҳо">
        <Link href="/exercises" aria-current={!g ? "page" : undefined} className={`${CHIP} ${!g ? CHIP_ON : CHIP_OFF}`}>Ҳама</Link>
        <Link href={`/exercises?g=${WARM}`} aria-current={g === WARM ? "page" : undefined} className={`${CHIP} ${g === WARM ? CHIP_ON : CHIP_OFF}`}>Гармкунӣ ва кашиш</Link>
        {GROUPS.map((x) => (
          <Link key={x} href={`/exercises?g=${x}`}
            aria-current={g === x ? "page" : undefined} className={`${CHIP} ${g === x ? CHIP_ON : CHIP_OFF}`}>
            {MUSCLE_LABEL[x]}
          </Link>
        ))}
      </nav>
      {warm.map((b) => (
        <section key={b.title} className="space-y-2.5" aria-labelledby={`wb-${b.title}`}>
          <div>
            <h2 id={`wb-${b.title}`} className="text-lg font-extrabold">{b.title}</h2>
            <p className="text-sm text-fg-muted">{b.note}</p>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {b.moves.map((m) => (
              <li key={m.slug}>
                {/* тамоми корт тугма аст: ангушт занед — одамча калон мешавад */}
                <FigureZoom slug={m.slug} title={m.title} steps={m.steps} href={m.href} hint={false}
                  className="card group flex items-center gap-3 p-2.5 pr-4 transition duration-200 ease-premium hover:-translate-y-0.5 active:scale-[0.99]">
                  <PauseOffscreen className="fig-comic h-16 w-20 shrink-0 overflow-hidden rounded-xl p-0.5 ring-1 ring-line">
                    <ExerciseFigure slug={m.slug} label="" className="h-full w-full" />
                  </PauseOffscreen>
                  <span className="min-w-0 flex-1 font-semibold">{m.line}</span>
                  <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-fg-subtle transition group-hover:bg-brand-soft group-hover:text-brand-ink">⤢</span>
                </FigureZoom>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {list.length > 0 && <ul className="grid gap-2.5 sm:grid-cols-2">
        {list.map((e) => (
          <li key={e.id}>
            <Link href={`/exercises/${e.slug}`} className="card group flex items-center gap-3 p-2.5 pr-4 transition duration-200 ease-premium hover:-translate-y-0.5 active:scale-[0.99]">
              {hasExerciseFigure(e.slug) && (
                <PauseOffscreen className="fig-comic h-16 w-20 shrink-0 rounded-xl p-0.5 ring-1 ring-line">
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
      </ul>}
    </div>
  );
}
