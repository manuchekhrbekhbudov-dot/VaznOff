import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Сабти ном" };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/app");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Сабти ном</h1>
      <p className="text-fg-muted">Шумо кистед?</p>
      <Link href="/signup/client" prefetch className="block rounded-3xl bg-surface p-5 ring-1 ring-line transition duration-150 ease-premium active:scale-[0.98] active:bg-muted">
        <span className="text-lg font-bold">Мизоҷ</span>
        <span className="mt-1 block text-sm text-fg-muted">Мехоҳам вазн кам кунам: барнома, таом ва пешрафт</span>
      </Link>
      <Link href="/signup/trainer" prefetch className="block rounded-3xl bg-surface p-5 ring-1 ring-line transition duration-150 ease-premium active:scale-[0.98] active:bg-muted">
        <span className="text-lg font-bold">Тренер</span>
        <span className="mt-1 block text-sm text-fg-muted">Бо мизоҷони худ кор мекунам (пас аз тасдиқи админ)</span>
      </Link>
      <p className="text-center text-sm text-fg-muted">
        Аккаунт доред? <Link href="/login" prefetch className="font-semibold text-brand-ink underline">Ворид шавед</Link>
      </p>
    </div>
  );
}
