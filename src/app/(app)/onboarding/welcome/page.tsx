import type { CSSProperties } from "react";
import Link from "@/components/AppLink";
import { requireUser } from "@/lib/auth";
import { getClientProfile } from "@/lib/data/client";
import { Fireworks } from "@/components/Party";
import { StandFigure } from "@/components/StandFigure";
import { buttonClass } from "@/components/ui";
import { IconArrowRight } from "@/components/icons";
import { givenName } from "@/lib/labels";

export const metadata = { title: "Хуш омадед" };

const COLORS = ["var(--brand)", "#22c55e", "var(--energy)", "var(--brand-strong)"];

/** Хушомад як бор, фавран баъди сабти ном: ном, як ҷумла ва як тугма. `replace`: бо «ба қафо» дубора намебарояд. */
export default async function WelcomePage() {
  const user = await requireUser(["client", "trainer"]);
  const medical = user.role === "client" && !!(await getClientProfile(user.id))?.medical.length;
  return (
    <div className="space-y-5">
      {!medical && <Fireworks shots={5} />}
      <section className="welcome">
        {!medical && (
          <div className="confetti" aria-hidden="true">
            {Array.from({ length: 22 }, (_, i) => (
              <i key={i} style={{ left: `${(i * 37 + 5) % 97}%`, background: COLORS[i % 4], "--d": `${(i % 7) * 130}ms`, "--r": `${(i % 2 ? 1 : -1) * (260 + i * 23)}deg` } as CSSProperties} />
            ))}
          </div>
        )}
        <StandFigure slug="lateral_raise" className="mx-auto h-64" />
        <h1 className="welcome-title mt-2">{`Хуш омадед, ${givenName(user.full_name)}!`}</h1>
        <p className="mx-auto mt-2 max-w-xs text-white/90">
          {user.role === "trainer" ? "Акнун шумо тренери VaznOff ҳастед." : medical ? "Хуб кардед, ки омадед. Мо шуморо танҳо намегузорем." : "Қадами аввал шуд. Аз имрӯз мо бо ҳам меравем."}
        </p>
      </section>
      <Link href="/onboarding/telegram" replace className={buttonClass("primary", "min-h-14 text-lg")}>Сар кардем <IconArrowRight size={20} /></Link>
    </div>
  );
}
