// Фиристодани нусхаҳои рамзгузоришуда ба репозиторийи ПӮШИДА (Releases).
//   node scripts/backup/vault.mjs check
//   node scripts/backup/vault.mjs push <тег> <файл.gpg>
//   node scripts/backup/vault.mjs clean <рӯз>        → нусхаҳои аз ин кӯҳнаро нест мекунад (навтаринаш ҳамеша мемонад)
// Калидҳо: BACKUP_REPO (соҳиб/ном), BACKUP_REPO_TOKEN.
import { openAsBlob } from "node:fs";
import path from "node:path";

const [cmd, a, b] = process.argv.slice(2);
const api = (process.env.GITHUB_API_URL || "https://api.github.com").replace(/\/+$/, "");
const repo = process.env.BACKUP_REPO ?? "", token = process.env.BACKUP_REPO_TOKEN;
const PREFIX = "backup-";
const fail = (m) => { console.error(`::error::${m}`); process.exit(1); };
if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !token) fail("BACKUP_REPO ё BACKUP_REPO_TOKEN нест.");

async function gh(method, url, body, headers = {}) {
  const res = await fetch(url.startsWith("http") ? url : `${api}/repos/${repo}${url}`, {
    method, body, headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...headers },
  });
  const text = await res.text(); let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* на JSON */ }
  return { status: res.status, ok: res.ok, json };
}

/** Пеш аз ҳар фиристодан: репозиторий бояд пӯшида бошад, вагарна ҳеҷ чиз намеравад */
async function check() {
  const r = await gh("GET", "");
  if (r.status === 401) fail("Калиди BACKUP_REPO_TOKEN нодуруст ё мӯҳлаташ гузаштааст.");
  if (!r.ok) fail(`Репозиторийи нусха ёфт нашуд ё калид ба он иҷозат надорад (${r.status}).`);
  if (r.json?.private !== true) fail("Репозиторийи нусха КУШОДА аст. Онро Private кунед — то он вақт нусха фиристода намешавад.");
}

async function push(tag, file) {
  let rel = await gh("GET", `/releases/tags/${tag}`);
  if (rel.status === 404) {
    rel = await gh("POST", "/releases", JSON.stringify({ tag_name: tag, name: tag, body: "Нусхаи эҳтиётии рамзгузоришуда (AES-256)." }));
    if (rel.status === 422) fail("Release сохта нашуд. Агар репозиторийи нусха холӣ бошад, дар он файли README созед.");
  }
  if (!rel.ok) fail(`Release сохта нашуд (${rel.status}).`);
  const blob = await openAsBlob(file), name = path.basename(file);
  const up = `${rel.json.upload_url.replace(/\{.*$/, "")}?name=${encodeURIComponent(name)}`;
  const r = await gh("POST", up, blob, { "Content-Type": "application/octet-stream" });
  if (!r.ok || r.json?.state !== "uploaded" || r.json?.size !== blob.size) fail(`Файл пурра нарафт (${r.status}).`);
  console.log(`Фиристода шуд: ${name}, ${blob.size} байт`);
}

async function clean(days) {
  if (!Number.isInteger(days) || days < 7) fail("Шумораи рӯзҳо бояд 7 ё зиёд бошад.");
  const list = [];
  for (let page = 1; ; page++) {
    const r = await gh("GET", `/releases?per_page=100&page=${page}`);
    if (!r.ok) fail(`Рӯйхати нусхаҳо нашуд (${r.status}).`);
    list.push(...r.json); if (r.json.length < 100) break;
  }
  const mine = list.filter((x) => x.tag_name.startsWith(PREFIX)).sort((x, y) => Date.parse(y.published_at) - Date.parse(x.published_at));
  const old = mine.slice(1).filter((x) => Date.now() - Date.parse(x.published_at) > days * 86400_000);
  for (const x of old) {
    const r = await gh("DELETE", `/releases/${x.id}`);
    if (!r.ok) fail(`Нусхаи кӯҳна нест нашуд (${r.status}).`);
    await gh("DELETE", `/git/refs/tags/${x.tag_name}`);
  }
  console.log(`Нусхаҳо: ${mine.length - old.length} мондааст, ${old.length} кӯҳна нест шуд`);
}

await check();
if (cmd === "push") { if (!a?.startsWith(PREFIX) || !b) fail("Истифода: vault.mjs push backup-… <файл>"); await push(a, b); }
else if (cmd === "clean") await clean(Number(a));
else if (cmd !== "check") fail("Истифода: vault.mjs check | push | clean");
