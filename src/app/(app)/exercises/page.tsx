import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getLibrary } from "@/lib/data/training";
import { EQUIPMENT_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { MUSCLE_LABEL } from "@/lib/training/labels";
import { ExerciseFigure, hasExerciseFigure } from "@/components/ExerciseFigure";
import { ExerciseThumb } from "@/components/ExerciseThumb";
import { FigureZoom } from "@/components/FigureZoom";
import { PauseOffscreen } from "@/components/PauseOffscreen";
import { IconChevron, IconExpand } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { COOLDOWN_STEPS, warmupSteps } from "@/lib/training/plan";
import { STEP_HOW, stepFigure } from "@/lib/training/step-figures";
import { techniqueSteps } from "@/lib/training/technique";

export const metadata = { title: "Китобхонаи машқҳо" };

const GROUPS = ["legs", "chest", "back", "shoulders", "arms", "core"] as const;
/** Чипи «Гармкунӣ ва кашиш» (на гурӯҳи мушакҳо) ва «Кардио» (аз рӯи намуд) */
const WARM = "warm", CARDIO = "cardio";

/** Ҳаракатҳои гармкунӣ ва кашиш — ҳамон қадамҳое, ки мизоҷ дар ҳар тренировка мебинад */
async function warmupMoves() {
  const blocks = [
    { title: "Гармкунӣ", note: "Пеш аз машқ, 10 дақиқа", steps: warmupSteps({ pain_areas: [] }) },
    { title: "Кашиш", note: "Пас аз машқ, 5 дақиқа", steps: COOLDOWN_STEPS },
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
      const [title, how] = line.split(" — ");
      return [{ slug, line, title, how, steps: lib ? [line, ...(tech.get(slug) ?? [])] : [line, ...STEP_HOW[slug]], href: lib ? `/exercises/${slug}` : undefined }];
    }),
  }));
}

export default async function ExercisesPage({ searchParams }: PageProps<"/exercises">) {
  await requireUser();
  const { exercises } = await getLibrary();
  const sp = await searchParams;
  const g = typeof sp.g === "string" && ([...GROUPS, WARM, CARDIO] as readonly string[]).includes(sp.g) ? sp.g : null;
  const isCardio = (e: { category: string }) => e.category === "cardio" || e.category === "hiit";
  const list = g === WARM ? [] : exercises
    .filter((e) => !g || (g === CARDIO ? isCardio(e) : e.muscle_group === g && !isCardio(e)))
    .sort((a, b) => a.name_tj.localeCompare(b.name_tj, "tg"));
  const warm = g === WARM ? await warmupMoves() : [];
  const chips = [["", "Ҳама"], [CARDIO, "Кардио"], ...GROUPS.map((x) => [x, MUSCLE_LABEL[x]]), [WARM, "Гармкунӣ ва кашиш"]] as const;
  return (
    <div className="space-y-4">
      <header>
        <h1 className="page-title">Китобхонаи машқҳо</h1>
        <p className="mt-1 text-fg-muted">{exercises.length} машқ бо техника, хатои маъмул ва варианти хона</p>
      </header>
      <nav className="scroll-row -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1" aria-label="Гурӯҳи мушакҳо">
        {chips.map(([key, label]) => (
          <Link key={key} href={key ? `/exercises?g=${key}` : "/exercises"} aria-current={(g ?? "") === key ? "page" : undefined} className="tab-chip">{label}</Link>
        ))}
      </nav>
      {warm.map((b) => (
        <section key={b.title} className="space-y-2.5" aria-labelledby={`wb-${b.title}`}>
          <div>
            <h2 id={`wb-${b.title}`} className="sec-title">{b.title}</h2>
            <p className="text-sm text-fg-muted">{b.note}</p>
          </div>
          <ul className="cascade card divide-y divide-line">
            {b.moves.map((m) => (
              <li key={m.slug}>
                {/* тамоми сатр тугма аст: ангушт занед — одамча калон мешавад */}
                <FigureZoom slug={m.slug} title={m.title} steps={m.steps} href={m.href} hint={false} className="flex items-center gap-3 p-2.5 pr-3.5">
                  <PauseOffscreen className="fig-comic h-[60px] w-[76px] shrink-0 overflow-hidden rounded-xl">
                    <ExerciseFigure slug={m.slug} label="" className="h-full w-full" />
                  </PauseOffscreen>
                  <span className="min-w-0 flex-1"><b className="block font-semibold leading-snug">{m.title}</b>{m.how && <span className="block text-sm text-fg-muted">{m.how}</span>}</span>
                  <IconExpand size={20} className="shrink-0 text-fg-subtle" />
                </FigureZoom>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {list.length > 0 && (
        <ul key={g ?? "all"} className="cascade card divide-y divide-line">
          {list.map((e) => (
            <li key={e.id}>
              <Link href={`/exercises/${e.slug}`} className="flex items-center gap-3 p-2.5 pr-3.5">
                <ExerciseThumb slug={e.slug} image={e.image_url} />
                <span className="min-w-0 flex-1">
                  <b className="block font-semibold leading-snug">{e.name_tj}</b>
                  <span className="block text-sm text-fg-muted">{EQUIPMENT_LABEL[e.equipment]}, {LEVEL_LABEL[e.level].toLowerCase()}</span>
                </span>
                <IconChevron size={18} className="shrink-0 text-fg-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
