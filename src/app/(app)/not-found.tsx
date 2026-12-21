import { NotFoundContent } from "@/components/StatusPages";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("notFound.title") };
}

export default function NotFound() {
  return <NotFoundContent />;
}
