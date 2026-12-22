"use client";

import { useState } from "react";
import { Button, Field, YesNo } from "./ui";
import { IconHeart } from "./icons";
import { Msg, useAction } from "./useAction";
import { answerHealth } from "@/app/actions/profile";
import { HEALTH_QUESTIONS } from "./client-form/sections";

const ASK = HEALTH_QUESTIONS.filter((q) => q.key === "health_kidney" || q.key === "health_surgery");

/** Мизоҷони пешина: то ба ин ду савол ҷавоб надиҳанд, нақшаи камкунӣ нишон дода намешавад */
export function HealthQuestions() {
  const a = useAction();
  const [v, setV] = useState<Record<string, boolean | null>>({ health_kidney: null, health_surgery: null });
  const send = () => {
    const missing = Object.fromEntries(ASK.filter((q) => v[q.key] == null).map((q) => [q.key, "Ҳа ё Не-ро интихоб кунед"]));
    a.setErrors(missing);
    if (Object.keys(missing).length) return;
    a.run(() => answerHealth({ health_kidney: v.health_kidney!, health_surgery: v.health_surgery! }));
  };
  return (
    <section aria-labelledby="hq-h" className="card space-y-4 p-5">
      <div>
        <h2 id="hq-h" className="sec-title flex items-center gap-2"><IconHeart size={22} className="text-brand-ink" /> Ду саволи саломатӣ</h2>
        <p className="mt-1 text-sm text-fg-muted">Пеш аз нақшаи имрӯз ҷавоб диҳед. Ҷавобро танҳо шумо, тренератон ва админ мебинанд.</p>
      </div>
      {ASK.map((q) => (
        <Field key={q.key} label={q.label} error={a.errors[q.key]}>
          <YesNo name={q.label} value={v[q.key]} onChange={(x) => setV((o) => ({ ...o, [q.key]: x }))} />
        </Field>
      ))}
      <Msg m={a.msg} />
      <Button onClick={send} loading={a.pending}>Нигоҳ доштан</Button>
    </section>
  );
}
