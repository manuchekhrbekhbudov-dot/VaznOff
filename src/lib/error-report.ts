import "server-only";
import { notifyAdmin } from "./admin-telegram";
import { decide, formatAlert, isNoise, parseLog, type AlertLog, type SiteError } from "./error-alert";
import { createAdminClient } from "./supabase/admin";

const KEY = "error_alerts";
const DB_WAIT_MS = 2000;
// Агар худи база хомӯш бошад, хотираи ҳамин сервер кор мекунад
let memory: AlertLog = {};

async function readLog(): Promise<AlertLog | null> {
  try {
    const { data, error } = await createAdminClient().from("app_config").select("value").eq("key", KEY)
      .abortSignal(AbortSignal.timeout(DB_WAIT_MS)).maybeSingle();
    return error ? null : parseLog(data?.value);
  } catch {
    return null;
  }
}

async function writeLog(log: AlertLog) {
  try {
    await createAdminClient().from("app_config")
      .upsert({ key: KEY, value: JSON.stringify(log), updated_at: new Date().toISOString() })
      .abortSignal(AbortSignal.timeout(DB_WAIT_MS));
  } catch {
    // хотираи сервер кофист
  }
}

/** Ба Telegram-и админ хабар медиҳад, ки дар сайт хато шуд. Ҳеҷ гоҳ exception намепартояд. */
export async function reportError(e: SiteError): Promise<boolean> {
  try {
    if (isNoise(e.message)) return false;
    const now = new Date();
    // Аввал хотира: ҳангоми сели хатоҳо ба база ҳар бор намеравем
    const quick = decide(memory, e, now.getTime());
    memory = quick.log;
    if (!quick.send) return false;
    const saved = await readLog();
    const d = saved ? decide({ ...saved }, e, now.getTime()) : quick;
    if (saved) await writeLog(d.log);
    if (!d.send) return false;
    return await notifyAdmin(formatAlert(e, now, Math.max(d.missed, quick.missed)));
  } catch (err) {
    console.error("error-report:", err instanceof Error ? err.message : err);
    return false;
  }
}
