import "server-only";
import { createAdminClient } from "../supabase/admin";
import { siteUrl } from "../telegram";
import { DAY_ONLY, DELIVERY_MS, encryptPush, freshOnly, isQuiet, newPushKeys, pushEndpointOk, vapidHeader, type PushKeys, type PushTarget } from "../web-push";

type Admin = ReturnType<typeof createAdminClient>;
export type PushMessage = { title: string; body: string; path?: string; tag?: string };

/** PUSH_TEST_ORIGIN — танҳо барои санҷиши маҳаллӣ (хидмати қалбакӣ); дар Vercel гузошта намешавад */
export const endpointAllowed = (endpoint: string) => pushEndpointOk(endpoint, process.env.PUSH_TEST_ORIGIN);

let keysCache: PushKeys | null = null;
/** Калиди VAPID аз Vault. Бори аввал сохта мешавад; агар ду сервер якбора созанд, база якеро нигоҳ медорад. */
export async function pushKeys(admin: Admin): Promise<PushKeys | null> {
  if (keysCache) return keysCache;
  const { data, error } = await admin.rpc("push_keys");
  if (error) return null;
  let keys = data as PushKeys | null;
  if (!keys) {
    const fresh = newPushKeys();
    keys = (await admin.rpc("push_keys", { p_public: fresh.public, p_private: fresh.private })).data as PushKeys | null;
  }
  return (keysCache = keys);
}

/** «gone»: телефон дигар хабар намегирад (барнома нест шуд ё иҷозат гирифта шуд) */
export async function sendPush(to: PushTarget, m: PushMessage, keys: PushKeys, ttl: number): Promise<"ok" | "gone" | "fail"> {
  if (!endpointAllowed(to.endpoint)) return "gone";
  try {
    const res = await fetch(to.endpoint, {
      method: "POST",
      headers: {
        Authorization: vapidHeader(to.endpoint, keys, siteUrl()), "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream", TTL: String(ttl), Urgency: "high",
      },
      body: new Uint8Array(encryptPush(JSON.stringify(m), to)),
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(6000),
    });
    return res.ok ? "ok" : res.status === 404 || res.status === 410 ? "gone" : "fail";
  } catch { return "fail"; }
}

/** Эмодзи дар сарлавҳаи хабар мемонад; паёми дароз кӯтоҳ мешавад, то дар телефон ҷой шавад */
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const LIMIT = 200, AT_ONCE = 25;

/** Хабарҳои 24 соати охир ба телефонҳое мераванд, ки пеш аз он иҷозат додаанд. Ҳар хабар як бор, то вақти тик тамом шавад. */
export async function deliverPush(now = new Date()): Promise<{ pushed: number; push_failed: number }> {
  const end = Date.now() + DELIVERY_MS;
  const all = { pushed: 0, push_failed: 0 };
  for (let more = true; more && Date.now() < end;) {
    const part = await deliverPart(now);
    all.pushed += part.pushed;
    all.push_failed += part.push_failed;
    more = part.rows === LIMIT;
  }
  return all;
}

async function deliverPart(now: Date): Promise<{ rows: number; pushed: number; push_failed: number }> {
  const admin = createAdminClient();
  const none = { rows: 0, pushed: 0, push_failed: 0 };
  let q = admin.from("notifications")
    .select("id, kind, title, body, data, created_at, profiles!inner(status, push_subscriptions!inner(id, endpoint, p256dh, auth, created_at))")
    .is("push_sent_at", null).gte("created_at", new Date(now.getTime() - 24 * 3600_000).toISOString()).or(freshOnly(now))
    .eq("profiles.status", "active").order("created_at").order("id").limit(LIMIT);
  if (isQuiet(now)) q = q.not("kind", "in", `(${DAY_ONLY.join(",")})`);
  const { data: rows, error } = await q;
  if (error || !rows?.length) return none;
  const keys = await pushKeys(admin);
  if (!keys) return none;

  // Аввал қайд мекунем: агар сервер дар миёна қатъ шавад, ҳамон хабар дубора намеояд
  const { data: mine } = await admin.from("notifications").update({ push_sent_at: now.toISOString() })
    .in("id", rows.map((r) => r.id)).is("push_sent_at", null).select("id");
  const taken = new Set((mine ?? []).map((r) => r.id));
  const jobs = rows.filter((r) => taken.has(r.id)).flatMap((r) => {
    const { path } = r.data as { path?: string };
    const m: PushMessage = { title: cut(r.title, 80), body: cut(r.body ?? "", 300), path: path ?? "/app", tag: r.kind };
    // Ёдраскунии тренировка баъди ним соат маъно надорад
    const ttl = r.kind === "workout_reminder" ? 1800 : 12 * 3600;
    return r.profiles.push_subscriptions.filter((s) => s.created_at <= r.created_at).map((s) => ({ s, m, ttl }));
  });
  let pushed = 0, push_failed = 0;
  const gone = new Set<string>();
  for (let i = 0; i < jobs.length; i += AT_ONCE) {
    await Promise.all(jobs.slice(i, i + AT_ONCE).map(async ({ s, m, ttl }) => {
      const r = await sendPush(s, m, keys, ttl);
      if (r === "ok") pushed++; else push_failed++;
      if (r === "gone") gone.add(s.id);
    }));
  }
  if (gone.size) await admin.from("push_subscriptions").delete().in("id", [...gone]);
  return { rows: rows.length, pushed, push_failed };
}
