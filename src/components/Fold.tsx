import type { ReactNode } from "react";
import { IconChevron } from "./icons";

/**
 * Сатри рӯйхат, ки бо пахш кушода мешавад (профил, манбаъҳо, админ). Чанд сатр дар дохили як `card`.
 * Бе JS ҳам кор мекунад (<details>). Агар onToggle дода шавад, кушодану пӯшиданро волид идора мекунад.
 */
export function Fold({ id, icon, title, sub, danger, open, onToggle, children }: {
  id?: string; icon?: ReactNode; title: ReactNode; sub?: ReactNode; danger?: boolean; open?: boolean; onToggle?: () => void; children: ReactNode;
}) {
  return (
    <details id={id} open={open} className="group">
      <summary onClick={onToggle && ((e) => { e.preventDefault(); onToggle(); })}
        className="flex min-h-16 cursor-pointer list-none items-center gap-3.5 px-4 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
        {icon && <span className={`icon-tile shrink-0 ${danger ? "!bg-danger-soft !text-danger-ink" : ""}`}>{icon}</span>}
        <span className="min-w-0 flex-1">
          <span className={`block font-semibold ${danger ? "text-danger-ink" : ""}`}>{title}</span>
          {sub && <span className="block text-sm text-fg-muted">{sub}</span>}
        </span>
        <IconChevron size={18} className="shrink-0 text-fg-subtle transition-transform group-open:rotate-90" />
      </summary>
      <div className="px-4 pb-5 pt-1">{children}</div>
    </details>
  );
}
