import { StandFigure } from "@/components/StandFigure";
import { SignupChoice } from "./SignupChoice";

export const metadata = { title: "Сабти ном" };

export default function SignupPage() {
  return <SignupChoice figure={<StandFigure slug="goblet_squat" className="absolute -right-6 bottom-3 h-44" />} />;
}
