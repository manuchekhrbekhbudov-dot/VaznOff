import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoMark } from "@/components/Logo";
import { Alert } from "@/components/ui";
import { getCurrentUser, homePathFor } from "@/lib/auth";

const features = [
  { icon: "🏋️", title: "Тренировкаи шахсӣ", text: "Дар зал ё дар хона — аз рӯи сатҳ, синну сол ва асбобҳои шумо." },
  { icon: "🍽️", title: "Таоми дуруст", text: "Менюи рӯзона аз хӯрокҳои тоҷикӣ бо калория ва грамм." },
  { icon: "📉", title: "Пешрафти намоён", text: "Вазн, андозаҳо ва графикҳо — ҳар ҳафта бинед, ки чӣ қадар кам шуд." },
  { icon: "🔔", title: "Ёдраскунӣ дар Telegram", text: "Вақти тренировка, хӯрок ва вазнкашӣ фаромӯш намешавад." },
];

export default async function Home({ searchParams }: PageProps<"/">) {
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user.role));
  const sp = await searchParams;
  return (
    <div className="space-y-6">
      {sp.deleted && <Alert tone="success">Аккаунт ва ҳамаи маълумоти шумо нест карда шуд.</Alert>}
      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <LogoMark size={56} />
        <h1 className="mt-4 text-2xl font-extrabold leading-tight">
          Вазни зиёдатиро бо машқ ва таоми дуруст кам кунед
        </h1>
        <p className="mt-2 text-slate-600">
          Платформа барои ҳамаи мардони Тоҷикистон. Ба ягон зал вобаста нест — ҳар кас худаш сабти ном мекунад.
        </p>
        <div className="mt-5 grid gap-2">
          <Link href="/signup" className="flex min-h-12 items-center justify-center rounded-2xl bg-green-600 font-bold text-white hover:bg-green-700">Сабти ном — ройгон</Link>
          <Link href="/login" className="flex min-h-12 items-center justify-center rounded-2xl bg-white font-semibold text-slate-800 ring-1 ring-slate-300">Ман аккаунт дорам — ворид шудан</Link>
        </div>
      </section>

      <section className="grid gap-3">
        {features.map((f) => (
          <div key={f.title} className="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <span className="text-2xl" aria-hidden="true">{f.icon}</span>
            <div>
              <h2 className="font-bold">{f.title}</h2>
              <p className="text-sm text-slate-600">{f.text}</p>
            </div>
          </div>
        ))}
      </section>

    </div>
  );
}
