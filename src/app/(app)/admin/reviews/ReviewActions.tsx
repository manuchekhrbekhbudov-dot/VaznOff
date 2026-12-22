"use client";

import { setReviewShown } from "@/app/actions/reviews";
import { Button } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";

export function ReviewActions({ id, version, status }: { id: string; version: string; status: string }) {
  const a = useAction();
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        {status !== "shown" && <Button className="btn-pair" loading={a.pending} onClick={() => a.run(() => setReviewShown(id, version, true))}>Нишон додан</Button>}
        {status !== "hidden" && <Button variant="secondary" className="btn-pair" disabled={a.pending} onClick={() => a.run(() => setReviewShown(id, version, false))}>Пинҳон кардан</Button>}
      </div>
      {a.msg && !a.msg.ok && <Msg m={a.msg} />}
    </div>
  );
}
