/** Калиди умумӣ бо renew() дар net.ts: саҳифа худаш аз як бор дар як дақиқа бештар аз нав кушода намешавад */
export const RENEW_KEY = "vz-renew";

/**
 * Наҷоти саҳифа дар интернети бад: саҳифа намоён, вале мурда мемонд, ягон тугма кор намекард. Ду сабаб дошт:
 * 1. Файли JS ё CSS, ки дар HTML навишта шудааст, бор нашуд. Он боз пурсида мешавад (то 12 бор).
 *    Файлҳои дигарро (onerror доранд) худи Next.js такрор мекунад.
 * 2. HTML дар нима канда шуд. 10 сония ягон чизи нав наояд (30, агар файле дар роҳ бошад) ва интернет кор кунад,
 *    саҳифа аз нав кушода мешавад. data-on: сайт зинда шуд; data-wait: скелети саҳифа (loading.tsx).
 * Дар layout ҳамчун type="module" async меистад: скрипти оддӣ CSS-ро интизор мешавад ва дар канда шудан иҷро намешуд.
 */
export const RESCUE_SCRIPT = `var d=document,last=0,still=0,files=()=>performance.getEntriesByType("resource").map(x=>x.name);
addEventListener("error",e=>{var o=e.target,u=o.src||o.rel=="stylesheet"&&o.href,n=1+ +(o.dataset&&o.dataset.n||0);if(!u||!u.includes("/_next/static/")||o.onerror||n>12)return;setTimeout(()=>{var c=d.createElement(o.tagName);for(var a of o.attributes)c.setAttribute(a.name,a.value);c.dataset.n=n;d.head.append(c)},Math.min(n,5)*600)},true);
var t=setInterval(()=>{if("on"in d.documentElement.dataset&&(d.readyState!="loading"||!d.querySelector("[data-wait]")))return clearInterval(t);var f=files(),n=d.getElementsByTagName("*").length+f.length;if(n!=last){last=n;still=0;return}
if(++still<([...d.querySelectorAll("script[src]:not([nomodule]),link[rel=stylesheet]")].some(o=>!f.includes(o.src||o.href))?30:10))return;still=0;
fetch("/icons/icon-192.png",{method:"HEAD",cache:"no-store"}).then(()=>{var m=sessionStorage,w=Date.now();if(w-m.getItem("${RENEW_KEY}")<6e4)return;m.setItem("${RENEW_KEY}",w);location.reload()}).catch(()=>{})},1000)`;
