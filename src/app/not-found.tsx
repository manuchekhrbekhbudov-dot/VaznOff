import Link from "next/link";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("notFound.title") };
}

export default async function NotFound() {
  const t = await getT();
  return (
    <section className="mx-auto max-w-md space-y-4 rounded-3xl bg-surface p-6 text-center shadow-1 ring-1 ring-line">
      <p className="text-5xl font-black text-brand" aria-hidden>404</p>
      <h1 className="text-2xl font-bold">{t("notFound.title")}</h1>
      <p className="text-fg-muted">{t("notFound.text")}</p>
      <Link href="/" className="flex min-h-12 items-center justify-center rounded-2xl bg-brand px-4 py-2 text-center font-semibold text-white hover:bg-brand-strong">
        {t("notFound.home")}
      </Link>
    </section>
  );
}
