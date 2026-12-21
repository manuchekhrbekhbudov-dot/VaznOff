import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Ворид шудан" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/app");
  const sp = await searchParams;
  const notice = sp.registered ? "Аккаунт сохта шуд. Акнун ворид шавед." : sp.reset ? "Парол нав шуд. Акнун ворид шавед." : undefined;
  return <LoginForm notice={notice} />;
}
