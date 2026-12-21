import { getPublicPlaces } from "@/lib/data/places";
import { ClientSignupWizard } from "./ClientSignupWizard";

export const metadata = { title: "Сабти номи мизоҷ" };

// Статикӣ; рӯйхати шаҳру залҳо ҳар 5 дақиқа нав мешавад
export const revalidate = 300;

export default async function ClientSignupPage() {
  const { cities, gyms } = await getPublicPlaces();
  return <ClientSignupWizard cities={cities} gyms={gyms} />;
}
