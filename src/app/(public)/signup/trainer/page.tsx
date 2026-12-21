import { getPublicPlaces } from "@/lib/data/places";
import { TrainerSignupForm } from "./TrainerSignupForm";

export const metadata = { title: "Сабти номи тренер" };

// Статикӣ; рӯйхати шаҳру залҳо ҳар 5 дақиқа нав мешавад
export const revalidate = 300;

export default async function TrainerSignupPage() {
  const { cities, gyms } = await getPublicPlaces();
  return <TrainerSignupForm cities={cities} gyms={gyms} />;
}
