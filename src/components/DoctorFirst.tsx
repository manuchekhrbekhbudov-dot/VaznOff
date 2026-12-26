import Link from "@/components/AppLink";
import { IconDoctor } from "./icons";
import { DOCTOR_FIRST, DOCTOR_FIRST_TEXT, MEDICAL_LABEL, PREGNANT_TEXT, type MedicalFlag } from "@/lib/safety";

/** Ба ҷои меню ва машқ: бо ин ҳолатҳо сайт нақшаи камкунии вазн намедиҳад. Тугмаи «ба ҳар ҳол идома» нест. */
export function DoctorFirst({ flags, what, trainer = false }: { flags: readonly MedicalFlag[]; what: "home" | "food" | "workout"; trainer?: boolean }) {
  return (
    <section role="status" className="space-y-3 rounded-3xl bg-warn-soft p-5 text-warn-ink ring-1 ring-warn-line">
      <h2 className="flex items-center gap-2 text-xl font-bold"><IconDoctor size={26} /> {DOCTOR_FIRST}</h2>
      <p>{trainer ? "Мизоҷ ҳолати саломатӣ дорад, ки бо он нақшаи камкунии вазн дода намешавад." : DOCTOR_FIRST_TEXT}</p>
      {!trainer && flags.includes("pregnant") && <p>{PREGNANT_TEXT}</p>}
      <p className="text-sm">Сабаб: <b>{flags.map((f) => MEDICAL_LABEL[f]).join(", ")}</b>.</p>
      {!trainer && (
        <p className="text-sm">
          {what === "food" ? "Хӯрокро навиштан мумкин аст, то онро ба духтур нишон диҳед. " : what === "workout" ? "" : "Вазн ва хӯрокро навиштан мумкин аст, то онҳоро ба духтур нишон диҳед. "}
          Агар дар анкета хато навишта бошед, онро <Link href="/profile" className="font-bold underline">дар профил ислоҳ кунед</Link>.
        </p>
      )}
    </section>
  );
}
