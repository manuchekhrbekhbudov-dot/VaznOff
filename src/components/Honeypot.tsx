"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Майдони пинҳон барои ботҳо ва вақти оғози пур кардан (ниг. src/lib/antispam.ts).
 * Одам ин майдонро намебинад; хонандаи экран онро нодида мегирад.
 */
export function useSignupMeta() {
  const started = useRef<number | null>(null);
  const [hp, setHp] = useState("");
  // performance.now(): соати телефон нодуруст бошад ё дар миёна дуруст шавад ҳам, вақти гузашта дуруст мемонад
  useEffect(() => { started.current = performance.now(); }, []);
  const field = (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
      <label>Вебсайт<input type="text" name="website" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label>
    </div>
  );
  return { field, meta: () => ({ hp, elapsedMs: started.current === null ? 0 : Math.round(performance.now() - started.current) }) };
}
