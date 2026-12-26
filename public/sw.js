// VaznOff service worker: файлҳои статикиро кэш мекунад, то дар интернети суст зуд кушода шавад,
// ва ҳангоми набудани интернет саҳифаи фаҳмо нишон медиҳад.
const STATIC_CACHE = "vaznoff-static-v1";
// Ҳар нашри сайт файлҳои нав дорад (≈ 90): танҳо охиринҳо мемонанд, вагарна хотираи телефон пур мешавад
const KEEP = 250;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(Promise.all([
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k)))),
    // саҳифа ҳамзамон бо бедор шудани service worker дархост мешавад, на баъди он
    self.registration.navigationPreload ? self.registration.navigationPreload.enable() : null,
  ]).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(page(event));
    event.waitUntil(trim());
  } else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    // танҳо файлҳои тағйирнопазир (JS/CSS/шрифт/иконка) — маълумоти шахсӣ кэш намешавад
    event.respondWith(file(event));
  }
});

async function page(event) {
  try {
    // 20 сония ҷавоб наояд, экрани холӣ намемонад (дар барномаи экрани асосӣ тугмаи «аз нав» нест)
    return await Promise.race([
      (async () => (await event.preloadResponse) || fetch(event.request))(),
      new Promise((_, no) => setTimeout(no, 20_000)),
    ]);
  } catch {
    return new Response(OFFLINE, { status: 503, headers: {
      "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'",
    } });
  }
}

async function file(event) {
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(event.request);
  if (hit) return hit;
  const res = await fetch(event.request);
  if (res.ok) event.waitUntil(cache.put(event.request, res.clone()).catch(() => { /* хотираи телефон пур аст */ }));
  return res;
}

let trimmed = false;
async function trim() {
  if (trimmed) return;
  trimmed = true;
  const cache = await caches.open(STATIC_CACHE);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - KEEP)).map((k) => cache.delete(k)));
}

// Саҳифаи «интернет нест ё суст»: ҳама чиз дар дохилаш. Забон ва режим мисли худи сайт. Интернет баргардад, худаш кушода мешавад.
const OFFLINE = `<!doctype html><html lang="tg"><head><meta charset="utf-8"><title>VaznOff</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>
html{color-scheme:light;--bg:#f4f7f3;--fg:#101c15;--mut:#42534a}
html[data-theme=dark]{color-scheme:dark;--bg:#0c1511;--fg:#edf4ef;--mut:#b3c4b9}
body{margin:0;min-height:100vh;min-height:100dvh;box-sizing:border-box;padding:1.5rem;display:grid;place-items:center;background:var(--bg);color:var(--fg);font:1rem/1.5 system-ui,-apple-system,sans-serif}
main{width:100%;max-width:22rem;text-align:center}
h1{margin:1.5rem 0 .5rem;font-size:1.625rem;line-height:1.15;font-weight:800}
p{margin:0;color:var(--mut)}
button{width:100%;min-height:3rem;margin:1.5rem 0 .75rem;border:0;border-radius:.875rem;background:#15803d;color:#fff;font:700 1rem/1 system-ui,-apple-system,sans-serif}
button:focus-visible{outline:3px solid #16a34a;outline-offset:3px}
#s{min-height:1.5rem;font-size:.875rem}
</style></head><body><main>
<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#16A34A"/><g fill="#fff"><rect x="9" y="15" width="6" height="18" rx="2"/><rect x="16" y="18.5" width="4.5" height="11" rx="1.5"/><rect x="20" y="22.5" width="24" height="3" rx="1.5"/><rect x="43.5" y="18.5" width="4.5" height="11" rx="1.5"/><rect x="49" y="15" width="6" height="18" rx="2"/></g><path d="M21 39 32 50 43 39" stroke="#fff" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
<h1 id="h"></h1><p id="p"></p><button type="button" id="b"></button><p id="s" role="status"></p>
</main><script>
(function(){
var T={tg:["Интернет нест ё суст аст","Вақте интернет баргардад, саҳифа худаш кушода мешавад.","Аз нав кӯшиш кардан","Месанҷем…","Ҳоло ҳам пайваст нашуд."],
ru:["Интернета нет или он слабый","Когда интернет появится, страница откроется сама.","Попробовать снова","Проверяем…","Пока не получилось."],
en:["The internet is off or slow","When the internet is back, the page will open by itself.","Try again","Checking…","Still no connection."]};
var r=document.documentElement,l=(document.cookie.match(/(?:^|; )vz-locale=(ru|en)/)||[0,"tg"])[1],t=T[l],d="";
try{d=localStorage.getItem("vz-theme")||""}catch(e){}
r.lang=l;r.dataset.theme=d==="dark"||d!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
function $(i){return document.getElementById(i)}
$("h").textContent=t[0];$("p").textContent=t[1];$("b").textContent=t[2];
function look(){var c=new AbortController();setTimeout(function(){c.abort()},9000);return fetch(location.href,{method:"HEAD",cache:"no-store",redirect:"manual",signal:c.signal}).then(function(){location.reload()})}
$("b").onclick=function(){$("s").textContent=t[3];setTimeout(function(){look().catch(function(){$("s").textContent=t[4]})},400)};
function quiet(){if(document.visibilityState==="visible")look().catch(function(){})}
addEventListener("online",quiet);setInterval(quiet,4000);
})();
</script></body></html>`;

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
