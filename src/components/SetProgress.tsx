/** Хатчаҳои давр: гузашта — сабз, ҳозира — торик, оянда — хокистарӣ */
export function SetBars({ set, total, resting, done }: { set: number; total: number; resting: boolean; done: boolean }) {
  return (
    <div className="flex gap-1.5" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => {
        const past = done || i + 1 < set || (resting && i + 1 === set);
        return <span key={i} className={`h-1.5 flex-1 rounded-full ${past ? "set-on bg-brand" : i + 1 === set ? "bg-fg" : "bg-muted-strong"}`} />;
      })}
    </div>
  );
}

/** Рақами калони ҳамин лаҳза: такрор ё сония */
export function BigNumber({ text, unit }: { text: string; unit?: string }) {
  return <p className="time-now">{text}{unit && <small> {unit}</small>}</p>;
}
