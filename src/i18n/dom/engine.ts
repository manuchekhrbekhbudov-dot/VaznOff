import { libraryName } from "../library-name";
import { CITY, DICT, MONTHS, UNITS, type Row } from "./dict";

export type DomLocale = "ru" | "en";
type Words = Record<string, string>;
export type XlBase = { locale: DomLocale; city: Words; months: Words; units: Words };
/**
 * Қисми луғат барои як забон. Ба ҷои матни тоҷикӣ рақами кӯтоҳи он меравад (hash, 9 ҳарф): файл аз ин ним баробар сабуктар аст.
 * keys[i*9…] — матн, words[i] — тарҷумааш; patterns — қолибҳо бо {0}, онҳо матни пурраро мехоҳанд.
 */
export type XlPart = { keys: string; words: string[]; patterns: [tg: string, to: string][] };
export type Translate = ((text: string, ctx?: "city") => string | null) & {
  add: (part: XlPart) => void;
  /** Номи машқ ва хӯрок аз база */
  names: (list: readonly (readonly [tg: string, name: string])[]) => void;
};

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const colOf = (l: DomLocale) => (l === "ru" ? 1 : 2);

/** Рақами кӯтоҳи матн, 46 бит (cyrb53). Худкифо, мисли translator */
export function hash(s: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(9, "0").slice(-9);
}

export function baseOf(locale: DomLocale): XlBase {
  const words = (o: Readonly<Record<string, readonly [string, string]>>) => Object.fromEntries(Object.entries(o).map(([tg, v]) => [tg, v[colOf(locale) - 1]]));
  return { locale, city: words(CITY), months: words(MONTHS), units: words(UNITS) };
}

export function partOf(locale: DomLocale, rows: readonly Row[]): XlPart {
  const out: XlPart = { keys: "", words: [], patterns: [] }, seen = new Set<string>();
  for (const r of rows) {
    const tg = norm(r[0]), to = r[colOf(locale)];
    if (/\{\d+\}/.test(tg)) { out.patterns.push([tg, to]); continue; }
    if (seen.has(tg)) continue;
    seen.add(tg);
    out.keys += hash(tg);
    out.words.push(to);
  }
  return out;
}

export function makeTranslator(locale: DomLocale, names: readonly (readonly [tg: string, alt: string | null])[] = []): Translate {
  const tr = translator(baseOf(locale), hash);
  tr.add(partOf(locale, DICT));
  tr.names(names.map(([tg, alt]) => [tg, libraryName(tg, alt, locale)]));
  return tr;
}

/**
 * Тарҷумони матн аз рӯи луғат: аввал айнан, баъд қолибҳо бо {0} (рақам ё номи
 * дохилӣ худ низ тарҷума мешавад), баъд санаҳо. Агар тарҷума набошад — null.
 *
 * Функсия худкифо аст: ба саҳифа чун матн меравад (runtime.ts), пас аз берун чизе истифода намекунад.
 */
