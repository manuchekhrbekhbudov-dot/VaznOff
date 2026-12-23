// Нусхаи аксҳо (Supabase Storage).
//   node scripts/backup/photos.mjs size             → ҳаҷми ҳама, бо байт
//   node scripts/backup/photos.mjs save <папка>     → ҳама файлҳоро бор мекунад ва manifest.json менависад
//   node scripts/backup/photos.mjs restore <папка>  → файлҳоеро, ки дар сайт НЕСТАНД, бармегардонад (мавҷудаҳоро иваз намекунад)
// Калидҳо: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. Дар лог танҳо шумораҳо, бе номи файл.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const [cmd, dir] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const fail = (m) => { console.error(`::error::${m}`); process.exit(1); };
if (!["size", "save", "restore"].includes(cmd) || (cmd !== "size" && !dir)) fail("Истифода: photos.mjs size | save <папка> | restore <папка>");
if (!url || !key) fail("NEXT_PUBLIC_SUPABASE_URL ё SUPABASE_SERVICE_ROLE_KEY нест.");
const storage = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).storage;
const sha = (buf) => createHash("sha256").update(buf).digest("hex");

/** Файл танҳо дар дохили папкаи нусха: ном аз сервер меояд, пас «..» қабул намешавад */
function inside(root, ...parts) {
  const full = path.resolve(root, ...parts);
  if (!full.startsWith(path.resolve(root) + path.sep)) throw new Error("роҳи нодурусти файл");
  return full;
}

async function walk(bucket, prefix = "") {
  const out = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await storage.from(bucket).list(prefix, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(`рӯйхати «${bucket}»: ${error.message}`);
    for (const x of data) {
      const name = prefix ? `${prefix}/${x.name}` : x.name;
      if (x.id === null) out.push(...(await walk(bucket, name)));
      else out.push({ bucket, name, size: x.metadata?.size ?? 0, type: x.metadata?.mimetype ?? "application/octet-stream" });
    }
    if (data.length < 1000) return out;
  }
}

async function pool(items, fn, n = 6) {
  const it = items.values();
  await Promise.all(Array.from({ length: n }, async () => { for (const x of it) await fn(x); }));
}

async function all() {
  const { data, error } = await storage.listBuckets();
  if (error) throw new Error(`сабадҳо: ${error.message}`);
  // Бо калиди оммавӣ Supabase хато намедиҳад, рӯйхати холӣ медиҳад: нусхаи холӣ набояд «муваффақ» бошад
  if (!data.length) throw new Error("Ягон сабади акс намоён нест: SUPABASE_SERVICE_ROLE_KEY бояд Secret key (sb_secret_…) бошад, на Publishable key.");
  const lists = await Promise.all(data.map((b) => walk(b.id)));
  console.error(`Сабадҳо: ${data.map((b, i) => `${b.id} ${lists[i].length}`).join(", ")}`);
  return lists.flat();
}

async function save() {
  const files = await all(), done = []; let gone = 0;
  await pool(files, async (f) => {
    const { data, error } = await storage.from(f.bucket).download(f.name);
    if (error) {
      // Мизоҷ дар ҳамин лаҳза аксашро нест карда метавонад — ин хато нест
      const i = f.name.lastIndexOf("/");
      const { data: still } = await storage.from(f.bucket).list(i < 0 ? "" : f.name.slice(0, i), { search: f.name.slice(i + 1) });
      if (still && !still.length) { gone++; return; }
      throw new Error(`як файл аз «${f.bucket}» бор нашуд: ${error.message}`);
    }
    const buf = Buffer.from(await data.arrayBuffer());
    const to = inside(dir, "files", f.bucket, f.name);
    await mkdir(path.dirname(to), { recursive: true });
    await writeFile(to, buf);
    done.push({ bucket: f.bucket, name: f.name, type: f.type, size: buf.length, sha256: sha(buf) });
  });
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "manifest.json"), JSON.stringify({ files: done }));
  console.log(`Нусха: ${done.length} файл, ${done.reduce((s, f) => s + f.size, 0)} байт${gone ? `, ${gone} файл дар ин вақт нест карда шуд` : ""}`);
}

async function restore() {
  const { files } = JSON.parse(await readFile(path.join(dir, "manifest.json"), "utf8"));
  const have = new Set((await all()).map((f) => `${f.bucket}/${f.name}`)); let put = 0, kept = 0;
  await pool(files, async (f) => {
    if (have.has(`${f.bucket}/${f.name}`)) { kept++; return; }
    const buf = await readFile(inside(dir, "files", f.bucket, f.name));
    if (sha(buf) !== f.sha256) throw new Error("як файли нусха вайрон аст");
    const { error } = await storage.from(f.bucket).upload(f.name, buf, { contentType: f.type, upsert: false });
    if (error) throw new Error(`як файл ба «${f.bucket}» барнагашт: ${error.message}`);
    put++;
  });
  console.log(`Барқарор: ${put} файл; ${kept} файл аллакай дар сайт буд`);
}

try {
  if (cmd === "size") console.log((await all()).reduce((s, f) => s + f.size, 0));
  else if (cmd === "save") await save();
  else await restore();
} catch (e) { fail(e instanceof Error ? e.message : String(e)); }
