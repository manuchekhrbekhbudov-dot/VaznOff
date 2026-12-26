import Link from "@/components/AppLink";
import { IconCheck, IconStar } from "./icons";
import { buttonClass } from "./ui";

/** Кори ҳафта баъди мақсад. Нишонаҳо худашон аз сабти вазн ва тренировкаҳо гузошта мешаванд. */
export function KeepWeek({ weighed, done, planned }: { weighed: boolean; done: number; planned: number }) {
  const rows = [
    { key: "weigh", ok: weighed, text: weighed ? "Вазни ин ҳафта навишта шуд" : "Ин ҳафта худро вазн кунед" },
    { key: "train", ok: done >= planned, text: `Тренировкаи ин ҳафта: ${Math.min(done, planned)} аз ${planned}` },
  ];
  return (
    <ul className="space-y-2 text-sm" aria-label="Кори ин ҳафта">
      {rows.map((r) => (
        <li key={r.key} className="flex items-center gap-2.5">
          <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${r.ok ? "bg-brand-strong text-white" : "ring-2 ring-inset ring-line-strong"}`}>
            {r.ok && <IconCheck size={16} strokeWidth={3} />}
          </span>
          <span className={r.ok ? "text-fg-muted" : "font-semibold"}>{r.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Барномаи мо аз мизоҷе, ки ба мақсад расид, отзыв мепурсад */
export function ReviewAsk() {
  return (
    <section aria-labelledby="ask-h" className="card space-y-3 p-4 ring-2 ring-brand">
      <div className="flex items-start gap-3">
        <span className="icon-tile shrink-0"><IconStar size={26} /></span>
        <div>
          <h2 id="ask-h" className="sec-title">Лутфан ба мо отзыв монед</h2>
          <p className="mt-1 text-sm text-fg-muted">Чӣ ба шумо ёрӣ дод? Отзыви шумо дар сайт пайдо мешавад ва ба дигарон рӯҳбаландӣ медиҳад.</p>
        </div>
      </div>
      <Link href="/reviews#write" className={buttonClass("secondary")}>Отзыв мондан</Link>
    </section>
  );
}