export function translator(d: XlBase, key: typeof hash): Translate {
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const norm = (s: string) => s.replace(/\s+/g, " ").trim();
  const CYR = /[ӣӯқғҳҷӢӮҚҒҲҶА-Яа-яЁё]/;
  const FRAC: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75 };

  /** Шакли воҳид аз рӯи рақами пеш аз он: «2 пиалы», «5 пиал», «1½ пиалы», «2 bowls» */
  const unitForm = (forms: string, prefix: string) => {
    const f = forms.split("|");
    if (f.length === 1) return forms;
    // «≈ 3–4 » → «4»; «2 × 1 » → «1»
    const last = prefix.replace(/≈/g, "").split(/[×–]/).pop()!.trim();
    const frac = /[½¼¾]|[.,]\d/.test(last);
    const n = Number(last.replace(/[½¼¾]/g, "").replace(",", ".") || 0) + (FRAC[last.slice(-1)] ?? 0);
    if (!last) return f[0];
    if (d.locale === "en") return n > 1 ? f[1] : f[0];
    if (frac) return f[3] ?? f[1];
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return f[0];
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return f[1];
    return f[2] ?? f[1];
  };

  const words = new Map<string, string>();
  const exact = (s: string) => words.get(key(s));
  const patterns: { re: RegExp; order: number[]; names: boolean[]; dst: string; weight: number; len: number }[] = [];
  const pattern = (src: string, dst: string) => {
    const parts = src.split(/\{(\d+)\}/);
    const text = parts.filter((_, i) => i % 2 === 0).join("").replace(/\s/g, "");
    let re = "^";
    const order: number[] = [];
    const names: boolean[] = [];
    parts.forEach((p, i) => {
      if (i % 2 === 0) { re += esc(p); return; }
      re += "(.+?)";
      order.push(Number(p));
      // Ҷойи ном (номи одам, машқ, хӯрок): «Тренер: {0}», «{0}-ро …», «барои {0}», «{0} (…)», «{0} ҷумлаи дароз…»,
      // ва матни озод дар охир: «… хӯрок. {3}» (шарҳи тренер тарҷума намешавад, боқӣ мешавад)
      names.push(/(: |«|барои |Акси |омадед, )$/.test(parts[i - 1]) || /^(-ро|»| \(|, соати )/.test(parts[i + 1] ?? "")
        || (i === 1 && !parts[0] && text.length > 25) || (i === parts.length - 2 && parts[i - 1] === ". "));
    });
    patterns.push({ re: new RegExp(`${re}$`, "s"), order, names, dst, weight: text.length, len: src.length });
  };
  const unitAlt = Object.keys(d.units).sort((a, b) => b.length - a.length).map(esc).join("|");
  const portionRe = new RegExp(`^([≈\\d½¼¾×–.,\\s]*)(${unitAlt})(?: \\((\\d+) г\\))?$`);
  const monthRe = new RegExp(`(\\d{1,2}) (${Object.keys(d.months).join("|")})(?=$|[\\s,.)·])`, "g");

  const core = (s: string, depth: number): string | null => {
    const hit = exact(s);
    if (hit !== undefined) return hit;
    // «ҳангоми дарди зону»: калимаи луғат бо ҳарфи хурд
    const first = s.charAt(0);
    if (first !== first.toUpperCase()) {
      const up = exact(first.toUpperCase() + s.slice(1));
      if (up !== undefined) return /^[A-Z]\w+day$/.test(up) ? up : up.charAt(0).toLowerCase() + up.slice(1); // Monday ҳамеша калон
    }
    if (depth > 2) return null;
    // Порсия («1¾ коса (263 г)») пеш аз қолибҳо: қолиби умумии «{0}{1} ({2} г)» рақамро аз воҳид ҷудо мекард
    const pm = portionRe.exec(s);
    if (pm) {
      const grams = pm[3] ? ` (${pm[3]} ${d.locale === "ru" ? "г" : "g"})` : "";
      return `${pm[1]}${unitForm(d.units[pm[2]], pm[1])}${grams}`;
    }
    for (const p of patterns) {
      const m = p.re.exec(s);
      if (!m) continue;
      const caps = m.slice(1).map((v) => ({ v, t: core(v.trim(), depth + 1) }));
      // Ҷойи рақам («{0} кг», «{0} тренировка») калимаи бегонаро намегирад — вагарна
      // «Сабук тренировка» ё матни аллакай русӣ хато «тарҷума» мешуд
      if (caps.some((c, i) => !p.names[i] && c.t === null && CYR.test(c.v))) continue;
      return p.dst.replace(/\{(\d+)\}/g, (_, n: string) => {
        const c = caps[p.order.indexOf(Number(n))];
        if (!c) return "";
        if (c.t === null) return c.v;
        return (c.v.match(/^\s*/)?.[0] ?? "") + c.t + (c.v.match(/\s*$/)?.[0] ?? "");
      });
    }
    if (monthRe.test(s)) {
      monthRe.lastIndex = 0;
      return s.replace(monthRe, (_, day: string, mo: string) => `${day} ${d.months[mo]}`);
    }
    // «Ҷм 25»; «душанбе, чоршанбе, ҷумъа»: ҳар қисм алоҳида, агар ҳамааш дар луғат бошад
    const day = /^(\S+) (\d{1,2})$/.exec(s);
    const name = day && exact(day[1]);
    if (name) return `${name} ${day[2]}`;
    if (s.includes(", ")) {
      const list = s.split(", ").map((x) => core(x, 3));
      if (list.every((x) => x !== null)) return list.join(", ");
    }
    // «100 г · ≈ ½ дона», «Ворид шудан · VaznOff»: ҳар қисм алоҳида, қисми бе ҳарф бетағйир
    if (s.includes(" · ")) {
      const list = s.split(" · ").map((x) => (CYR.test(x) ? core(x, depth + 1) : x));
      if (list.every((x) => x !== null)) return list.join(" · ");
    }
    return null;
  };

  const tr = (text: string, ctx?: "city") => {
    const n = norm(text);
    if (!n || !CYR.test(n)) return null;
    const out = ctx === "city" && d.city[n] ? d.city[n] : core(n, 0);
    if (out === null || out === n) return null;
    // Аломат баъди пайванд фосила намехоҳад: «админ нависед.» → «админу.»
    const lead = /^\s/.test(text) && !/^[.,;:!?]/.test(out) ? " " : "";
    const trail = /\s$/.test(text) ? " " : "";
    return lead + out + trail;
  };
  return Object.assign(tr, {
    add: (part: XlPart) => {
      part.words.forEach((to, i) => { const k = part.keys.slice(i * 9, i * 9 + 9); if (!words.has(k)) words.set(k, to); });
      for (const [tg, to] of part.patterns) pattern(tg, to);
      // Қолиби дарозтар (матни собиттар) аввал санҷида мешавад; баробар бошанд — он ки фосила дорад:
      // «{0} с» (сония) пеш аз «{0}с» (соат), вагарна «30 с» ба «30 соат» табдил меёфт
      patterns.sort((a, b) => b.weight - a.weight || b.len - a.len);
    },
    names: (list: readonly (readonly [string, string])[]) => { for (const [tg, name] of list) if (name !== tg) words.set(key(norm(tg)), name); },
  });
}
