// Калидҳои tg / ru / en-ро муқоиса мекунад: ягон калид набояд гум бошад ва ягон қимат холӣ набошад.
import { readFileSync } from "node:fs";

const dir = new URL("../src/i18n/messages/", import.meta.url);
const load = (l) => JSON.parse(readFileSync(new URL(`${l}.json`, dir), "utf8"));
const flat = (o, p = "", out = {}) => {
  for (const [k, v] of Object.entries(o)) {
    const key = p ? `${p}.${k}` : k;
    if (v && typeof v === "object") flat(v, key, out); else out[key] = v;
  }
  return out;
};
const base = (k) => k.replace(/_(zero|one|two|few|many|other)$/, "");
const locales = ["tg", "ru", "en"];
const maps = Object.fromEntries(locales.map((l) => [l, flat(load(l))]));
let errors = 0;
const all = new Set(locales.flatMap((l) => Object.keys(maps[l]).map(base)));
for (const k of all) {
  for (const l of locales) {
    const has = Object.keys(maps[l]).some((x) => base(x) === k);
    if (!has) { console.error(`✗ ${l}: калид нест — ${k}`); errors++; }
  }
}
for (const l of locales) {
  for (const [k, v] of Object.entries(maps[l])) {
    if (typeof v !== "string" || !v.trim()) { console.error(`✗ ${l}: холӣ — ${k}`); errors++; }
    if (/TODO/i.test(v)) { console.error(`✗ ${l}: TODO — ${k}`); errors++; }
  }
}
// Тоҷикӣ: ҳарфҳои «ы» ва «щ» дар тоҷикӣ нестанд
for (const [k, v] of Object.entries(maps.tg)) {
  if (/[ыщ]/i.test(v)) { console.error(`✗ tg: ҳарфи русӣ — ${k}: ${v}`); errors++; }
}
const counts = locales.map((l) => `${l}=${Object.keys(maps[l]).length}`).join(" ");
if (errors) { console.error(`\n${errors} хато. ${counts}`); process.exit(1); }
console.log(`✓ i18n: ҳамаи калидҳо ҳастанд (${all.size} калид; ${counts})`);
