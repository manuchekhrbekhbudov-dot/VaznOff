import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getPlaces } from "@/lib/data/places";
import { TrainerSignupForm } from "./TrainerSignupForm";

export const metadata = { title: "Сабти номи тренер" };

export default async function TrainerSignupPage() {
  if (await getCurrentUser()) redirect("/app");
  const { cities, gyms } = await getPlaces();
  return <TrainerSignupForm cities={cities} gyms={gyms} />;
}
