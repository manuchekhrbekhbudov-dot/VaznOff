import { LogoMark } from "@/components/Logo";

const features = [
  { icon: "🏋️", title: "Тренировкаи шахсӣ", text: "Дар зал ё дар хона — аз рӯи сатҳ, синну сол ва асбобҳои шумо." },
  { icon: "🍽️", title: "Таоми дуруст", text: "Менюи рӯзона аз хӯрокҳои тоҷикӣ бо калория ва грамм." },
  { icon: "📉", title: "Пешрафти намоён", text: "Вазн, андозаҳо ва графикҳо — ҳар ҳафта бинед, ки чӣ қадар кам шуд." },
  { icon: "🔔", title: "Ёдраскунӣ дар Telegram", text: "Вақти тренировка, хӯрок ва вазнкашӣ фаромӯш намешавад." },
];

export default function Home() {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <LogoMark size={56} />
        <h1 className="mt-4 text-2xl font-extrabold leading-tight">
          Вазни зиёдатиро бо машқ ва таоми дуруст кам кунед
        </h1>
        <p className="mt-2 text-slate-600">
          Платформа барои ҳамаи мардони Тоҷикистон. Ба ягон зал вобаста нест — ҳар кас худаш сабти ном мекунад.
        </p>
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

      <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
        Платформа дар ҳоли сохтан аст. Сабти ном ва вуруд дар марҳилаи навбатӣ илова мешаванд.
      </p>
    </div>
  );
}
