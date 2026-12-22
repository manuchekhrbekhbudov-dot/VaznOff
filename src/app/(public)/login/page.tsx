import { StandFigure } from "@/components/StandFigure";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Ворид шудан" };

// Статикӣ. Агар корбар аллакай ворид бошад, шакл инро нишон медиҳад (Идома / Баромадан / профили дигар)
export default function LoginPage() {
  return <LoginForm figure={<StandFigure slug="lateral_raise" className="-mb-px -mr-3 h-28 shrink-0" />} />;
}
