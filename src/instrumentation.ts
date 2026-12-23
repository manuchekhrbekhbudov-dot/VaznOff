import type { Instrumentation } from "next";
import type { ErrorPlace } from "@/lib/error-alert";

const PLACE: Record<string, ErrorPlace> = { render: "page", action: "action", route: "route", proxy: "proxy" };

/** Ҳар хатои сервер, ки Next.js мегирад, ба Telegram-и админ меравад (бо маҳдудият, ниг. lib/error-alert.ts). */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME === "edge") return;
  const { reportError } = await import("@/lib/error-report");
  await reportError({
    place: PLACE[context.routeType] ?? "page",
    route: context.routePath,
    message: error instanceof Error ? error.message : String(error),
    digest: typeof error === "object" && error !== null && "digest" in error ? String(error.digest) : undefined,
  });
};
