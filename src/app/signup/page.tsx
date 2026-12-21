import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Сабти ном" };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/app");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Сабти ном</h1>
      <p className="text-slate-600">Шумо кистед?</p>
      <Link href="/signup/client" className="block rounded-3xl bg-white p-5 ring-1 ring-slate-200 active:bg-slate-50">
        <span className="text-lg font-bold">Мизоҷ</span>
        <span className="mt-1 block text-sm text-slate-600">Мехоҳам вазн кам кунам: барнома, таом ва пешрафт</span>
      </Link>
      <Link href="/signup/trainer" className="block rounded-3xl bg-white p-5 ring-1 ring-slate-200 active:bg-slate-50">
        <span className="text-lg font-bold">Тренер</span>
        <span className="mt-1 block text-sm text-slate-600">Бо мизоҷони худ кор мекунам (пас аз тасдиқи админ)</span>
      </Link>
      <p className="text-center text-sm text-slate-600">
        Аккаунт доред? <Link href="/login" className="font-semibold text-green-700 underline">Ворид шавед</Link>
      </p>
    </div>
  );
}
