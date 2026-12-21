import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getPlaces } from "@/lib/data/places";
import { ClientSignupWizard } from "./ClientSignupWizard";

export const metadata = { title: "Сабти номи мизоҷ" };

export default async function ClientSignupPage() {
  if (await getCurrentUser()) redirect("/app");
  const { cities, gyms } = await getPlaces();
  return <ClientSignupWizard cities={cities} gyms={gyms} />;
}
