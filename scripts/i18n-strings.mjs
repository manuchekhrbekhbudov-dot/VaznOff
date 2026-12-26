// Ҳамаи матнҳои тоҷикии интерфейсро аз код ҷудо мекунад (барои санҷиши луғати тарҷума).
// Истифода: node scripts/i18n-strings.mjs  → рӯйхати матнҳое, ки тарҷума надоранд.
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOTS = ["src/app", "src/components", "src/lib"];
// Матнҳое, ки ба экран намебароянд (Telegram, cron, логҳо), худ луғатанд ё ҳар се забонро дар худ доранд (global-error)
const SKIP = [/app\/global-error/, /telegram-bot/, /admin-telegram/, /admin-report/, /lib\/error-alert/, /lib\/claims\.ts$/, /api\/cron/, /supabase\/admin/, /manifest\.ts$/, /\.test\./, /src\/i18n\//];
const CYR = /[А-Яа-яЁёӣӯқғҳҷӢӮҚҒҲҶ]/;

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? files(p) : /\.tsx?$/.test(p) ? [p] : [];
  });
}

/** [{ file, text }] — text бо {0}, {1} ба ҷойи ифодаҳои ${…} */
export function uiStrings(cwd = process.cwd()) {
  const out = [];
  for (const root of ROOTS) {
    for (const f of files(path.join(cwd, root))) {
      const rel = path.relative(cwd, f);
      if (SKIP.some((r) => r.test(rel))) continue;
      const src = ts.createSourceFile(f, fs.readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true, f.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      const visit = (n) => {
        // stem("…"), word("…") дар chat.ts: калимаҳо барои шинохтани савол, на матни экран
        if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ["stem", "word"].includes(n.expression.text)) return;
        // { ҳ: "х" }: иваз кардани ҳарф, на матн
        if (ts.isPropertyAssignment(n) && ts.isIdentifier(n.name) && n.name.text.length === 1 && ts.isStringLiteral(n.initializer) && n.initializer.text.length === 1) return;
        let t = null;
        if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) t = n.text;
        else if (ts.isTemplateExpression(n)) t = n.head.text + n.templateSpans.map((s, i) => `{${i}}${s.literal.text}`).join("");
        else if (ts.isJsxText(n)) t = n.text;
        if (t !== null) {
          t = t.replace(/\s+/g, " ").trim();
          if (t && CYR.test(t) && !t.includes("<b>")) out.push({ file: rel, text: t });
        }
        if (!ts.isTemplateExpression(n)) ts.forEachChild(n, visit);
        else n.templateSpans.forEach((s) => ts.forEachChild(s.expression, visit));
      };
      visit(src);
    }
  }
  return out;
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const { DICT } = await import("../src/i18n/dom/dict.ts").catch(() => ({ DICT: null }));
  const all = uiStrings();
  if (!DICT) { for (const s of all) console.log(`${s.file}\t${s.text}`); process.exit(0); }
  const have = new Set(DICT.map((r) => r[0].replace(/\s+/g, " ").trim()));
  const miss = all.filter((s) => !have.has(s.text));
  for (const s of miss) console.log(`${s.file}\t${s.text}`);
  console.error(`${miss.length} бе тарҷума аз ${all.length}`);
}
