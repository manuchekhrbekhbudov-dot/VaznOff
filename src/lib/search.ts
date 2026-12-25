const SAME: Record<string, string> = { ҳ: "х", қ: "к", ғ: "г", ӯ: "у", ӣ: "и", ҷ: "ч", ё: "е" };
/** «Ҳӯрам», «хурам», «ХӮРАМ» якхела: бисёриҳо ҳарфҳои ҳ қ ғ ӯ ӣ ҷ-ро наменависанд */
export const fold = (s: string) => s.toLowerCase().replace(/[ҳқғӯӣҷё]/g, (c) => SAME[c]).replace(/\s+/g, " ").trim();

/**
 * Ҷустуҷӯ аз рӯи ном: аввал номҳое, ки бо калимаи ҷустуҷӯ сар мешаванд («ош» → «Оши палав»),
 * баъд калимае дар ном, баъд ҳар ҷои ном, охир номи дигар (русӣ ё англисӣ).
 */
export function searchByName<T extends { name: string; alt?: string | null }>(items: readonly T[], query: string, limit = Infinity): T[] {
  const q = fold(query);
  if (!q) return [];
  const rank = (x: T): number => {
    const name = fold(x.name);
    if (name.startsWith(q)) return 0;
    if (name.split(/[\s(,–-]+/).some((w) => w.startsWith(q))) return 1;
    if (name.includes(q)) return 2;
    return fold(x.alt ?? "").includes(q) ? 3 : 9;
  };
  return items
    .map((x, i) => ({ x, i, r: rank(x) }))
    .filter((v) => v.r < 9)
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .slice(0, limit)
    .map((v) => v.x);
}
