import Link from "@/components/AppLink";
import type { ReactNode } from "react";

/** Тугмаи «ба қафо»: доираи сабз бо тир + ном (мисли барномаҳои телефон) */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="back-btn">
      <span className="back-btn-ico" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.5 6 8.5 12l6 6" />
        </svg>
      </span>
      <span className="truncate">{children}</span>
    </Link>
  );
}
