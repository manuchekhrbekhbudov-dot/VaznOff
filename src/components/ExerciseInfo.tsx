import { IconAlert, IconHome, IconSmileEasy } from "./icons";

export type ExerciseText = { steps: string[]; muscles: string | null; mistake: string | null; easy: string | null; home: string | null };

/** Техника дар 3 қадам, хатои маъмул, варианти осон ва варианти хона */
export function ExerciseInfo({ info }: { info: ExerciseText }) {
  const notes = [
    { key: "mistake", icon: IconAlert, title: "Хатои маъмул", text: info.mistake, warn: true },
    { key: "easy", icon: IconSmileEasy, title: "Осонтар", text: info.easy, warn: false },
    { key: "home", icon: IconHome, title: "Дар хона", text: info.home, warn: false },
  ].filter((n) => n.text);
  return (
    <div className="space-y-4">
      {info.steps.length > 0 && <ol className="wk-steps">{info.steps.map((t) => <li key={t}>{t}</li>)}</ol>}
      {notes.length > 0 && (
        <dl className="space-y-3 text-[15px]">
          {notes.map((n) => (
            <div key={n.key}>
              <dt className={`flex gap-3 font-semibold ${n.warn ? "text-warn-ink" : ""}`}><n.icon size={22} className={`mt-px shrink-0 ${n.warn ? "" : "text-brand-ink"}`} />{n.title}</dt>
              <dd className="pl-[2.125rem] text-fg-muted">{n.text}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
