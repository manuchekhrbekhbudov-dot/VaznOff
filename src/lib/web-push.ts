/**
 * Web Push бе китобхонаи иловагӣ: рамзгузории паём (RFC 8291, aes128gcm) ва имзои VAPID (RFC 8292).
 * Функсияҳои тоза, бе база. Дурустӣ бо мисоли худи RFC санҷида мешавад (web-push.test.ts).
 */
import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign, type ECDH } from "node:crypto";

export type PushKeys = { public: string; private: string };
export type PushTarget = { endpoint: string; p256dh: string; auth: string };

const b64 = (b: Buffer) => b.toString("base64url");
const raw = (s: string) => Buffer.from(s, "base64url");

/** Калиди нави VAPID: нуқтаи кушода (65 байт) ва калиди махфӣ (32 байт) */
export function newPushKeys(): PushKeys {
  const e = createECDH("prime256v1");
  e.generateKeys();
  // Node сифрҳои аввалро мепартояд: калид ҳамеша 32 байт бошад
  return { public: b64(e.getPublicKey()), private: b64(Buffer.concat([Buffer.alloc(32), e.getPrivateKey()]).subarray(-32)) };
}

/** Хидматҳои push-и браузерҳо. Сервер ба суроғаи дигар дархост намефиристад, ҳатто агар мизоҷ онро фиристад. */
const HOSTS = [/^fcm\.googleapis\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)*push\.services\.mozilla\.com$/, /^([\w-]+\.)*notify\.windows\.com$/];

export function pushEndpointOk(endpoint: string, testOrigin?: string): boolean {
  let u: URL;
  try { u = new URL(endpoint); } catch { return false; }
  if (testOrigin && u.origin === testOrigin) return true;
  return u.protocol === "https:" && !u.port && !u.username && !u.password && HOSTS.some((h) => h.test(u.hostname));
}

/** Калидҳои браузер: нуқтаи P-256 (65 байт, аввалаш 0x04) ва сирри 16-байта */
export function pushKeysOk(p256dh: string, auth: string): boolean {
  if (!/^[\w-]+$/.test(p256dh) || !/^[\w-]+$/.test(auth) || raw(auth).length !== 16) return false;
  const p = raw(p256dh);
  if (p.length !== 65 || p[0] !== 4) return false;
  try {
    const e = createECDH("prime256v1");
    e.generateKeys();
    e.computeSecret(p); // нуқта дар каҷхат набошад, хато медиҳад
    return true;
  } catch { return false; }
}

const RECORD = 4096;

/** Паёмро танҳо ҳамон телефон кушода метавонад: хидмати push мундариҷаро намебинад */
export function encryptPush(payload: string, to: Pick<PushTarget, "p256dh" | "auth">, fixed?: { ecdh: ECDH; salt: Buffer }): Buffer {
  const data = Buffer.from(payload, "utf8");
  if (data.length > RECORD - 17 - 86) throw new Error("push payload too long");
  const salt = fixed?.salt ?? randomBytes(16);
  const e = fixed?.ecdh ?? createECDH("prime256v1");
  if (!fixed) e.generateKeys();
  const mine = e.getPublicKey(), theirs = raw(to.p256dh);
  const ikm = Buffer.from(hkdfSync("sha256", e.computeSecret(theirs), raw(to.auth), Buffer.concat([Buffer.from("WebPush: info\0"), theirs, mine]), 32));
  const key = Buffer.from(hkdfSync("sha256", ikm, salt, "Content-Encoding: aes128gcm\0", 16));
  const nonce = Buffer.from(hkdfSync("sha256", ikm, salt, "Content-Encoding: nonce\0", 12));
  const c = createCipheriv("aes-128-gcm", key, nonce);
  const body = Buffer.concat([c.update(Buffer.concat([data, Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const head = Buffer.alloc(5);
  head.writeUInt32BE(RECORD, 0);
  head[4] = mine.length;
  return Buffer.concat([salt, head, mine, body]);
}

/** Сарлавҳаи Authorization: сервер исбот мекунад, ки паём аз ҳамин сайт аст */
export function vapidHeader(endpoint: string, keys: PushKeys, subject: string, now = Date.now()): string {
  const pub = raw(keys.public);
  const key = createPrivateKey({
    format: "jwk", key: { kty: "EC", crv: "P-256", x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33, 65)), d: keys.private },
  });
  const part = (o: object) => b64(Buffer.from(JSON.stringify(o)));
  const body = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })}`;
  return `vapid t=${body}.${b64(sign("sha256", Buffer.from(body), { key, dsaEncoding: "ieee-p1363" }))}, k=${keys.public}`;
}

/** Ин паёмҳо шабона намераванд: телефон касеро аз хоб бедор накунад */
export const DAY_ONLY = ["missed_3", "client_missed_3", "weigh_reminder", "comeback", "weekly_summary"];
/** Ҳар тик (5 дақиқа) чанд вақт мефиристад; боқимонда бо тики навбатӣ меравад. Ҳадди роут: maxDuration. */
export const DELIVERY_MS = 40_000;
/** «Тренировка баъд аз 30 дақиқа» баъди 30 дақиқа маъно надорад: онро дигар намефиристем (филтри PostgREST) */
export const freshOnly = (now: Date): string =>
  `kind.neq.workout_reminder,created_at.gte.${new Date(now.getTime() - 30 * 60_000).toISOString()}`;
/** Аз 22:00 то 7:00 бо вақти Душанбе (UTC+5) */
export const isQuiet = (now: Date): boolean => { const h = (now.getUTCHours() + 5) % 24; return h >= 22 || h < 7; };
