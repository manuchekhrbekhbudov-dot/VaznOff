"use client";

import { useEffect, useState } from "react";
import { disablePush, enablePush, getPushKey, pushOn } from "@/app/actions/push";
import { IconBell } from "./icons";
import { Alert, Button } from "./ui";
import { Msg, useAction } from "./useAction";

type State = "wait" | "off" | "on" | "denied" | "ios" | "none";

const bytes = (b64url: string) => Uint8Array.from(atob(b64url.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const same = (a: ArrayBuffer | null | undefined, b: Uint8Array) => !!a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i]);
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

async function look(): Promise<State> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    // iPhone хабарро танҳо барои сайте медиҳад, ки дар экрани асосӣ аст (iOS 16.4+)
    return isIos() && !matchMedia("(display-mode: standalone)").matches ? "ios" : "none";
  }
  if (Notification.permission === "denied") return "denied";
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  return sub && Notification.permission === "granted" && await pushOn(sub.endpoint) ? "on" : "off";
}

/** Ёдраскунӣ ба худи телефон: иҷозат танҳо баъди пахши тугма пурсида мешавад */
export function PushToggle() {
  const a = useAction();
  const [state, setState] = useState<State>("wait");
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    look().catch((): State => "off").then((s) => { if (live) setState(s); });
    // Калидро пешакӣ мегирем: Safari иҷозатро танҳо дарҳол баъди пахши тугма мепурсад
    getPushKey().then((k) => { if (live) setKey(k); }).catch(() => {});
    return () => { live = false; };
  }, []);

  const on = () => a.run(async () => {
    const asked = await Notification.requestPermission();
    if (asked !== "granted") {
      if (asked === "denied") setState("denied");
      return { ok: false, error: "Бе иҷозат хабар намеояд. Тугмаро боз пахш кунед ва «Разрешить»-ро интихоб кунед." };
    }
    try {
      const k = key ?? await getPushKey();
      if (!k) throw new Error("no key");
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
      await navigator.serviceWorker.ready;
      const want = bytes(k);
      let sub = await reg.pushManager.getSubscription();
      if (sub && !same(sub.options.applicationServerKey, want)) { await sub.unsubscribe(); sub = null; }
      sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
      const j = sub.toJSON();
      const r = await enablePush({ endpoint: sub.endpoint, p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "" });
      if (r.ok) setState("on"); else await sub.unsubscribe();
      return r;
    } catch {
      return { ok: false, error: "Пайваст нашуд. Интернетро санҷед ва боз кӯшиш кунед." };
    }
  });
  const off = () => a.run(async () => {
    try {
      const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
      const r = await disablePush(sub?.endpoint ?? "");
      if (r.ok) { await sub?.unsubscribe(); setState("off"); }
      return r;
    } catch { return { ok: false, error: "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед." }; }
  });

  return (
    <div className="space-y-3" data-push={state}>
      {state === "on" ? (
        <>
          {!a.msg && <Alert tone="success">Хабар ба ин телефон меояд.</Alert>}
          <Msg m={a.msg} />
          <Button variant="secondary" loading={a.pending} onClick={off}>Хабарро қатъ кардан</Button>
        </>
      ) : state === "ios" ? (
        <Alert tone="info" title="Аввал VaznOff-ро ба экрани iPhone гузоред">
          <ol className="list-decimal space-y-1 pl-5">
            <li>Дар Safari «Поделиться»-ро пахш кунед.</li>
            <li>«На экран Домой»-ро интихоб кунед.</li>
            <li>VaznOff-ро аз экран кушоед ва ба ҳамин ҷо баргардед.</li>
          </ol>
        </Alert>
      ) : state === "none" ? (
        <Alert tone="info">Ин браузер хабарро дастгирӣ намекунад. Дар Chrome ё Safari кушоед.</Alert>
      ) : state === "denied" ? (
        <Alert tone="warn" title="Хабар дар телефон манъ шудааст">Дар танзимоти браузер барои VaznOff «Уведомления»-ро иҷозат диҳед, баъд ин саҳифаро аз нав кушоед.</Alert>
      ) : (
        <>
          <p className="text-sm text-fg-muted">Ёдраскуниҳо ба экрани телефон меоянд, ҳатто вақте ки сайт пӯшида аст.</p>
          <Msg m={a.msg} />
          <Button variant="secondary" loading={a.pending} disabled={state === "wait"} onClick={on}><IconBell size={20} /> Хабарро фаъол кардан</Button>
        </>
      )}
    </div>
  );
}
