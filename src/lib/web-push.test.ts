import { createDecipheriv, createECDH, createPublicKey, hkdfSync, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import { encryptPush, freshOnly, isQuiet, newPushKeys, pushEndpointOk, pushKeysOk, vapidHeader } from "./web-push";

const raw = (s: string) => Buffer.from(s, "base64url");
// Мисоли худи RFC 8291, қисми 5: https://www.rfc-editor.org/rfc/rfc8291#section-5
const RFC = {
  text: "When I grow up, I want to be a watermelon",
  p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  auth: "BTBZMqHH6r4Tts7J_aSIgg",
  server: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
  salt: "DGv6ra1nlYgDCS1FRnbzlw",
  body: "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
};

describe("Web Push", () => {
  it("рамзгузорӣ айнан бо мисоли RFC 8291 як аст", () => {
    const ecdh = createECDH("prime256v1");
    ecdh.setPrivateKey(raw(RFC.server));
    expect(encryptPush(RFC.text, RFC, { ecdh, salt: raw(RFC.salt) }).toString("base64url")).toBe(RFC.body);
  });

  it("матни тоҷикиро телефон мекушояд, вале бе калидаш не", () => {
    const phone = createECDH("prime256v1");
    phone.generateKeys();
    const auth = Buffer.from("0123456789abcdef"), text = JSON.stringify({ title: "Ҷамъбасти ҳафта", body: "Вазн 0,6 кг кам шуд." });
    const b = encryptPush(text, { p256dh: phone.getPublicKey().toString("base64url"), auth: auth.toString("base64url") });
    const open = (e: typeof phone) => {
      const salt = b.subarray(0, 16), srv = b.subarray(21, 86), data = b.subarray(86);
      const ikm = Buffer.from(hkdfSync("sha256", e.computeSecret(srv), auth, Buffer.concat([Buffer.from("WebPush: info\0"), phone.getPublicKey(), srv]), 32));
      const d = createDecipheriv("aes-128-gcm", Buffer.from(hkdfSync("sha256", ikm, salt, "Content-Encoding: aes128gcm\0", 16)), Buffer.from(hkdfSync("sha256", ikm, salt, "Content-Encoding: nonce\0", 12)));
      d.setAuthTag(data.subarray(-16));
      return Buffer.concat([d.update(data.subarray(0, -16)), d.final()]);
    };
    expect(open(phone).toString()).toBe(`${text}\u0002`);
    const other = createECDH("prime256v1");
    other.generateKeys();
    expect(() => open(other)).toThrow();
    expect(() => encryptPush("а".repeat(4000), RFC)).toThrow();
  });

  it("имзои VAPID дуруст аст ва танҳо барои ҳамон хидмат", () => {
    const keys = newPushKeys();
    expect(keys.public).toHaveLength(87);
    expect(keys.private).toHaveLength(43);
    const h = vapidHeader("https://web.push.apple.com/abc", keys, "https://vaznoff.vercel.app", 1_800_000_000_000);
    const [, jwt, k] = /^vapid t=([\w.-]+), k=([\w-]+)$/.exec(h)!;
    expect(k).toBe(keys.public);
    const [a, b, s] = jwt.split(".");
    expect(JSON.parse(raw(b).toString())).toEqual({ aud: "https://web.push.apple.com", exp: 1_800_043_200, sub: "https://vaznoff.vercel.app" });
    const p = raw(k);
    const pub = createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: p.subarray(1, 33).toString("base64url"), y: p.subarray(33).toString("base64url") } });
    expect(verify("sha256", Buffer.from(`${a}.${b}`), { key: pub, dsaEncoding: "ieee-p1363" }, raw(s))).toBe(true);
  });

  it("танҳо ба хидматҳои маълуми push дархост меравад", () => {
    for (const ok of ["https://fcm.googleapis.com/fcm/send/x", "https://web.push.apple.com/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-par02p.notify.windows.com/w/?token=x"]) expect(pushEndpointOk(ok), ok).toBe(true);
    for (const bad of ["http://fcm.googleapis.com/x", "https://evil.com/x", "https://fcm.googleapis.com.evil.com/x", "https://evilpush.apple.com.ru/x", "https://xpush.apple.com/x", "https://fcm.googleapis.com:8443/x", "https://a:b@fcm.googleapis.com/x", "http://127.0.0.1:8099/x", "http://169.254.169.254/", "x"]) expect(pushEndpointOk(bad), bad).toBe(false);
    expect(pushEndpointOk("http://127.0.0.1:8097/x", "http://127.0.0.1:8097")).toBe(true);
  });

  it("калидҳои нодурусти браузер қабул намешаванд", () => {
    expect(pushKeysOk(RFC.p256dh, RFC.auth)).toBe(true);
    expect(pushKeysOk(RFC.p256dh, "AAAA")).toBe(false);
    expect(pushKeysOk(`${RFC.p256dh.slice(0, -4)}AAAA`, RFC.auth)).toBe(false);
    expect(pushKeysOk("", "")).toBe(false);
  });

  it("аз 22:00 то 7:00 (Душанбе) шаб аст", () => {
    const at = (h: string) => isQuiet(new Date(`2026-12-24T${h}:00+05:00`));
    expect([at("21:59"), at("22:00"), at("00:05"), at("06:59"), at("07:00"), at("12:00")]).toEqual([false, true, true, true, false, false]);
  });

  it("«тренировка баъд аз 30 дақиқа» баъди 30 дақиқа фиристода намешавад, дигар паёмҳо мераванд", () => {
    expect(freshOnly(new Date("2026-12-24T18:00:00Z"))).toBe("kind.neq.workout_reminder,created_at.gte.2026-12-24T17:30:00.000Z");
  });
});
