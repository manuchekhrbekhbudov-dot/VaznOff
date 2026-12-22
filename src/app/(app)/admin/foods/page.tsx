import Form from "next/form";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getAllFoods, type FoodFull } from "@/lib/data/foods";
import { one } from "@/lib/admin-search";
import { foodHeavyReasons, indexFoods, searchFoods } from "@/lib/nutrition";
import { dec } from "@/lib/format";
import { Input, buttonClass } from "@/components/ui";
import { DishArt } from "@/components/DishArt";
import { IconCamera, IconPlus, IconSearch } from "@/components/icons";

export const metadata = { title: "Хӯрокҳо — админ" };

const TABS: [key: string, label: string, test: (f: FoodFull) => boolean][] = [
  ["", "Меню", (f) => f.active && !!f.on_menu],
  ["nophoto", "Бе акс", (f) => f.active && !!f.on_menu && !f.image_url],
  ["nosource", "Бе манбаъ", (f) => f.active && f.verified === false],
  ["products", "Маҳсулот", (f) => f.active && !f.is_recipe],
  ["dishes", "Дигар таомҳо", (f) => f.active && f.is_recipe && !f.on_menu],
  ["hidden", "Пинҳон", (f) => !f.active],
];

export default async function AdminFoods({ searchParams }: PageProps<"/admin/foods">) {
  await requireUser(["admin"]);
  const sp = await searchParams;
  const q = one(sp.q).trim().slice(0, 60);
  const foods = await getAllFoods();
  const index = indexFoods(foods);
  const tab = TABS.find(([k]) => k === one(sp.f)) ?? TABS[0];
  const list = q ? searchFoods(foods.map((f) => ({ ...f, name: f.name_tj, alt: f.name_alt })), q, 40) : foods.filter(tab[2]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">Хӯрокҳо</h1>
        <Link href="/admin/foods/new" className={buttonClass("primary", "w-auto shrink-0")}><IconPlus size={18} /> Маҳсулот</Link>
      </div>
      <Form action="/admin/foods" className="flex gap-2" role="search">
        <Input type="search" name="q" defaultValue={q} key={q} maxLength={60} placeholder="Номи хӯрок" aria-label="Ҷустуҷӯи хӯрок" enterKeyHint="search" />
        <button type="submit" aria-label="Ҷустуҷӯ" className={buttonClass("secondary", "w-12 shrink-0 !px-0")}><IconSearch size={22} /></button>
      </Form>
      <nav className="scroll-row -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1" aria-label="Гурӯҳи хӯрокҳо">
        {TABS.map(([k, label, test]) => (
          <Link key={k} href={k ? `/admin/foods?f=${k}` : "/admin/foods"} aria-current={!q && tab[0] === k ? "page" : undefined} className="tab-chip">
            <span>{label}</span>&nbsp;<span className="font-normal opacity-75">{foods.filter(test).length}</span>
          </Link>
        ))}
      </nav>
      {!q && tab[0] === "nophoto" && list.length > 0 && <p className="text-sm text-fg-muted">То акси воқеӣ бор нашавад, мизоҷ расми кашидашударо мебинад.</p>}
      {list.length ? (
        <ul className="card divide-y divide-line px-4">
          {list.map((f) => {
            const g = Number(f.portion_g), kcal = f.kcal_100 == null ? null : (Number(f.kcal_100) * g) / 100;
            const heavy = f.is_recipe && kcal != null && foodHeavyReasons(f, kcal, g, Infinity, index).length > 0;
            return (
              <li key={f.id}>
                <Link href={`/admin/foods/${f.id}`} className="flex items-center gap-3 py-2.5">
                  <DishArt slug={f.slug} name={f.name_tj} image={f.image_url} className="h-14 w-14 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <b className="block font-semibold leading-snug">{f.name_tj}</b>
                    <span className="block text-sm text-fg-muted">
                      {kcal == null ? "калория нест" : f.is_recipe ? `${Math.round(kcal)} ккал, ${Math.round(g)} г` : `${dec(Number(f.kcal_100))} ккал дар 100 г`}
                    </span>
                    {f.verified === false && <span className="block text-sm font-semibold text-danger-ink">бе манбаъ, ба мизоҷон намоён нест</span>}
                    {heavy && <span className="block text-sm text-warn-ink">вазнин: танҳо барои сабт</span>}
                  </span>
                  {f.image_url && <IconCamera size={20} className="shrink-0 text-brand-ink" aria-label="Акс ҳаст" />}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <p className="card p-4 text-fg-muted">{q ? "Ёфт нашуд. Номро кӯтоҳтар нависед." : "Ин ҷо чизе нест."}</p>}
    </div>
  );
}
