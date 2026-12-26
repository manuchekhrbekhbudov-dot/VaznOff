"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button } from "@/components/ui";
import { IconPlay } from "@/components/icons";
import { startWorkout } from "@/app/actions/training";
import { ask } from "@/lib/net";

export function StartButton({ label = "Оғоз кардан", href }: { label?: string; href?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-2">
      {error && <Alert tone="error">{error}</Alert>}
      <Button loading={pending} className="min-h-14 text-lg" onClick={() => start(async () => {
        const r = await ask(startWorkout);
        if (!r.ok) { setError(r.error); return; }
        if (href) router.push(href);
      })}>
        {!pending && <IconPlay size={20} fill="currentColor" />}
        {pending ? "Омода шуда истодааст…" : label}
      </Button>
    </div>
  );
}
