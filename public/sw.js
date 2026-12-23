// VaznOff service worker: файлҳои статикиро кэш мекунад, то дар интернети суст зуд кушода шавад.
const STATIC_CACHE = "vaznoff-static-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k))),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  // танҳо файлҳои тағйирнопазир (JS/CSS/шрифт/иконка) — маълумоти шахсӣ кэш намешавад
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(event.request);
        if (hit) return hit;
        const res = await fetch(event.request);
        if (res.ok) cache.put(event.request, res.clone());
        return res;
      }),
    );
  }
});

// Хабар ба телефон (Web Push). Матнро сервер рамз карда мефиристад.
self.addEventListener("push", (event) => {
  let m = {};
  try { m = event.data ? event.data.json() : {}; } catch { /* паёми нофаҳмо */ }
  event.waitUntil(self.registration.showNotification(m.title || "VaznOff", {
    body: m.body || "", tag: m.tag, lang: "tg", icon: "/icons/icon-192.png", badge: "/icons/badge-96.png",
    data: { path: typeof m.path === "string" && /^\/(?!\/)/.test(m.path) ? m.path : "/app" },
  }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.path || "/app", self.location.origin).href;
  event.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: "window", includeUncontrolled: true }))[0];
    if (open) {
      await open.focus();
      try { return await open.navigate(url); } catch { /* саҳифаи берун аз назорат */ }
    }
    return self.clients.openWindow(url);
  })());
});
