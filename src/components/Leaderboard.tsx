/** Рейтинги гурӯҳ: кӣ дар ҳафта ва моҳ бештар тренировка кардааст. Вазн ва телефон нест. */
export type LeaderRow = {
  client_id: string; full_name: string; is_me: boolean; show_in_rating: boolean;
  week_done: number; month_done: number;
};

const MEDALS = ["🥇", "🥈", "🥉"];

/** «Алиев Фирдавс» → «Фирдавс А.» — дар рейтинг насаби пурра лозим нест */
function shortName(full: string): string {
  const parts = full.trim().split(/\s+/);
  if (parts.length < 2) return parts[0] ?? "";
  return `${parts[1]} ${parts[0][0]}.`;
}

export function Leaderboard({ rows, viewer }: { rows: LeaderRow[]; viewer: "client" | "trainer" }) {
  if (!rows.length) {
    return <p className="text-sm text-fg-muted">Ҳоло дар гурӯҳ касе нест.</p>;
  }
  const top = Math.max(1, ...rows.map((r) => r.month_done));
  return (
    <ol className="stagger space-y-2" aria-label="Рейтинги гурӯҳ">
      {rows.map((r, i) => {
        const hidden = viewer === "client" && r.is_me && !r.show_in_rating;
        return (
          <li key={r.client_id}
            className={`flex items-center gap-3 rounded-2xl p-3 ring-1 transition ${r.is_me ? "bg-brand-soft ring-brand-line" : "bg-surface ring-line"}`}>
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted text-lg font-extrabold ${i < 3 ? "medal-pop" : ""}`} aria-label={`Ҷойи ${i + 1}`}>
              {MEDALS[i] ?? i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">
                {shortName(r.full_name)}{r.is_me && <span className="text-brand-ink"> (шумо)</span>}
                {viewer === "trainer" && !r.show_in_rating && <span className="ml-1 text-xs font-medium text-fg-subtle">· номаш пинҳон</span>}
              </p>
              {hidden && <p className="text-xs text-fg-subtle">Дигарон номи шуморо намебинанд</p>}
              <div className="progress-track mt-1.5 h-2" role="progressbar" aria-valuemin={0} aria-valuemax={top} aria-valuenow={r.month_done}>
                <div className="progress-fill" style={{ width: `${Math.round((r.month_done / top) * 100)}%` }} />
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-lg font-extrabold leading-none">{r.month_done}</p>
              <p className="text-[11px] text-fg-subtle">дар моҳ</p>
              <p className="mt-0.5 text-xs font-semibold text-fg-muted">ҳафта: {r.week_done}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
