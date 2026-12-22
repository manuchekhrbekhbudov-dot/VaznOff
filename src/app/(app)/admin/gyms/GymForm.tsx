"use client";

import { useState } from "react";
import { mergeGym, saveGym } from "@/app/actions/admin";
import { Button, Field, Input, Select } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";

export function GymForm({ id, name, approved, others }: { id: number; name: string; approved: boolean; others: { id: number; name: string }[] }) {
  const a = useAction();
  const [value, setValue] = useState(name);
  const [into, setInto] = useState("");
  return (
    <div className="space-y-4">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); a.run(() => saveGym(id, value)); }}>
        <Field label="Номи зал" htmlFor={`gn-${id}`}><Input id={`gn-${id}`} value={value} maxLength={80} onChange={(e) => setValue(e.target.value)} /></Field>
        <Button type="submit" variant={approved ? "secondary" : "primary"} loading={a.pending} disabled={approved && value.trim() === name}>{approved ? "Номро нигоҳ доштан" : "Тасдиқ кардан"}</Button>
      </form>
      {others.length > 0 && (
        <form className="space-y-3 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); if (into) a.run(() => mergeGym(id, Number(into))); }}>
          <Field label="Агар ин такрор бошад, ба кадом зал якҷоя шавад?" htmlFor={`gm-${id}`} hint="Корбарони ин зал ба зали интихобшуда мегузаранд">
            <Select id={`gm-${id}`} value={into} onChange={(e) => setInto(e.target.value)} translate="no">
              <option value="">Интихоб кунед</option>
              {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </Select>
          </Field>
          <Button type="submit" variant="secondary" loading={a.pending} disabled={!into}>Якҷоя кардан</Button>
        </form>
      )}
      <Msg m={a.msg} />
    </div>
  );
}
