import type { DomLocale } from "./engine";

/** Саҳифаҳое, ки матнашон дар қисми боқии луғат аст (files.ts): онҳо ҳарду қисмро интизор мешаванд */
export const MORE_PAGES = "admin|trainer|faq|terms|privacy|sources|chat";

/** Файлҳои луғат (files.ts). Нусха дар суроға аст: телефон онҳоро танҳо баъди тағйири луғат аз нав бор мекунад */
export const langUrl = (l: DomLocale, more = false, version = process.env.LANG_VERSION) => `/lang/${l}${more ? "-more" : ""}.js?v=${version}`;

const chosen = (cookie: string) => `(document.cookie.match(/(?:^|; )${cookie}=(ru|en)/)||[])[1]`;

/** Пеш аз намоиши саҳифа: дар русӣ ва англисӣ мундариҷа то тарҷума пинҳон аст, на зиёда аз 3 сония */
export const langHold = (cookie: string) =>
  `(function(){var l=${chosen(cookie)},r=document.documentElement;if(l){r.lang=l;r.dataset.xl="pending";setTimeout(function(){delete r.dataset.xl},3000)}})();`;

/**
 * Тарҷумонро (runtime.ts) бор мекунад. Дар layout ҳамчун type="module" async меистад: скрипти оддӣ CSS-ро интизор
 * мешавад ва луғат дертар меомад. Интернет канда шавад, баъди 3 сония боз кӯшиш мекунад.
 */
export const langLoad = (cookie: string) => {
  const urls = { ru: [langUrl("ru"), langUrl("ru", true)], en: [langUrl("en"), langUrl("en", true)] };
  return `var d=document,add=(t,o)=>d.head.appendChild(Object.assign(d.createElement(t),o));
window.vzLang=(l,again)=>{var u=${JSON.stringify(urls)}[l];if(!u||window.vzXl||!again&&d.querySelector("script[data-lang]"))return;
window.vzNames??=fetch("/api/names/"+l).then(r=>r.ok?r.json():[]).catch(()=>[]);
var s=add("script",{src:u[0],async:true,fetchPriority:"high",onerror(){setTimeout(()=>{s.remove();vzLang(l,1)},3000)}});s.dataset.lang=l;
if(/^\\/(${MORE_PAGES})(\\/|$)/.test(location.pathname))add("link",{rel:"preload",as:"script",href:u[1]})};
{let l=${chosen(cookie)};${process.env.NODE_ENV === "development" ? `addEventListener("load",()=>setTimeout(vzLang,400,l))` : "vzLang(l)"}}`;
};
