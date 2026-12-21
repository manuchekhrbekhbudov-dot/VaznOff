import { PublicShell } from "@/components/PublicShell";
import { NotFoundContent } from "@/components/StatusPages";

// Суроғаи номаълум: статикӣ, бо сарлавҳаи меҳмон
export const metadata = { title: "Саҳифа ёфт нашуд" };

export default function NotFound() {
  return <PublicShell><NotFoundContent /></PublicShell>;
}
