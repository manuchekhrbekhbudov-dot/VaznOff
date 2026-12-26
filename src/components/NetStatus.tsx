"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useOffline } from "next/offline";
import { isSlow, onSlow, waiting } from "@/lib/net";
import { IconNoNet } from "./icons";

const no = () => false;

/**
 * Интернет канда шуд ё суст аст: одам мебинад, ки сайт мурда нест ва кораш гум намешавад.
 * Гузариш ба саҳифа ва амалҳоро Next.js худаш такрор мекунад (experimental.useOffline).
 */
export function NetStatus() {
  const off = useOffline();
  const slow = useSyncExternalStore(onSlow, isSlow, no);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+4.25rem)] z-[65] flex justify-center px-4">
      {(off || slow) && (
        <p key={off ? "off" : "slow"} className="net-pill">
          {off ? <IconNoNet size={18} /> : <span className="spinner" aria-hidden="true" />}
          <span>{off ? "Интернет нест. Вақте баргардад, худаш давом мекунад." : "Интернет суст аст. Каме сабр кунед…"}</span>
        </p>
      )}
    </div>
  );
}

/** Дар ҷои саҳифае, ки ҳоло меояд (loading.tsx): дер монад, NetStatus сабабро мегӯяд */
export function Waiting() {
  useEffect(waiting, []);
  return null;
}
