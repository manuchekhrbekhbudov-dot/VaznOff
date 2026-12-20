"use client";
import { useEffect } from "react";

/** Service worker танҳо дар production сабт мешавад (дар dev кэш халал мерасонад). */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
  }, []);
  return null;
}
