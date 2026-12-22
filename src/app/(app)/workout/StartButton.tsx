"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button } from "@/components/ui";
import { startWorkout } from "@/app/actions/training";

export function StartButton({ label = "Оғоз кардан", href, variant = "primary", icon }: { label?: string; href?: string; variant?: "primary" | "white"; icon?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-2">
      <Button variant={variant} loading={pending} className={variant === "white" ? "btn-shine btn-pulse" : "btn-shine btn-pulse min-h-14 text-lg"} onClick={() => start(async () => {
        const r = await startWorkout();
        if (!r.ok) { setError(r.error); return; }
        if (href) router.push(href);
      })}>
        {!pending && icon && <span aria-hidden="true" className="text-sm">{icon}</span>}
        {pending ? "Омода шуда истодааст…" : label}
      </Button>
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  );
}
