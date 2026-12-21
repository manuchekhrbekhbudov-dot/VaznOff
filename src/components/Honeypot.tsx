"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Майдони пинҳон барои ботҳо ва вақти оғози пур кардан (ниг. src/lib/antispam.ts).
 * Одам ин майдонро намебинад; хонандаи экран онро нодида мегирад.
 */
export function useSignupMeta() {
  const started = useRef<number | null>(null);
  const [hp, setHp] = useState("");
  useEffect(() => { started.current = Date.now(); }, []);
  const field = (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
      <label>Вебсайт<input type="text" name="website" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label>
    </div>
  );
  return { field, meta: () => ({ hp, startedAt: started.current ?? Date.now() }) };
}
