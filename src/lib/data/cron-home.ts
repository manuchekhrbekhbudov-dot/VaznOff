import "server-only";
import { createAdminClient } from "../supabase/admin";
import { formatDateTj } from "../labels";
import { siteUrl } from "../site";
import { TIMEZONE } from "../health";

/**
 * База ҳар 5 дақиқа сайтро бедор мекунад (cron_tick), то ёдраскуниҳо ва паёмҳо раванд.
 * Ба кадом суроға, дар app_config навишта шудааст. Домен ё сервер иваз шавад, админ онро бо як пахш мегузаронад.
 */
const HOME = "site_url", TICK = "last_tick";

/** Ин қадар вақт хабар набошад, ёдраскуниҳо истодаанд (база ҳар 5 дақиқа занг мезанад) */
const QUIET_MS = 20 * 60_000;
const CLOCK = new Intl.DateTimeFormat("en-GB", { timeZone: TIMEZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export type CronHome = { /** ба кадом суроға занг мезанад */ home: string | null; /** охирин занг: «26 декабр, 13:05» */ last: string | null; quiet: boolean };

export async function getCronHome(now = Date.now()): Promise<CronHome> {
  const { data } = await createAdminClient().from("app_config").select("key, value").in("key", [HOME, TICK]).throwOnError();
  const of = (key: string) => data.find((r) => r.key === key)?.value ?? null;
  const at = of(TICK), d = at ? new Date(at) : null;
  return {
    home: of(HOME),
    last: d && `${formatDateTj(d).replace(/ \d{4}$/, "")}, ${CLOCK.format(d)}`,
    quiet: d !== null && now - d.getTime() > QUIET_MS,
  };
}

/** Ҳеҷ гоҳ exception намепартояд: ин танҳо барои панели админ аст */
export async function noteTick(): Promise<void> {
  const now = new Date().toISOString();
  await createAdminClient().from("app_config").upsert({ key: TICK, value: now, updated_at: now });
}

export async function setCronHome(): Promise<boolean> {
  const { error } = await createAdminClient().from("app_config").upsert({ key: HOME, value: siteUrl(), updated_at: new Date().toISOString() });
  return !error;
}
