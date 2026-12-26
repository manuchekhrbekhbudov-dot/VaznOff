import Link from "@/components/AppLink";
import type { ReactNode } from "react";
import { InfoPage, InfoSection } from "@/components/InfoPage";
import { IconChevron } from "@/components/icons";
import { buttonClass } from "@/components/ui";
import { DAILY_DEFICIT, KCAL_FLOOR, weeklyLossKg } from "@/lib/energy";
import { dec } from "@/lib/format";
import { KEEP_PCT } from "@/lib/keep";
import { EMERGENCY_NUMBER, MIN_AGE } from "@/lib/safety";
import { botUsername } from "@/lib/telegram";

export const metadata = { title: "Саволҳои маъмул" };

function Q({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-2 font-semibold [&::-webkit-details-marker]:hidden">
        {q} <IconChevron size={18} className="shrink-0 text-fg-subtle transition-transform group-open:rotate-90" />
      </summary>
      <div className="space-y-2 pb-4 text-fg-muted">{children}</div>
    </details>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return <InfoSection title={title}><div className="card divide-y divide-line px-4">{children}</div></InfoSection>;
}

export default function FaqPage() {
  return (
    <InfoPage title="Саволҳои маъмул" lead="Ҷавобҳои кӯтоҳ. Агар саволи шумо ин ҷо набошад, ба мо нависед.">
      <Group title="Оғоз">
        <Q q="Ройгон аст?"><p>Бале. Сабти ном, машқ, меню ва ёдраскунӣ ройгон аст.</p></Q>
        <Q q="Барои кӣ сохта шудааст?"><p>Барои мардон ва занони {MIN_AGE}-сола ва калонтар, ки мехоҳанд вазн кам кунанд. Калория ва вазни гантел барои мард ва зан алоҳида ҳисоб мешаванд. Ба зани ҳомила ё ширдеҳ нақшаи камкунии вазн намедиҳем.</p></Q>
        <Q q="Зал ҳатмист?"><p>Не. Ҳангоми сабти ном «Дар хона»-ро интихоб кунед ва асбобҳоятонро қайд кунед. Бе асбоб ҳам машқ ҳаст.</p></Q>
        <Q q="VaznOff-ро чӣ тавр ба экрани телефон гузорам?">
          <p>Android, Chrome: менюи ⋮, баъд «Добавить на главный экран».</p>
          <p>iPhone, Safari: «Поделиться», баъд «На экран Домой».</p>
        </Q>
      </Group>

      <Group title="Хӯрок ва вазн">
        <Q q="Дар як ҳафта чанд кг кам мешавад?">
          <p>Тахминан {dec(weeklyLossKg(DAILY_DEFICIT), 2)} кг, агар ҳар рӯз {DAILY_DEFICIT} ккал камтар аз сарфи бадан хӯред.</p>
          <p>Агар ду ҳафта пай дар пай зиёда аз 1 кг кам шавад, барнома калорияро зиёд мекунад.</p>
        </Q>
        <Q q="Баъди расидан ба мақсад чӣ мешавад?">
          <p>{`Вазифаи нав меояд: вазнро нигоҳ доштан. Он набояд аз мақсад зиёда аз ${KEEP_PCT}% дур шавад.`}</p>
          <p>Калория то нормаи бе камбуд зиёд мешавад, машқ давом мекунад.</p>
          <p>Агар вазн аз доира боло равад, барнома боз нақшаи камкуниро медиҳад.</p>
        </Q>
        <Q q="Ош, манту ва самбӯса хӯрдан мумкин?">
          <p>Мо онҳоро тавсия намедиҳем: калорияашон зиёд аст.</p>
          <p>Агар хӯрда бошед, онро нависед ва хӯроки навбатиро аз рӯи меню хӯред. Гурусна намонед, машқи иловагӣ лозим нест.</p>
        </Q>
        <Q q="Хӯроки меню маъқул нашуд"><p>«Иваз кардан»-ро пахш кунед: 3 хӯроки дигар мебарояд, калорияашон то 10% фарқ мекунад.</p></Q>
        <Q q="Агар гурусна монам, тезтар лоғар мешавам?"><p>Не, ин хатарнок аст. Калорияи рӯз набояд аз {KCAL_FLOOR.male} ккал (зан {KCAL_FLOOR.female}) кам бошад: дар гуруснагии дароз қисми зиёди вазни гумшуда чарбу нест.</p></Q>
      </Group>

      <Group title="Машқ ва саломатӣ">
        <Q q="Зону ё миёнам дард мекунад"><p>Дар профил ҷои дардро қайд кунед. Машқҳои хатарнок аз нақша мебароянд, ба ҷояшон роҳгардӣ, велосипед ё эллипсоид меояд.</p></Q>
        <Q q="Бемории дил, фишори баланд, диабет ё бемории гурда дорам"><p>Аввал ба духтур равед. То иҷозати ӯ барнома нақшаи камкунӣ намедиҳад, аммо вазн ва хӯрокро навиштан мумкин аст.</p></Q>
        <Q q="Ҳомила ҳастам ё кӯдакро шир медиҳам"><p>Дар ин давра нақшаи камкунии вазн ва машқ намедиҳем. Чӣ хӯрдан ва чӣ хел ҳаракат карданро духтур мегӯяд. Баъди ин давра ҷавобро дар «Профил» иваз кунед, ва нақша кушода мешавад.</p></Q>
        <Q q="Ҳангоми машқ синаам дард кард ё сарам чарх зад">
          <p>Машқро фавран қатъ кунед ва ба ёрии таъҷилӣ занг занед.</p>
          <a href={`tel:${EMERGENCY_NUMBER}`} className={buttonClass("danger", undefined, { full: false })}>Занг ба {EMERGENCY_NUMBER}</a>
        </Q>
      </Group>

      <Group title="Тренер, гурӯҳ ва Telegram">
        <Q q="Тренер ҳатмист?"><p>Не, мустақил ҳам кор кардан мумкин аст. Агар тренер дошта бошед, рамзи гурӯҳи ӯро дар саҳифаи «Гурӯҳ» нависед.</p></Q>
        <Q q="Рейтинги гурӯҳ аз рӯи чист?"><p>Танҳо аз рӯи машқҳои иҷрошуда. Вазн ба рейтинг намедарояд.</p></Q>
        <Q q="Telegram барои чӣ лозим?"><p>Бот 30 дақиқа пеш аз машқ ёдрас мекунад ва рамзи пароли навро мефиристад.</p></Q>
        <Q q="Telegram надорам. Ёдраскунӣ чӣ тавр меояд?"><p>Дар «Профил» «Хабар ба худи телефон»-ро кушоед ва фаъол кунед. Дар iPhone аввал VaznOff-ро ба экран гузоред.</p></Q>
      </Group>

      <Group title="Аккаунт">
        <Q q="Паролро фаромӯш кардам"><p>Дар саҳифаи <Link href="/forgot-password" className="link">«Барқарор кардани парол»</Link> рақаматонро нависед. Рамз дар Telegram меояд.</p></Q>
        <Q q="Маълумоти маро кӣ мебинад?"><p>Шумо, тренери шумо ва админ. Аксҳои «пеш ва баъд»-ро танҳо худи шумо. Пурра: <Link href="/privacy" className="link">Махфият</Link>.</p></Q>
        <Q q="Чӣ тавр отзыв монам?">
          <p>Вақте ба мақсад мерасед, дар «Имрӯз» ва «Пешрафт» тугмаи «Отзыв мондан» пайдо мешавад. Отзыв дар саҳифаи <Link href="/reviews" className="link">«Отзывҳои мизоҷон»</Link> мебарояд.</p>
        </Q>
        <Q q="Аккаунтро чӣ тавр нест кунам?"><p>Профил, баъд «Нест кардани аккаунт». Маълумот ва аксҳо дарҳол нест мешаванд.</p></Q>
      </Group>

      <a href={`https://t.me/${botUsername()}?start=admin`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary")}>Ба админ навиштан дар Telegram</a>
    </InfoPage>
  );
}
