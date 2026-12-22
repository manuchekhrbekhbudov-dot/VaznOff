/** Рейтинги гурӯҳ: танҳо шумораи тренировкаҳои иҷрошуда. Вазн, килои партофта ва телефон дар ин ҷо нест. */
export type LeaderRow = {
  client_id: string; full_name: string; is_me: boolean; show_in_rating: boolean;
  week_done: number; month_done: number;
};

const PLACE = ["bg-brand-strong text-white", "bg-brand-soft text-brand-ink ring-1 ring-brand-line", "bg-brand-soft text-brand-ink ring-1 ring-brand-line"];

/** «Алиев Фирдавс» → «Фирдавс А.»: дар рейтинг насаби пурра лозим нест */
function shortName(full: string): string {
  const parts = full.trim().split(/\s+/);
  if (parts.length < 2) return parts[0] ?? "";
  return `${parts[1]} ${parts[0][0]}.`;
}

export function Leaderboard({ rows, viewer }: { rows: LeaderRow[]; viewer: "client" | "trainer" }) {
  if (!rows.length) return <p className="card p-4 text-sm text-fg-muted">Ҳоло дар гурӯҳ касе нест.</p>;
  const top = Math.max(1, ...rows.map((r) => r.month_done));
  return (
    <ol className="card divide-y divide-line px-4" aria-label="Рейтинги гурӯҳ">
      {rows.map((r, i) => (
        <li key={r.client_id} className="flex items-center gap-3 py-3">
          <span className={`num grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg font-bold ${PLACE[i] ?? "bg-muted text-fg-muted"}`} aria-label={`Ҷойи ${i + 1}`}>{i + 1}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{shortName(r.full_name)}{r.is_me && <span className="text-brand-ink"> (шумо)</span>}</p>
            {viewer === "trainer" && !r.show_in_rating && <p className="text-xs text-fg-subtle">номаш аз дигарон пинҳон</p>}
            {viewer === "client" && r.is_me && !r.show_in_rating && <p className="text-xs text-fg-subtle">Дигарон номи шуморо намебинанд</p>}
            <div className="progress-track mt-1.5" aria-hidden="true">
              <div className="progress-fill" style={{ width: `${Math.round((r.month_done / top) * 100)}%` }} />
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="num text-xl font-bold leading-none">{r.month_done}</p>
            <p className="text-xs text-fg-muted">дар моҳ</p>
            <p className="text-xs text-fg-muted">ҳафта: {r.week_done}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
