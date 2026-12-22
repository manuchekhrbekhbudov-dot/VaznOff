/** Шакли админ барои хӯрок: санҷиши майдонҳо. Рақами бе манбаъ ба мизоҷ нишон дода намешавад. */
import { z } from "zod";

export const FOOD_CATEGORY = {
  meat: "Гӯшт ва мурғ", fish: "Моҳӣ", egg: "Тухм", dairy: "Шир ва творог", legume: "Лӯбиёгиҳо", grain: "Ғалла ва ярма", bread: "Нон",
  vegetable: "Сабзавот", fruit: "Мева", nuts: "Чормағз", fat: "Равған", sweet: "Ширинӣ", drink: "Нӯшокӣ", dish: "Таом", other: "Дигар",
} as const;
export type FoodCategory = keyof typeof FOOD_CATEGORY;

const number = (min: number, max: number, message: string) => z.preprocess(
  (v) => (typeof v === "string" ? (v.trim() === "" ? null : Number(v.trim().replace(",", "."))) : v),
  z.number({ error: message }).min(min, message).max(max, message).nullable(),
);
const name = z.string().trim().min(2, "Номро нависед").max(80, "Ном хеле дароз аст");
const alt = z.string().trim().max(120, "Ном хеле дароз аст");
const gram = (what: string) => number(0, 100, `${what}: аз 0 то 100 г`);

/** Маҳсулот: рақамҳо дар 100 г */
export const productSchema = z.object({
  name_tj: name, name_alt: alt, active: z.boolean(), fried: z.boolean(),
  category: z.enum(Object.keys(FOOD_CATEGORY) as [FoodCategory, ...FoodCategory[]]),
  kcal_100: number(0, 950, "Калория: аз 0 то 950"),
  protein_100: gram("Сафеда"), fat_100: gram("Чарб"), carb_100: gram("Карбогидрат"),
  portion_g: number(1, 1500, "Порсия: аз 1 то 1500 г"), portion_label: z.string().trim().max(40, "Хеле дароз аст"),
  source: z.string().trim().max(120, "Хеле дароз аст"),
  source_url: z.string().trim().max(400, "Хеле дароз аст").refine((u) => !u || /^https:\/\/\S+$/.test(u), "Пайванд бояд бо https:// оғоз шавад"),
}).superRefine((d, ctx) => {
  if (d.portion_g == null) ctx.addIssue({ code: "custom", path: ["portion_g"], message: "Порсияро нависед" });
  if ((d.protein_100 ?? 0) + (d.fat_100 ?? 0) + (d.carb_100 ?? 0) > 101) {
    ctx.addIssue({ code: "custom", path: ["carb_100"], message: "Сафеда, чарб ва карбогидрат якҷоя аз 100 г зиёд шуд" });
  }
});
export type ProductInput = z.input<typeof productSchema>;
export type Product = z.output<typeof productSchema>;

/** Таом: рақамҳояш аз таркиб ҳисоб мешаванд, бинобар ин ин ҷо нестанд */
export const dishSchema = z.object({
  name_tj: name, name_alt: alt, active: z.boolean(), on_menu: z.boolean(),
  cook_minutes: number(1, 240, "Вақт: аз 1 то 240 дақиқа"),
  steps: z.string().max(3000, "Хеле дароз аст").transform((t) => t.split("\n").map((s) => s.trim()).filter(Boolean)),
});
export type DishInput = z.input<typeof dishSchema>;

/** Манбаъ ва ҳамаи рақамҳо ҳаст: ба мизоҷ нишон додан мумкин */
export const productVerified = (d: Pick<Product, "kcal_100" | "protein_100" | "fat_100" | "carb_100" | "source" | "source_url">): boolean =>
  d.kcal_100 != null && d.protein_100 != null && d.fat_100 != null && d.carb_100 != null && !!d.source && !!d.source_url;

/** Калория аз рӯи сафеда, чарб ва карбогидрат (4/9/4). null — рақамҳо пурра нестанд ё мувофиқанд. */
export function kcalMismatch(kcal: number | null, protein: number | null, fat: number | null, carb: number | null): number | null {
  if (kcal == null || protein == null || fat == null || carb == null) return null;
  const sum = Math.round(4 * protein + 9 * fat + 4 * carb);
  return Math.abs(sum - kcal) > Math.max(40, 0.3 * Math.max(sum, kcal)) ? sum : null;
}
