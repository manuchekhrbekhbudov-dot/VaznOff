import "server-only";
import { updateTag } from "next/cache";
import { forgetMemory } from "../memo";

/** Нусхаи рӯйхат дар хотираи Vercel то 15 дақиқа, дар худи сервер то 5 дақиқа (memo.ts) */
export const LIBRARY_CACHE = { revalidate: 900, tags: ["library"] };

/** Сутунҳое, ки мизоҷ намебинад: рӯйхат сабуктар мешавад (Vercel ҳар 8 КБ-ро ҳисоб мекунад) */
const SKIP = new Set(["created_at", "updated_at", "kcal_portion", "protein_portion", "fat_portion", "carb_portion", "recipe_yield_g", "usda_ndb", "met_code", "met_name"]);
export const light = <T extends object>(row: T): T => Object.fromEntries(Object.entries(row).filter(([k]) => !SKIP.has(k))) as T;

/** Админ машқ ё хӯрокро иваз кард. Дар серверҳои дигар нусхаи нав дар давоми 5 дақиқа меояд. */
export function libraryChanged(): void {
  updateTag("library");
  forgetMemory();
}
