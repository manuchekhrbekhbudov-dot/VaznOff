import { requireUser } from "@/lib/auth";
import { getLibrary } from "@/lib/data/training";
import { COOLDOWN_STEPS, warmupSteps } from "@/lib/training/plan";
import { sectionOf } from "@/lib/training/sections";
import { STEP_HOW, stepFigure } from "@/lib/training/step-figures";
import { techniqueSteps } from "@/lib/training/technique";
import { LibraryList, type Row, type WarmBlock } from "./LibraryList";

export const metadata = { title: "Китобхонаи машқҳо" };

const LEVEL_ORDER = { beginner: 0, intermediate: 1, advanced: 2 } as const;
const planOrder = (use: string | null | undefined) => (use === "none" ? 2 : use === "extra" ? 1 : 0);

/** Ҳаракатҳои гармкунӣ ва кашиш — ҳамон қадамҳое, ки мизоҷ дар ҳар тренировка мебинад */
function warmupMoves(lib: readonly { slug: string; technique: string }[]): WarmBlock[] {
  return [
    { title: "Гармкунӣ", note: "Пеш аз машқ, 10 дақиқа", steps: warmupSteps({ pain_areas: [] }) },
    { title: "Кашиш", note: "Пас аз машқ, 5 дақиқа", steps: COOLDOWN_STEPS },
  ].map(({ title, note, steps }) => ({
    title, note,
    moves: steps.flatMap((line) => {
      const slug = stepFigure(line);
      if (!slug) return [];
      const [name, how] = line.split(" — ");
      // «Нишасту хез» ва «Кӯпрук аз кос» дар китобхона техникаи худро доранд
      return [STEP_HOW[slug] ? { slug, title: name, how, steps: [line, ...STEP_HOW[slug]] }
        : { slug, title: name, how, steps: [line, ...techniqueSteps(lib.find((e) => e.slug === slug)?.technique)], href: `/exercises/${slug}` }];
    }),
  }));
}

export default async function ExercisesPage() {
  await requireUser();
  const { exercises } = await getLibrary();
  // аввал машқҳои осон, дар байни онҳо аввал машқҳои барнома, баъд аз рӯи алифбо
  const rows = exercises
    .toSorted((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || planOrder(a.plan_use) - planOrder(b.plan_use) || a.name_tj.localeCompare(b.name_tj, "tg"))
    .map((e): Row => ({ slug: e.slug, name: e.name_tj, alt: e.name_alt, gear: e.equipment, level: e.level, section: sectionOf(e), image: e.image_url ?? null }));
  return (
    <div className="space-y-4">
      <header>
        <h1 className="page-title">Китобхонаи машқҳо</h1>
        <p className="mt-1 text-fg-muted">{rows.length} машқ бо техника, хатои маъмул ва варианти хона</p>
      </header>
      <LibraryList rows={rows} warm={warmupMoves(exercises)} />
    </div>
  );
}
