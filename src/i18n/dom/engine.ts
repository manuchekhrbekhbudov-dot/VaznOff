import { libraryName } from "../library-name";
import { CITY, DICT, MONTHS, UNITS } from "./dict";

export type DomLocale = "ru" | "en";
export type Translate = (text: string, ctx?: "city") => string | null;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const CYR = /[ӣӯқғҳҷӢӮҚҒҲҶА-Яа-яЁё]/;

/**
 * Тарҷумони матн аз рӯи луғат: аввал айнан, баъд қолибҳо бо {0} (рақам ё номи
 * дохилӣ худ низ тарҷума мешавад), баъд санаҳо. Агар тарҷума набошад — null.
 */
export function makeTranslator(locale: DomLocale, names: readonly (readonly [tg: string, alt: string | null])[] = []): Translate {
  const col = locale === "ru" ? 1 : 2;
  const exact = new Map<string, string>();
  // Номи машқ ва хӯрок аз база
  for (const [tg, alt] of names) if (alt) exact.set(norm(tg), libraryName(tg, alt, locale));
  const patterns: { re: RegExp; order: number[]; names: boolean[]; dst: string; weight: number; len: number }[] = [];
  for (const row of DICT) {
    const src = norm(row[0]);
    const dst = row[col];
    if (!/\{\d+\}/.test(src)) {
      if (!exact.has(src)) exact.set(src, dst);
      continue;
    }
    const parts = src.split(/\{(\d+)\}/);
    const text = parts.filter((_, i) => i % 2 === 0).join("").replace(/\s/g, "");
    let re = "^";
    const order: number[] = [];
    const names: boolean[] = [];
    parts.forEach((p, i) => {
      if (i % 2 === 0) { re += esc(p); return; }
      re += "(.+?)";
      order.push(Number(p));
      // Ҷойи ном (номи одам, машқ, хӯрок): «Тренер: {0}», «{0}-ро …», «барои {0}», «{0} (…)», «{0} ҷумлаи дароз…»
      names.push(/(: |«|барои |Акси )$/.test(parts[i - 1]) || /^(-ро|»| \(|, соати )/.test(parts[i + 1] ?? "")
        || (i === 1 && !parts[0] && text.length > 25));
    });
    patterns.push({ re: new RegExp(`${re}$`, "s"), order, names, dst, weight: text.length, len: src.length });
  }
  // Қолиби дарозтар (матни собиттар) аввал санҷида мешавад; баробар бошанд — он ки фосила дорад:
  // «{0} с» (сония) пеш аз «{0}с» (соат), вагарна «30 с» ба «30 соат» табдил меёфт
  patterns.sort((a, b) => b.weight - a.weight || b.len - a.len);
  const unitAlt = Object.keys(UNITS).sort((a, b) => b.length - a.length).map(esc).join("|");
  const portionRe = new RegExp(`^([≈\\d½¼¾×–.,\\s]*)(${unitAlt})(?: \\((\\d+) г\\))?$`);
  const monthRe = new RegExp(`(\\d{1,2}) (${Object.keys(MONTHS).join("|")})(?=$|[\\s,.)·])`, "g");

  const core = (s: string, depth: number): string | null => {
    const hit = exact.get(s);
    if (hit !== undefined) return hit;
    // «ҳангоми дарди зону»: калимаи луғат бо ҳарфи хурд
    const first = s.charAt(0);
    if (first !== first.toUpperCase()) {
      const up = exact.get(first.toUpperCase() + s.slice(1));
      if (up !== undefined) return /^[A-Z]\w+day$/.test(up) ? up : up.charAt(0).toLowerCase() + up.slice(1); // Monday ҳамеша калон
    }
    if (depth > 2) return null;
    // Порсия («1¾ коса (263 г)») пеш аз қолибҳо: қолиби умумии «{0}{1} ({2} г)» рақамро аз воҳид ҷудо мекард
    const pm = portionRe.exec(s);
    if (pm) {
      const grams = pm[3] ? ` (${pm[3]} ${locale === "ru" ? "г" : "g"})` : "";
      return `${pm[1]}${unitForm(UNITS[pm[2]][col - 1], pm[1], locale)}${grams}`;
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
      return s.replace(monthRe, (_, d: string, mo: string) => `${d} ${MONTHS[mo][col - 1]}`);
    }
    // «Ҷм 25»; «душанбе, чоршанбе, ҷумъа»: ҳар қисм алоҳида, агар ҳамааш дар луғат бошад
    const day = /^(\S+) (\d{1,2})$/.exec(s);
    if (day && exact.has(day[1])) return `${exact.get(day[1])} ${day[2]}`;
    if (s.includes(", ")) {
      const list = s.split(", ").map((x) => core(x, 3));
      if (list.every((x) => x !== null)) return list.join(", ");
    }
    // «100 г · ≈ ½ дона»: ҳар қисм алоҳида, қисми бе ҳарф бетағйир
    if (s.includes(" · ")) {
      const list = s.split(" · ").map((x) => (CYR.test(x) ? core(x, depth + 1) : x));
      if (list.every((x) => x !== null)) return list.join(" · ");
    }
    return null;
  };

  return (text, ctx) => {
    const n = norm(text);
    if (!n || !CYR.test(n)) return null;
    let out: string | null;
    if (ctx === "city" && CITY[n]) out = CITY[n][col - 1];
    else out = core(n, 0);
    if (out === null || out === n) return null;
    // Аломат баъди пайванд фосила намехоҳад: «админ нависед.» → «админу.»
    const lead = /^\s/.test(text) && !/^[.,;:!?]/.test(out) ? " " : "";
    const trail = /\s$/.test(text) ? " " : "";
    return lead + out + trail;
  };
}

const FRAC: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75 };

/** Шакли воҳид аз рӯи рақами пеш аз он: «2 пиалы», «5 пиал», «1½ пиалы», «2 bowls» */
export function unitForm(forms: string, prefix: string, locale: string): string {
  const f = forms.split("|");
  if (f.length === 1) return forms;
  // «≈ 3–4 » → «4»; «2 × 1 » → «1»
  const last = prefix.replace(/≈/g, "").split(/[×–]/).pop()!.trim();
  const frac = /[½¼¾]|[.,]\d/.test(last);
  const n = Number(last.replace(/[½¼¾]/g, "").replace(",", ".") || 0) + (FRAC[last.slice(-1)] ?? 0);
  if (!last) return f[0];
  if (locale === "en") return n > 1 ? f[1] : f[0];
  if (frac) return f[3] ?? f[1];
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return f[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return f[1];
  return f[2] ?? f[1];
}
