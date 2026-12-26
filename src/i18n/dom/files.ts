import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MORE_PAGES, langUrl } from "./boot";
import { DICT, type Row } from "./dict";
import { partOf } from "./engine";
import en from "../messages/en.json";
import ru from "../messages/ru.json";
import tg from "../messages/tg.json";
import type { Messages } from "../translate";
import { mainScript, moreScript } from "./runtime";

/** Файлҳое, ки матнашон танҳо дар саҳифаҳои MORE_PAGES мебарояд */
const MORE_FILES = new RegExp(`^/app/\\(app\\)/(${MORE_PAGES})/|^/app/actions/(admin|trainer)|^/lib/(chat|sources|admin|legal)`);

function texts(dir: string): { path: string; text: string }[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return e.name === "i18n" ? [] : texts(path);
    return /\.tsx?$/.test(path) && !path.includes(".test.") ? [{ path, text: readFileSync(path, "utf8").replace(/\s+/g, " ") }] : [];
  });
}

/** Матнҳои messages/*.json: саҳифаҳои статикӣ онҳоро ба тоҷикӣ мефиристанд, то зинда шудан луғат тарҷума мекунад */
const messageRows = (a: Messages, b: Messages, c: Messages): Row[] => Object.entries(a).flatMap(([k, v]) =>
  typeof v === "string" ? (v.includes("{") ? [] : [[v, b[k] as string, c[k] as string]]) : messageRows(v, b[k] as Messages, c[k] as Messages));

/**
 * Луғат ду қисм аст: асосӣ дарҳол бор мешавад, боқӣ (админ, тренер, саволҳо, шартҳо, манбаъҳо, чат) баъд аз саҳифа.
 * Ҷудокунӣ худкор аст: матн дар кадом файл навишта шудааст. Ёфт нашуд (масалан, аз база меояд) — асосӣ.
 */
export function splitDict(src = join(process.cwd(), "src")): { main: Row[]; more: Row[] } {
  const files = texts(src).map((f) => ({ more: MORE_FILES.test(f.path.slice(src.length)), text: f.text }));
  const here = files.filter((f) => !f.more).map((f) => f.text).join("\n"), there = files.filter((f) => f.more).map((f) => f.text).join("\n");
  const main: Row[] = [], more: Row[] = [];
  for (const row of DICT) {
    // қолиб: қисми дарозтарини байни {0}-ҳо
    const text = row[0].split(/\{\d+\}/).sort((a, b) => b.length - a.length)[0].replace(/\s+/g, " ").trim();
    (!here.includes(text) && there.includes(text) ? more : main).push(row);
  }
  return { main: [...main, ...messageRows(tg, ru, en)], more };
}

/** Тарҷумон ва луғатро ба public/lang менависад (next.config.ts) ва нусхаашонро бармегардонад */
export function writeLangFiles(root = process.cwd()): string {
  const { main, more } = splitDict(join(root, "src")), dir = join(root, "public/lang");
  const files = (version: string) => (["ru", "en"] as const).flatMap((l) => [
    { name: `${l}.js`, code: mainScript(l, partOf(l, main), langUrl(l, true, version)) },
    { name: `${l}-more.js`, code: moreScript(partOf(l, more)) },
  ]);
  const version = createHash("sha256").update(JSON.stringify(files(""))).digest("hex").slice(0, 8);
  mkdirSync(dir, { recursive: true });
  for (const f of files(version)) writeFileSync(join(dir, f.name), f.code);
  return version;
}
