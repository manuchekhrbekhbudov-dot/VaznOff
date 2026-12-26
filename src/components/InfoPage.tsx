import Link from "@/components/AppLink";
import type { ReactNode } from "react";
import { BackLink } from "./BackLink";

export const INFO_LINKS = [
  { href: "/faq", label: "Саволҳо" },
  { href: "/sources", label: "Манбаъҳо" },
  { href: "/terms", label: "Шартҳо" },
  { href: "/privacy", label: "Махфият" },
] as const;

/** Поёни саҳифаҳои меҳмон ва профил: чор пайванди маълумотӣ */
export function InfoLinks({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Маълумот" className={`flex flex-wrap justify-center gap-x-5 text-sm ${className}`}>
      {INFO_LINKS.map((l) => <Link key={l.href} href={l.href} className="tap !m-0 text-fg-muted underline underline-offset-4 hover:text-fg">{l.label}</Link>)}
    </nav>
  );
}

/** Саҳифаи матнӣ (саволҳо, шартҳо, махфият): барои меҳмон ва корбар кушода аст */
export function InfoPage({ title, lead, updated, children }: { title: string; lead: string; updated?: string; children: ReactNode }) {
  return (
    <div className="space-y-7">
      <BackLink href="/">Ба саҳифаи асосӣ</BackLink>
      <header>
        <h1 className="page-title">{title}</h1>
        <p className="mt-2 text-fg-muted">{lead}</p>
        {updated && <p className="mt-2 text-sm text-fg-subtle">Навсозӣ: {updated}</p>}
      </header>
      {children}
      <InfoLinks className="border-t border-line pt-4" />
    </div>
  );
}

export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="sec-title">{title}</h2>
      {children}
    </section>
  );
}

export function InfoList({ items }: { items: readonly string[] }) {
  return <ul className="list-disc space-y-1.5 pl-5 marker:text-brand-ink">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
}
