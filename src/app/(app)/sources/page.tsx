import type { ReactNode } from "react";
import { BackLink } from "@/components/BackLink";
import { IconBook, IconChevron, IconDumbbell, IconFood, IconHeart, IconScale, type IconProps } from "@/components/icons";
import { libraryName } from "@/i18n/library-name";
import { getLocale } from "@/i18n/server";
import { getLibrarySources, type LibraryName } from "@/lib/data/sources";
import { dec } from "@/lib/format";
import { RULE_GROUPS, type Rule, type RuleGroup } from "@/lib/sources";

export const metadata = { title: "Манбаъҳо" };

const GROUP_ICON: Record<RuleGroup["id"], (p: IconProps) => ReactNode> = { energy: IconScale, food: IconFood, exercise: IconDumbbell, health: IconHeart };

function RuleRow({ r }: { r: Rule }) {
  return (
    <li className="space-y-1 py-4">
      <p className="text-sm text-fg-muted">{r.what}</p>
      <p className="font-display text-lg font-bold leading-snug">{r.value}</p>
      {r.note && <p className="text-sm text-fg-muted">{r.note}</p>}
      <ul className="flex flex-wrap gap-x-4">
        {r.sources.map((s) => (
          <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="tap text-sm font-semibold text-brand-ink underline">{s.name}</a></li>
        ))}
      </ul>
    </li>
  );
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group card px-4 min-[400px]:px-5">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 font-semibold">
        {title} <IconChevron size={18} className="shrink-0 text-fg-subtle transition-transform group-open:rotate-90" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

/** Аз куҷост ҳар рақам: қоидаҳо, MET-и машқҳо ва калорияи маҳсулот. Барои меҳмон ҳам кушода аст. */
export default async function SourcesPage() {
  const [{ mets, products }, locale] = await Promise.all([getLibrarySources(), getLocale()]);
  // меҳмон ҳам ин саҳифаро мебинад: номҳоро худи сервер ба русӣ ва англисӣ медиҳад
  const nameOf = (x: LibraryName) => libraryName(x.tg, x.alt, locale);
  const foods = products.map((f) => ({ ...f, name: nameOf(f) }));
  if (locale !== "tg") foods.sort((a, b) => a.name.localeCompare(b.name, locale));
  const keep = locale === "tg" ? undefined : "no" as const;
  return (
    <div className="space-y-6">
      <BackLink href="/">Ба саҳифаи асосӣ</BackLink>
      <div>
        <h1 className="page-title">Манбаъҳо</h1>
        <p className="mt-2 text-fg-muted">Ҳар рақам дар VaznOff аз манбаи илмӣ ё расмӣ гирифта шудааст. Он ҷо, ки қоидаи худи мост ё рақам тахминист, рост менависем.</p>
      </div>

      {RULE_GROUPS.map((g) => {
        const Icon = GROUP_ICON[g.id];
        return (
          <section key={g.id} aria-labelledby={`g-${g.id}`} className="card px-4 pt-4 min-[400px]:px-5">
            <h2 id={`g-${g.id}`} className="sec-title flex items-center gap-2"><Icon size={22} className="text-brand-ink" /> {g.title}</h2>
            <ul className="divide-y divide-line">{g.rules.map((r) => <RuleRow key={r.what} r={r} />)}</ul>
          </section>
        );
      })}

      {mets.length > 0 && (
        <Fold title="MET-и ҳамаи машқҳо">
          <ul className="divide-y divide-line">
            {mets.map((m) => (
              <li key={m.code} className="flex gap-3 py-3">
                <b className="num w-14 shrink-0 whitespace-nowrap text-2xl leading-none">{dec(m.met)}</b>
                <span className="min-w-0 text-sm">
                  <span className="block font-semibold" translate={keep}>{m.exercises.map(nameOf).join(", ")}</span>
                  <span className="mt-0.5 block text-xs text-fg-muted" translate="no">{m.code}: {m.name}</span>
                </span>
              </li>
            ))}
          </ul>
        </Fold>
      )}
      {products.length > 0 && (
        <Fold title="Калорияи маҳсулот, барои 100 г">
          <ul className="divide-y divide-line text-sm">
            {foods.map((f) => (
              <li key={f.tg} className="flex items-center justify-between gap-3 py-1">
                <span className="min-w-0 font-semibold" translate={keep}>{f.name}</span>
                <span className="flex shrink-0 items-center gap-3"><b>{Math.round(f.kcal)}</b>
                  <a href={f.url} target="_blank" rel="noreferrer" className="tap text-brand-ink underline">USDA{f.ndb ? ` ${f.ndb}` : ""}</a></span>
              </li>
            ))}
          </ul>
        </Fold>
      )}

      <section aria-labelledby="h-h" className="space-y-2 text-sm text-fg-muted">
        <h2 id="h-h" className="flex items-center gap-2 text-base font-semibold text-fg"><IconBook size={20} className="text-brand-ink" /> Чиро аниқ намедонем</h2>
        <p>Ҳеҷ формула бадани шуморо пурра намешиносад. Рақамҳои «≈» тахминианд: графики вазни худатон аз ҳама дақиқтар нишон медиҳад.</p>
        <p>Барои баъзе хӯрокҳои тоҷикӣ, масалан қурут, манбаи боэътимод наёфтем. Онҳоро нишон намедиҳем.</p>
        <p>VaznOff ҷойи духтурро намегирад.</p>
      </section>
    </div>
  );
}
